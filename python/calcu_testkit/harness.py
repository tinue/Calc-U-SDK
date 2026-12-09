"""Finding the harness of a Calc-U product, and where its bundled files are.

The harness is either a `calcu` program (run as `calcu --product <p> --json serve`) or a Calc-U
app, whose `--serve` runs the same harness without a window on the files the app carries
(Calc-U docs/formats/harness.md, §9). They are looked for in this order:

1. `$CALCU`: a `calcu` program, for every product.
2. `$CALCU_APP_1600` / `$CALCU_APP_1403`: the app of that product, as its program
   (`.../Calc-U-1600.app/Contents/MacOS/Calc-U-1600`, `...\\Calc-U-1600.exe`, an AppImage), its
   macOS bundle (`.../Calc-U-1600.app`) or its install folder.
3. The installed app: macOS `/Applications/<App>.app`, `~/Applications/<App>.app`, then where
   Spotlight finds `<App>.app`; Windows `%ProgramFiles%\\<App>\\<App>.exe`,
   `%LOCALAPPDATA%\\Programs\\<App>\\<App>.exe`; Linux `<App>` or `<App>*.AppImage` (any case) in a
   folder of PATH or of LINUX_FOLDERS.

An app whose version is known (a macOS bundle's) and older than the first with `--serve`
(MIN_VERSIONS) is passed over: an older one opens its window and never answers.

The bundled files (ROMs, examples, media) are the app's data folder, or for `calcu` the product's
folder in the source tree it was built from (found by the build tree's CMakeCache.txt).
Standard library only.
"""

from __future__ import annotations

import os
import plistlib
import re
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Sequence

# The products with a test kit, by product word: their app's name.
APPS = {"c1600": "Calc-U-1600", "c1403": "Calc-U-1403"}
APP_ENV = {product: "CALCU_APP_" + product[1:] for product in APPS}
# The first version of each app with --serve (Calc-U's products/*/CHANGELOG.md).
MIN_VERSIONS = {"c1600": "1.0.0", "c1403": "0.2.0"}


class HarnessNotFound(RuntimeError):
    """No harness for the product; the text says where it was looked for."""


@dataclass(frozen=True)
class Layout:
    """Where the product's bundled files are."""

    root: Path        # $c1600, $c1403: the app's data folder, or the product's source folder
    roms: Path
    examples: Path
    floppies: Path
    cassettes: Path


@dataclass(frozen=True)
class Harness:
    product: str              # the product word: c1600, c1403
    program: Path
    app: bool                 # an app's --serve (JSON only), else a calcu program

    def argv(self, options: Sequence[str] = (), json: bool = True) -> list[str]:
        """The command line of a serve run with these options (--save-folder, ...)."""
        if self.app:
            if not json:
                raise ValueError(f"{self.program}: an app's --serve replies in JSON only")
            return [str(self.program), "--serve", *options]
        return [str(self.program), "--product", self.product, *options, *(["--json"] if json else []), "serve"]

    def __str__(self) -> str:
        return f"{self.program} --serve" if self.app else f"{self.program} --product {self.product}"

    def layout(self) -> Optional[Layout]:
        """The bundled files, or None where they cannot be found (an AppImage, a calcu without
        its build tree)."""
        if self.app:
            root = app_data_folder(self.program, self.product)
            if root is None:
                return None
            return Layout(root, root, root / "examples", root / "floppies", root / "cassettes")
        source = source_tree(self.program)
        if source is None:
            return None
        root = source / "products" / ("calc-u-" + self.product[1:])
        media = source / "library" / "media"
        return Layout(root, root / "roms", root / "examples", media / "floppies", media / "cassettes")


def app_data_folder(program: Path, product: str) -> Optional[Path]:
    """The app's data folder, by docs/formats/harness.md §9; None for an AppImage, whose files
    are inside it."""
    program = Path(program)
    if program.suffix.lower() == ".appimage":
        return None
    if program.parent.name == "MacOS" and program.parent.parent.name == "Contents":
        return program.parent.parent / "Resources"
    if program.suffix.lower() == ".exe":
        return program.parent / "resources"
    beside = program.parent / "resources"
    if beside.is_dir():                     # a Linux build tree
        return beside
    return program.parent.parent / "share" / ("calc-u-" + product[1:])


def source_tree(calcu: Path) -> Optional[Path]:
    """The source tree a calcu program was built from: CMAKE_HOME_DIRECTORY of the build tree
    that holds it."""
    for folder in Path(calcu).resolve().parents:
        cache = folder / "CMakeCache.txt"
        if cache.is_file():
            for line in cache.read_text(encoding="utf-8", errors="replace").splitlines():
                if line.startswith("CMAKE_HOME_DIRECTORY:"):
                    return Path(line.split("=", 1)[1].strip())
            return None
    return None


def _app_program(given: Path, app: str) -> Path:
    """The program of an app given as its program, its macOS bundle or its install folder."""
    if given.is_dir():
        for candidate in (given / "Contents" / "MacOS" / app, given / f"{app}.exe", given / app):
            if candidate.is_file():
                return candidate
    return given


def app_version(program: Path) -> Optional[str]:
    """An app's version, where it can be read without starting it: a macOS bundle's Info.plist."""
    plist = program.parent.parent / "Info.plist"
    if program.parent.name != "MacOS" or not plist.is_file():
        return None
    try:
        with plist.open("rb") as f:
            return plistlib.load(f).get("CFBundleShortVersionString")
    except (OSError, plistlib.InvalidFileException):
        return None


def _version_key(version: str) -> tuple[int, ...]:
    return tuple(int(n) for n in re.findall(r"\d+", version)[:3])


def _too_old(product: str, program: Path) -> Optional[str]:
    """Why the app at `program` cannot serve the kit, or None when it can or its version is unknown."""
    version = app_version(program)
    minimum = MIN_VERSIONS[product]
    if version and _version_key(version) < _version_key(minimum):
        return (f"{APPS[product]} {version} ({program}) is older than {minimum}, the first with --serve: "
                f"update it, or set CALCU to a calcu program")
    return None


# Where Linux apps and AppImages are kept, besides PATH (~ is the home folder), in the order tried;
# install.sh looks in the same ones.
LINUX_FOLDERS = ("~/Applications", "~/AppImages", "~/.local/bin", "~/bin", "/opt", "/opt/{app}",
                 "/usr/local/bin", "~/Downloads")


def _spotlight(app: str) -> list[Path]:
    """The bundles `<app>.app` Spotlight knows of; none where it cannot be asked."""
    try:
        out = subprocess.run(["mdfind", f"kMDItemFSName == '{app}.app'"], capture_output=True, text=True,
                             timeout=10).stdout
    except (OSError, subprocess.SubprocessError):
        return []
    return [Path(line) for line in out.splitlines() if line.endswith(f"/{app}.app")]


def installed_apps(app: str) -> list[Path]:
    """Where an installed app's program may be, on this platform, in the order they are tried."""
    home = Path.home()
    if sys.platform == "darwin":
        bundles = [Path("/Applications") / f"{app}.app", home / "Applications" / f"{app}.app"]
        bundles += [b for b in _spotlight(app) if b not in bundles]
        return [b / "Contents" / "MacOS" / app for b in bundles]
    if sys.platform == "win32":
        folders = [os.environ.get(name) for name in ("ProgramFiles", "ProgramW6432", "ProgramFiles(x86)")]
        local = os.environ.get("LOCALAPPDATA")
        if local:
            folders.append(str(Path(local) / "Programs"))
        return [Path(folder) / app / f"{app}.exe" for folder in folders if folder]
    folders = [f for f in os.environ.get("PATH", "").split(os.pathsep) if f]
    folders += [str(home / f[2:]) if f.startswith("~/") else f.format(app=app) for f in LINUX_FOLDERS]
    found: list[Path] = []
    for folder in map(Path, folders):
        if not folder.is_dir():
            continue
        try:
            entries = sorted(folder.iterdir())
        except OSError:
            continue
        for p in entries:
            name = p.name.lower()
            if p not in found and p.is_file() and (
                    name == app.lower() or (name.startswith(app.lower()) and name.endswith(".appimage"))):
                found.append(p)
    return found


def find_harness(product: str) -> Harness:
    """The harness of a product (c1600, c1403), in the order of the module's text."""
    if product not in APPS:
        raise HarnessNotFound(f"no test kit for the product {product}; the products: {', '.join(APPS)}")
    calcu = os.environ.get("CALCU")
    if calcu:
        if not Path(calcu).is_file():
            raise HarnessNotFound(f"CALCU={calcu}: no such program")
        return Harness(product, Path(calcu), app=False)
    app = APPS[product]
    given = os.environ.get(APP_ENV[product])
    if given:
        program = _app_program(Path(given), app)
        if not program.is_file():
            raise HarnessNotFound(f"{APP_ENV[product]}={given}: no {app} program there")
        old = _too_old(product, program)
        if old:
            raise HarnessNotFound(f"{APP_ENV[product]}: {old}")
        return Harness(product, program, app=True)
    tried = installed_apps(app)
    old = None
    for program in tried:
        if program.is_file():
            old = _too_old(product, program)
            if not old:
                return Harness(product, program, app=True)
    if old:
        raise HarnessNotFound(old)
    raise HarnessNotFound(
        f"no harness for {app}: set CALCU to a calcu program or {APP_ENV[product]} to the app, "
        f"or install {app}" + (" (looked in " + ", ".join(map(str, tried)) + ")" if tried else ""))
