"""A test machine on the harness's `serve`, for pytest suites of any Calc-U product.

    session = Session(workdir, "c1600")
    session.type('PRINT "=";6*7').wait(1)
    assert "= 42" in session.lcd

Steps (`key`, `type`, `wait`, `expect`, `not_expect`, `command`) are queued and sent to one live
machine at the next read (`run`, `lcd`, `display`, `peek`, ...). Nothing is replayed: steps after a
read continue from where the machine is. Each `key` and `type` is followed by a `wait` until the
machine has settled, as the items of a preset are (Calc-U docs/formats/preset.md). A refused
command raises MachineError with the harness's reason.

The harness is found by calcu_testkit.harness.find_harness(): `$CALCU`, then the product's app.

A path a test gives (`path()`) is absolute, `$name/...` (a named folder: `$project`, `$work`, the
product's bundled files `$c1600` / `$c1403`, `$roms`, `$examples`, `$floppies`, `$cassettes`,
`$saved`, the suite's own), or relative to the test project root. An environment variable
CALCU_PATH_<NAME> wins over a name.

A product layer sets up the machine in `setup()` (for example with a preset that has only a
header) and adds its own steps; see calcu_testkit/pc1600/machine.py. Standard library only.
"""

from __future__ import annotations

import os
import sys
import weakref
from pathlib import Path
from typing import Any, Optional, Union

from .harness import APP, APP_ENV, MIN_VERSIONS, Harness, HarnessNotFound, Layout, find_harness, protocol_problem
from .serve import Calcu, Refused

Slot = Union[str, os.PathLike, None]   # what a machine's slot_<n> takes: see _slot_lines()

TIMEOUT_SECONDS = 300
PRESET_FORMAT = 2   # the preset format setup() writes (Calc-U docs/formats/preset.md)
PROBE_SECONDS = 30   # wall clock for the first reply: the harness's start

# What each machine started in this process ran on (its `about`, with the harness), for the run's
# report: the plugin hands them on with each test's report, so they reach the controller of an
# xdist run too.
STARTED: list[dict[str, Any]] = []


# The harnesses that did not answer the first probe of this process, with why: the machines after
# fail at once instead of waiting PROBE_SECONDS each.
_SILENT: dict[str, str] = {}


class MachineError(RuntimeError):
    """The harness refused a command, or a check failed, or there is no harness. The text says why."""


def _qualifiers(qualifiers: dict[str, Any]) -> str:
    """The qualifiers as a command takes them, each after a blank: " bank=2"."""
    return "".join(f" {k}={v}" for k, v in qualifiers.items())


def _values(values: bytes) -> str:
    """The bytes as hex numbers, separated by blanks."""
    return " ".join(f"{b:#x}" for b in values)


def app_save_folder(app: str) -> Path:
    """An app's save folder: [storage] save-folder of its settings file, else ~/<app> (Calc-U
    library/settings/Paths.hpp). MachineError if the app has no settings file."""
    home = Path.home()
    if sys.platform == "darwin":
        base = home / "Library" / "Application Support"
    elif sys.platform == "win32":
        base = Path(os.environ.get("APPDATA", home))
    else:
        base = Path(os.environ.get("XDG_CONFIG_HOME", home / ".config"))
    ini = base / app / f"{app}.ini"
    if not ini.is_file():
        raise MachineError(f"$saved: the {app} app has no settings file at {ini}; start the app once")
    section, folder = None, ""
    for line in ini.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line.startswith("["):
            section = line.strip("[]").strip()
        elif section == "storage" and line.split("=", 1)[0].strip() == "save-folder" and "=" in line:
            folder = line.split("=", 1)[1].strip()
    if not folder:
        return home / app
    return Path(home / folder[2:] if folder.startswith("~/") else folder)


class Registers(dict):
    """A target's registers by name, as the processor's documentation writes
    them ("PC", "AF'"); a lookup ignores case, so ["pc"] finds "PC"."""

    def _name(self, name: object) -> object:
        if isinstance(name, str) and not dict.__contains__(self, name):
            for key in self:
                if key.casefold() == name.casefold():
                    return key
        return name

    def __getitem__(self, name: object) -> int:
        return dict.__getitem__(self, self._name(name))

    def __contains__(self, name: object) -> bool:
        return dict.__contains__(self, self._name(name))

    def get(self, name: object, default: Any = None) -> Any:
        return dict.get(self, self._name(name), default)


class Session:
    def __init__(self, workdir: os.PathLike | str, product: str, project: os.PathLike | str | None = None,
                 paths: Optional[dict[str, os.PathLike | str]] = None):
        """workdir takes the files of one machine: its save folder, outputs and results.
        product: c1600 or c1403. project: the test project root (default: the current directory);
        paths: names of the suite's own folders, relative to project or absolute."""
        self.workdir = Path(workdir).resolve()
        self.product = product
        self.project = Path(project or Path.cwd()).resolve()
        self._harness: Optional[Harness] = None
        self._names: dict[str, Any] = {"project": self.project, "work": self.workdir}
        for name, part in ((product, "root"), ("roms", "roms"), ("examples", "examples"),
                           ("floppies", "floppies"), ("cassettes", "cassettes")):
            self._names[name] = lambda part=part, name=name: self._bundled(name, part)
        if product in MIN_VERSIONS:
            self._names["saved"] = lambda: app_save_folder(APP)
        self._names.update({k: self.project / v for k, v in (paths or {}).items()})
        self._queue: list[str] = []
        self._calcu: Optional[Calcu] = None
        self._replies: list[dict[str, Any]] = []
        self._finalizer: Optional[weakref.finalize] = None

    # ── steps ──────────────────────────────────────────────────────────

    def key(self, names: str, hold: Optional[float] = None) -> "Session":
        """Presses keys by name, several separated by blanks; hold: each held exactly this many
        seconds of machine time."""
        held = "" if hold is None else f" hold={hold}s"
        return self._step(f"key {names}{held}")._step("wait")

    def type(self, text: str) -> "Session":
        """Types one line of text; the line is ended as `type` ends it."""
        return self._step(f"type {text}")._step("wait")

    def wait(self, seconds: Optional[float] = None) -> "Session":
        """Waits in machine time; without seconds until the machine has settled (it waits for the
        user)."""
        return self._step("wait" if seconds is None else f"wait {seconds}s")

    def wait_finished(self) -> "Session":
        """Waits in machine time until the program has ended and the machine has settled."""
        return self._step("wait-finished")

    def expect(self, text: str) -> "Session":
        """Fails the next read if no display line holds text (or matches /regex/)."""
        return self._step(f"expect {text}")

    def not_expect(self, text: str) -> "Session":
        """Fails the next read if a display line holds text."""
        return self._step(f"not-expect {text}")

    def command(self, line: str) -> "Session":
        """Queues any harness command (Calc-U docs/formats/harness.md)."""
        return self._step(line)

    def _step(self, line: str) -> "Session":
        # The steps queue here, not through command(): a suite's subclass may give command() a
        # meaning of its own (a BASIC direct command, say) without breaking key() and type().
        if "\n" in line:
            raise ValueError(f"step with a line break: {line!r}")
        self._queue.append(line)
        return self

    # ── reads ──────────────────────────────────────────────────────────

    def run(self) -> list[dict[str, Any]]:
        """Sends the queued steps; returns the replies of all steps sent so far."""
        if self._calcu is None:
            self._start()
        while self._queue:
            self._send(self._queue.pop(0))
        return self._replies

    def send(self, line: str) -> Any:
        """Runs the queue, then one command; returns its result."""
        self.run()
        return self._send(line)["result"]

    @property
    def lcd(self) -> list[str]:
        """The text rows of the display."""
        result = self.send("display-text")
        return list(result["rows"]) if result["on"] else []

    @property
    def indicators(self) -> list[str]:
        """The names of the display's indicators that are on (RUN, PRO, SHIFT, ...)."""
        return [item["name"] for item in self.send("display-text")["indicators"]]

    def display(self) -> dict[str, Any]:
        """The display as dots (`rows` of 0/1) or segments, as `display --json` gives it."""
        return self.send("display")

    def about(self) -> dict[str, Any]:
        """Which release runs: product, version, harnessVersion, presetFormat, model, variant, and the ROM files of
        the machine as built, each {file, md5, user, place}."""
        return self.send("about")

    def peek(self, target: str, space: str, address: int, count: int = 1, **qualifiers: Any) -> bytes:
        """count cells read without side effects (an unreadable cell is 0);
        qualifiers such as bank=2, vbank=17."""
        out = self.workdir / "peek.bin"
        self.send(f"peek {target} {space} {address:#x} {count}{_qualifiers(qualifiers)} file={out}")
        return out.read_bytes()

    def poke(self, target: str, space: str, address: int, values: bytes, **qualifiers: Any) -> None:
        """Writes the cells from address on, one per byte of values; qualifiers as peek."""
        self.send(f"poke {target} {space} {address:#x} {_values(values)}{_qualifiers(qualifiers)}")

    def registers(self, target: str) -> Registers:
        """The registers of target, by name, as numbers; a name is looked up
        ignoring case."""
        return Registers({name: int(value, 0) for name, value in self.send(f"registers {target}").items()})

    def set_register(self, target: str, name: str, value: int) -> None:
        self.send(f"set-register {target} {name} {value:#x}")

    def step(self, count: int = 1, level: str = "cpu") -> dict[str, Any]:
        """Carries out count steps of the paused machine; returns the run state."""
        return self.send(f"step {level} {count}")

    def expect_memory(self, target: str, space: str, address: int, values: bytes, **qualifiers: Any) -> None:
        """Raises MachineError if the cells do not hold values."""
        self.send(f"expect-memory {target} {space} {address:#x} {_values(values)}{_qualifiers(qualifiers)}")

    def save_state(self, path: os.PathLike | str) -> None:
        self.send(f"state-save {Path(path).resolve()}")

    def restore_state(self, path: os.PathLike | str) -> None:
        self.send(f"state-restore {Path(path).resolve()}")

    def run_to(self, target: str, address: int, timeout: float, **qualifiers: Any) -> float:
        """Runs until target reaches address; MachineError if not within timeout
        seconds of machine time. The machine stays paused there; returns the
        seconds it took. A paused machine runs on first, so a run_to to where it
        stands comes back there the next time round."""
        self.send(f"break {target} {address:#x}{_qualifiers(qualifiers)}")
        try:
            # After the break: a resume passes the breakpoint it stands on.
            if self._send("state run-state")["result"]["state"]["paused"]:
                self._send("resume")
            waited = self._send(f"wait {timeout}s")["result"]
        finally:
            self._send(f"break off {target} {address:#x}")
        if "runState" not in waited:
            raise MachineError(f"{target} did not reach {address:#x} within {timeout} s")
        return waited["seconds"]

    def wait_for(self, text: str, timeout: float = 60.0, step: float = 0.25) -> "Session":
        """Runs the queued steps, then waits in steps of `step` seconds of machine time until a
        display line holds text (or matches /regex/, as expect); MachineError after `timeout`.
        For a screen the machine passes without settling, such as a title shown during a timed
        delay, or a program that waits for the serial port."""
        self.run()
        waited = 0.0
        while True:
            try:
                self._send(f"expect {text}")
                return self
            except MachineError as e:
                if waited >= timeout:
                    raise MachineError(f"{text!r} not on the display within {timeout} s: {e}") from None
            self._send(f"wait {step}s")
            waited += step

    def resume(self) -> dict[str, Any]:
        """Runs the queue, then lets the paused machine run on; returns the run state."""
        return self.send("resume")

    def close(self) -> None:
        if self._finalizer:
            self._finalizer()

    # ── paths ──────────────────────────────────────────────────────────

    def path(self, path: os.PathLike | str) -> Path:
        """An absolute path as it is; `$name/rest` in the named folder; anything else in the
        test project root."""
        text = os.fspath(path)
        if text.startswith("$"):
            name, _, rest = text[1:].partition("/")
            base = os.environ.get(f"CALCU_PATH_{name.upper()}")
            if base is None:
                if name not in self._names:
                    raise MachineError(f"{text}: no path name ${name}; the names: "
                                       + ", ".join("$" + n for n in sorted(self._names)))
                base = self._names[name]
                if callable(base):
                    base = base()
            return (self.project / base / rest).resolve()
        return (self.project / text).resolve()

    def add_path_name(self, name: str, folder: Any) -> None:
        """For the product layer: a name for a folder, or a function giving it when it is used."""
        self._names.setdefault(name, folder)

    @property
    def harness(self) -> Harness:
        """The harness this machine runs on (found at the first use); MachineError if none."""
        if self._harness is None:
            try:
                self._harness = find_harness(self.product)
            except HarnessNotFound as e:
                raise MachineError(str(e)) from None
        return self._harness

    def _bundled(self, name: str, part: str) -> Path:
        layout: Optional[Layout] = self.harness.layout()
        if layout is None:
            problem = self.harness.layout_problem()
            raise MachineError(f"${name}: the bundled files of {self.harness} are not known"
                               + (f" ({problem})" if problem else "") + f"; set CALCU_PATH_{name.upper()}")
        return getattr(layout, part)

    # ── for the product layer ─────────────────────────────────────────

    def setup(self) -> None:
        """Called once, before the first step is sent. The product layer fits
        modules and media here, for example with self._preset(...)."""

    def _preset(self, name: str, lines: list[str]) -> None:
        """Sets the machine up from a preset of these lines (`model: ...` first), written as
        $work/<name>."""
        preset = self.workdir / name
        preset.write_text("\n".join([f"format-version: {PRESET_FORMAT}", *lines]) + "\n")
        self._send(f"preset {preset}")
        self._send("wait")

    def _existing(self, path) -> Path:
        file = self.path(path)
        if not file.exists():
            raise MachineError(f"{path}: no file {file}")
        return file

    def _slot_lines(self, slots: dict[int, Slot], suffix: str) -> list[str]:
        """The preset's lines for what is in the module slots: a Path, or a str ending in suffix
        or holding a /, is a file; any other str a bundled one's name; None leaves the slot out."""
        lines = []
        for slot, given in slots.items():
            if given:
                is_file = isinstance(given, os.PathLike) or "/" in given or given.endswith(suffix)
                lines.append(f"slot-{slot}: " + (f"{{ file: {self._existing(given)} }}" if is_file
                                                 else f"{{ name: {given} }}"))
        return lines

    def _save(self, place: str, name: str) -> Path:
        """Saves a place (a slot, a disk, the cassette) as it is now as $work/<name>."""
        path = self.workdir / name
        path.unlink(missing_ok=True)
        self.send(f"saveas {{ place: {place}, as: live, file: {path} }}")
        return path

    def _start(self) -> None:
        harness = self.harness
        if str(harness) in _SILENT:
            raise MachineError(_SILENT[str(harness)])
        self.workdir.mkdir(parents=True, exist_ok=True)
        for sub in ("save", "out"):
            (self.workdir / sub).mkdir(exist_ok=True)
        self._calcu = Calcu(harness, options=["--save-folder", str(self.workdir / "save"),
                                              "--output-folder", str(self.workdir / "out")],
                            timeout=TIMEOUT_SECONDS)
        self._finalizer = weakref.finalize(self, self._calcu.close)
        self._probe(harness)
        self.setup()
        try:
            about = self._calcu.send("about")["result"]
        except Refused:
            about = None
        started = {"harness": str(harness), **about} if about else None
        if started and started not in STARTED:
            STARTED.append(started)

    def _probe(self, harness: Harness) -> None:
        # An app older than its --serve opens its window and never answers; a calcu older than
        # `about` refuses it. Either is too old for the kit; any other says its protocol's version.
        assert self._calcu is not None
        try:
            about = self._calcu.send("about", timeout=PROBE_SECONDS)["result"]
        except TimeoutError:
            _SILENT[str(harness)] = (f"{harness} did not answer within {PROBE_SECONDS} s: an app without "
                                     f"--serve? Install a newer one, or set CALCU or {APP_ENV}")
            raise MachineError(_SILENT[str(harness)]) from None
        except Refused as e:
            raise MachineError(f"{harness} has no `about` ({e}): too old for the test kit") from None
        except RuntimeError as e:
            raise MachineError(str(e)) from None
        if problem := protocol_problem(about):
            raise MachineError(f"{harness}: {problem}")

    def _send(self, line: str) -> dict[str, Any]:
        if self._calcu is None:
            raise MachineError(f"{line}: the machine is not started")
        try:
            reply = self._calcu.send(line)
        except (Refused, TimeoutError, RuntimeError) as e:
            raise MachineError(f"{line}: {e}") from None
        self._replies.append(reply)
        return reply
