"""Finding the harness of a Calc-U product, and where its bundled files are.

The harness is either a `calcu` program (run as `calcu --product <p> --json serve`) or a Calc-U
app, whose `--serve` runs the same harness without a window on the files the app carries
(Calc-U docs/formats/harness.md, §9). They are looked for in this order:

1. `$CALCU`: a `calcu` program, for every product.
2. `$CALCU_APP_1600`: the app, Calc-U-1600, as its program
   (`.../Calc-U-1600.app/Contents/MacOS/Calc-U-1600`, `...\\Calc-U-1600.exe`, an AppImage), its
   macOS bundle (`.../Calc-U-1600.app`) or its install folder.
3. The installed app: macOS `/Applications/<App>.app`, `~/Applications/<App>.app`; Windows
   `%ProgramFiles%\\<App>\\<App>.exe`, `%LOCALAPPDATA%\\Programs\\<App>\\<App>.exe`; Linux `<App>`
   or `<App>*.AppImage` on PATH, or an AppImage in `~/Applications`.

An app whose version is known (a macOS bundle's) and older than the first with `--serve`
(MIN_VERSIONS) is passed over: an older one opens its window and never answers.

The bundled files (ROMs, examples, media) are the app's data folder, or for `calcu` the product's
folder in the source tree it was built from (found by the build tree's CMakeCache.txt). An
AppImage carries its data folder inside it: the kit mounts the image (its runtime's
`--appimage-mount`) once per process, for as long as the process runs.
Standard library only.
"""

from __future__ import annotations

import atexit
import os
import plistlib
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional, Sequence

# The product words with a test kit (c1403: the SC61860 models), and the app that runs them all.
APPS = {"c1600": "Calc-U-1600", "c1403": "Calc-U-1600"}
APP_ENV = {product: "CALCU_APP_1600" for product in APPS}
# The app's name in folders: products/<name>, share/<name>.
FOLDER = "calc-u-1600"
# The first version of the app the kit can use for each (--serve; the SC61860 models).
MIN_VERSIONS = {"c1600": "1.0.0", "c1403": "1.1.0"}
# The version of the harness protocol the kit needs (Calc-U docs/formats/harness.md, "Protocol
# version"): the harness's has the same major and at least this minor.
HARNESS_VERSION = "1.0"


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
        """The bundled files, or None where they cannot be found (an AppImage that cannot be
        mounted, a calcu without its build tree; for an AppImage `layout_problem` says why)."""
        if self.app:
            root = app_data_folder(self.program, self.product)
            if root is None:
                return None
            return Layout(root, root, root / "examples", root / "floppies", root / "cassettes")
        source = source_tree(self.program)
        if source is None:
            return None
        root = source / "products" / FOLDER
        media = source / "library" / "media"
        return Layout(root, root / "roms", root / "examples", media / "floppies", media / "cassettes")

    def layout_problem(self) -> Optional[str]:
        """Why `layout` is None, where more than the program's place is known: an AppImage's mount."""
        if self.app and Path(self.program).suffix.lower() == ".appimage":
            mounted = _MOUNTS.get(Path(self.program).resolve())
            if mounted is not None and mounted.point is None:
                return mounted.problem
        return None


def app_data_folder(program: Path, product: str) -> Optional[Path]:
    """The app's data folder, by docs/formats/harness.md §9; an AppImage's inside its mount, None
    where it cannot be mounted."""
    program = Path(program)
    if program.suffix.lower() == ".appimage":
        mount = appimage_mount(program)
        return mount / "usr" / "share" / FOLDER if mount else None
    if program.parent.name == "MacOS" and program.parent.parent.name == "Contents":
        return program.parent.parent / "Resources"
    if program.suffix.lower() == ".exe":
        return program.parent / "resources"
    beside = program.parent / "resources"
    if beside.is_dir():                     # a Linux build tree
        return beside
    return program.parent.parent / "share" / FOLDER


# How long an AppImage's runtime may take to print its mount point.
MOUNT_SECONDS = 10.0


@dataclass
class Mount:
    """An AppImage mounted for this process: where, or why not; the runtime that holds it."""

    point: Optional[Path]
    problem: str = ""
    runtime: Optional[subprocess.Popen] = None


# Each AppImage mounted in this process, by its resolved path.
_MOUNTS: dict[Path, Mount] = {}


def appimage_mount(image: Path) -> Optional[Path]:
    """Where the AppImage's files are, mounted by its runtime (`--appimage-mount`) once per
    process, until the process ends; None where it cannot be mounted (no FUSE, not an AppImage)."""
    key = Path(image).resolve()
    if key not in _MOUNTS:
        _MOUNTS[key] = _mount(key)
    return _MOUNTS[key].point


def _mount(image: Path) -> Mount:
    # Its messages go to a file: a pipe would stay open as long as the runtime's FUSE process.
    said = tempfile.TemporaryFile(mode="w+", encoding="utf-8", errors="replace")
    try:
        proc = subprocess.Popen([str(image), "--appimage-mount"], stdin=subprocess.DEVNULL,
                                stdout=subprocess.PIPE, stderr=said, text=True,
                                preexec_fn=_end_with_parent if sys.platform.startswith("linux") else None)
    except OSError as e:
        said.close()
        return Mount(None, f"{image} --appimage-mount: {e.strerror or e}")
    first: list[str] = []
    reader = threading.Thread(target=lambda: first.append(proc.stdout.readline()), daemon=True)
    reader.start()
    reader.join(MOUNT_SECONDS)
    point = Path(first[0].strip()) if first and first[0].strip() else None
    if point is not None and point.is_dir():
        said.close()
        atexit.register(_unmount, proc)
        return Mount(point, runtime=proc)
    _unmount(proc)
    said.seek(0)
    lines = said.read().strip().splitlines()
    said.close()
    why = lines[-1] if lines else (f"no mount point within {MOUNT_SECONDS:g} s" if not first
                                 else f"printed {first[0].strip()!r}, not a folder")
    return Mount(None, f"{image} --appimage-mount: {why}")


def _unmount(proc: subprocess.Popen) -> None:
    # SIGTERM to the runtime itself, which unmounts and ends its FUSE process; signalling that
    # process too would leave the mount behind.
    if proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()


def _end_with_parent() -> None:
    # In the child, before exec: the runtime gets SIGTERM when this process ends, even when it is
    # killed, so no mount outlives the tests. (The kernel sends it when the thread that started
    # the runtime ends: the kit mounts from the thread that runs the tests.)
    import ctypes

    PR_SET_PDEATHSIG = 1
    ctypes.CDLL(None, use_errno=True).prctl(PR_SET_PDEATHSIG, signal.SIGTERM)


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
        return (f"{APPS[product]} {version} ({program}) is older than {minimum}, the first the kit can use for {product}: "
                f"update it, or set CALCU to a calcu program")
    return None


def protocol_problem(about: dict[str, Any], needed: str = HARNESS_VERSION) -> Optional[str]:
    """Why the harness with this `about` does not fit the kit, with the side to update, or None."""
    version = about.get("harnessVersion")
    parts = re.fullmatch(r"(\d+)\.(\d+)", version or "")
    major, minor = (int(n) for n in needed.split("."))
    if parts and int(parts[1]) == major and int(parts[2]) >= minor:
        return None
    speaks = f"speaks harness protocol {version}" if version else "names no harness protocol version"
    update = "the Calc-U SDK's test kit" if parts and int(parts[1]) > major else "Calc-U"
    return f"{about.get('product')} {about.get('version')} {speaks}; the test kit needs {needed}: update {update}"


def installed_apps(app: str) -> list[Path]:
    """Where an installed app's program may be, on this platform, in the order they are tried."""
    home = Path.home()
    if sys.platform == "darwin":
        return [Path("/Applications") / f"{app}.app" / "Contents" / "MacOS" / app,
                home / "Applications" / f"{app}.app" / "Contents" / "MacOS" / app]
    if sys.platform == "win32":
        folders = [os.environ.get(name) for name in ("ProgramFiles", "ProgramW6432", "ProgramFiles(x86)")]
        local = os.environ.get("LOCALAPPDATA")
        if local:
            folders.append(str(Path(local) / "Programs"))
        return [Path(folder) / app / f"{app}.exe" for folder in folders if folder]
    found = []
    on_path = shutil.which(app)
    if on_path:
        found.append(Path(on_path))
    for folder in [*os.environ.get("PATH", "").split(os.pathsep), str(home / "Applications")]:
        if folder and Path(folder).is_dir():
            found += sorted(p for p in Path(folder).iterdir() if p.name.lower().startswith(app.lower())
                            and p.name.lower().endswith(".appimage"))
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
