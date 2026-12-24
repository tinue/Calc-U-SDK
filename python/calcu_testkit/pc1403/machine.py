"""The PC-1403H, PC-1403, PC-1401, PC-1402, PC-1360, PC-1421, PC-1261, PC-1460 and PC-1350 as a pytest test machine,
on Calc-U-1600's harness (calcu_testkit.session). The user guide is docs/testkit/manual.md of Calc-U-SDK.

    machine = Machine(tmp_path, model="PC-1403H", printer="CE-126P")
    machine.type('LPRINT "HELLO"')
    assert machine.paper() == ["HELLO"]

Every machine starts the same way: built cold from a preset of its model and peripherals,
the question whether to clear the memory (PC-1403H, PC-1403, PC-1460) or the RAM card (PC-1360) answered
with Y, then BASIC: RUN mode, `>` on the display. Steps collect until a result is read (`lcd`, `listing()`, `paper()`,
`run()`, `peek()`, ...); then they run on one live machine. The PC-1421, PC-1261, PC-1460 and PC-1350 run in
the harness only (no app shows them).

Calc-U cannot tokenize the BASIC of the PC-1261 and the PC-1460 yet: their ROM does it. Type the
program and read what it stored with peek(): from the address in 66E1-66E2 (PC-1261) or FF01-FF02
(PC-1460), low byte first, to the one in the two bytes behind. `listing()`, `save_basic()` and
`load_basic()` of a listing or tape image raise MachineError there.

Keys are named as the harness names them (Calc-U products/calc-u-1600/sc61860/core/Board/
Sc61860Keyboard.cpp): letters and digits, `enter`, `spc`, `shift`, `def`, `sml`, `basic`, `cal`,
`cce`, `brk` (ON/BRK), `up`, `down`, `left`, `right`, `plus`, `minus`, `mul`, `div`, `eq`, `dot`,
`comma`, `sign`, `lpar`, `rpar`, `xm`, `rm`, `mplus`, `fse`, `stat`, `recip`, `hyp`, `sin`, `cos`,
`tan`, `hex`, `deg`, `ln`, `log`, `exp`, `pow`, `sqrt`, `sq`; on the PC-1421 its financial keys
in place of the function keys. The PC-1360 and PC-1350 have `mode` (RUN and PRO) in place of `basic` and `cal`,
and `cls`, `ins`, `del`, `colon`, `semicolon`; none of the function keys. The PC-1460 has the
PC-1403's keys. The PC-1261 has a slide switch in place of `basic` and `cal`: `mode` moves it between
RUN and PRO, `shift`, `mode` to RSV; `run`, `pro` and `rsv` set it to that position; its brackets, comma, colon and semicolon are shifted (type() presses SHIFT).
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional

from ..session import MachineError, Session, Slot

__all__ = ["CPU", "Machine", "MachineError", "MODELS"]

PRODUCT = "c1403"


@dataclass(frozen=True)
class _Model:
    """What differs between the models (Calc-U docs/formats/preset.md)."""
    drive: bool = False      # takes a disk drive on the 11-pin port beside the printer
    card_slots: int = 0      # module slots for RAM cards
    needs_card: bool = True  # shows only an asterisk without one (where it has slots)
    cal_mode: bool = True    # starts in CAL mode, else in RUN mode


_MODELS = {
    "PC-1403H": _Model(drive=True),
    "PC-1403": _Model(drive=True),
    "PC-1401": _Model(),
    "PC-1402": _Model(),
    "PC-1360": _Model(drive=True, card_slots=2, cal_mode=False),
    "PC-1421": _Model(),
    "PC-1261": _Model(cal_mode=False),
    "PC-1460": _Model(drive=True, card_slots=1),
    "PC-1350": _Model(card_slots=1, needs_card=False, cal_mode=False),
}
MODELS = tuple(_MODELS)
DEFAULT_CARD = "RAM card 32 KB"   # in slot 1 of a model that needs a card
PRINTERS = ("CE-126P",)
DISK_DRIVES = ("CE-140F",)
CPU = "SC61860"   # the debug target of peek, poke, registers, run_to: peek(CPU, "memory", ...)


def _models_with(feature: str) -> str:
    models = [name for name, model in _MODELS.items() if getattr(model, feature)]
    return " and ".join(filter(None, [", ".join(models[:-1]), models[-1]]))


class Machine(Session):
    def __init__(self, workdir, model: str = "PC-1403H", printer: Optional[str] = None,
                 disk_drive: Optional[str] = None, host_drive=None, slot_1: Slot = None,
                 slot_2: Slot = None, project=None, paths=None):
        """model: PC-1403H, PC-1403, PC-1401, PC-1402, PC-1360, or, in the harness only, PC-1421,
        PC-1261, PC-1460 or PC-1350.
        printer: CE-126P, with its cassette recorder. disk_drive: CE-140F, drives X: and Y:
        (PC-1403H, PC-1403, PC-1360, PC-1460). host_drive: a folder as a CE-140F's disk: X:, or Y: beside
        the disk_drive (the same models). slot_1, slot_2: the RAM cards of the PC-1360, slot_1 the PC-1460's and PC-1350's: a fresh one by
        name (`RAM card 8 KB`; 2, 4, 8, 16 or 32 KB; the PC-1350 takes 8 and 16 KB) or a card file: a Path, or a str ending in
        .ramcard.yaml or holding a /; without slot_1, a fresh 32 KB card is in slot 1,
        on the PC-1350 none. project, paths: see Session.path()."""
        super().__init__(workdir, PRODUCT, project, paths)
        if model not in MODELS:
            raise MachineError(f"model {model}: none of {', '.join(MODELS)}")
        if printer not in (None, *PRINTERS):
            raise MachineError(f"printer {printer}: none of {', '.join(PRINTERS)}")
        if disk_drive not in (None, *DISK_DRIVES):
            raise MachineError(f"disk_drive {disk_drive}: none of {', '.join(DISK_DRIVES)}")
        has = _MODELS[model]
        if (disk_drive or host_drive) and not has.drive:
            raise MachineError(f"the {model} takes no disk drive; only the {_models_with('drive')} do")
        if (slot_1 or slot_2) and not has.card_slots:
            raise MachineError(f"the {model} takes no RAM card; only the {_models_with('card_slots')} do")
        if slot_2 and has.card_slots < 2:
            raise MachineError(f"the {model} has one slot for a RAM card: slot_1")
        self.model = model
        self.printer = printer
        self.disk_drive = disk_drive
        self.host_drive = host_drive
        if has.card_slots and has.needs_card and not slot_1:
            slot_1 = DEFAULT_CARD
        self._slots = self._slot_lines({1: slot_1, 2: slot_2}, ".ramcard.yaml")

    # ── steps ──────────────────────────────────────────────────────────

    def load(self, path, address: Optional[int] = None) -> "Machine":
        """Loads machine code straight into RAM: a CSAVE M tape image (.tap) or a CE-140F file
        (.ce140f.bin) at its own address, a headerless .bin at address. It is not started: CALL it
        (`type("CALL &E000")`)."""
        where = "" if address is None else f" address={address:X}"
        return self._step(f"load-code {self.path(path)}{where}")

    def load_basic(self, path) -> "Machine":
        """Loads a BASIC program (a .bas listing, a CSAVE tape image .tap, program lines .img)
        straight into the program area, tokenized for the model."""
        return self._step(f"load-basic {self.path(path)}")._step("wait")

    def floppy(self, path=None, side: int = 0, name: Optional[str] = None) -> "Machine":
        """Inserts a floppy disk into the CE-140F's X:: a file (.floppy.yaml) or a bundled disk by
        name (`Formatted`, `Blank`). Needs disk_drive CE-140F."""
        return self._medium("floppy", path, name, side=side)

    def floppy_y(self, path=None, side: int = 0, name: Optional[str] = None) -> "Machine":
        """Inserts a floppy disk into the CE-140F's Y: (none while a host drive is Y:)."""
        return self._medium("floppy", path, name, side=side, place="floppy-y")

    def cassette(self, path=None, name: Optional[str] = None) -> "Machine":
        """Inserts a cassette into the CE-126P's recorder: a file (.cassette.yaml) or a bundled one
        by name (`Blank`). Needs printer CE-126P."""
        return self._medium("cassette", path, name)

    def eject(self, place: str) -> "Machine":
        """Ejects the disk of `floppy` (X:) or `floppy-y` (Y:), or the `cassette`."""
        return self._step(f"eject {place}")

    def power(self, on: bool) -> "Machine":
        """Sets the POWER switch (the PC-1261's slide switch, OFF and back). OFF while the machine waits for a key switches it off (the
        display goes blank); ON starts it again with its memory kept, in CAL mode
        (the PC-1261 and PC-1360, which have none, in RUN mode)."""
        if on:
            return self._step("switch power on")._step("wait")
        # Off, the machine never settles: a wait without seconds would last its hour.
        return self._step("switch power off")._step("wait 1s")

    def cut_paper(self) -> "Machine":
        """Cuts the CE-126P's paper: paper() starts empty again."""
        return self._step("cut-paper")

    def _medium(self, step: str, path, name: Optional[str], **more: Any) -> "Machine":
        if (path is None) == (name is None):
            raise ValueError(f"{step}: a file or a name, one of them")
        fields = [f"file: {self.path(path)}" if path is not None else f"name: {name}"]
        fields += [f"{key}: {value}" for key, value in more.items()]
        return self._step(f"{step} {{ {', '.join(fields)} }}")

    # ── reads ──────────────────────────────────────────────────────────

    def listing(self) -> list[str]:
        """The BASIC program as listing lines, de-tokenized (`10 PRINT "A"`)."""
        return list(self.send("list-basic"))

    def save_basic(self, path) -> Path:
        """Writes the BASIC program to a file: a CSAVE tape image when it ends in .tap (named by
        the file's stem, up to 7 characters), else a listing. Returns the file's path."""
        file = self.path(path)
        self.send(f"c1403 save-basic {file}")
        return file

    def paper(self) -> list[str]:
        """The text lines on the CE-126P's paper."""
        return list(self.send("paper text"))

    def tape(self) -> dict[str, Any]:
        """The cassette recorder: {cassette: playing|recording|empty, position, length, motor}."""
        return self.send("tape status")

    def floppy_file(self, place: str = "floppy") -> Path:
        """The disk in X: (`floppy`) or Y: (`floppy-y`) as it is now, saved as
        $work/<place>.floppy.yaml; returns its path, for another machine's floppy()."""
        return self._save(place, f"{place}.floppy.yaml")

    def cassette_file(self) -> Path:
        """The cassette as it is now, saved as $work/cassette.cassette.yaml (its sound beside it);
        returns its path, for another machine's cassette()."""
        return self._save("cassette", "cassette.cassette.yaml")

    def card_file(self, slot: int = 1) -> Path:
        """The PC-1360's, PC-1460's or PC-1350's RAM card in a slot as it is now, saved as $work/slot-<n>.ramcard.yaml;
        returns its path, for another machine's slot_1 or slot_2."""
        return self._save(f"slot-{slot}", f"slot-{slot}.ramcard.yaml")

    def setup(self) -> None:
        lines = [f"model: {self.model}"]
        if self.printer:
            lines.append(f"printer: {self.printer}")
        if self.disk_drive:
            lines.append(f"disk-drive: {self.disk_drive}")
        if self.host_drive:
            folder = self.path(self.host_drive)
            folder.mkdir(parents=True, exist_ok=True)
            lines.append(f"host-drive: {{ folder: {folder} }}")
        lines += self._slots
        self._preset("setup." + self.model.lower().replace("-", ""), lines)
        # MEMORY ALL CLEAR O.K.?, RAM CARD S1 CLEAR O.K. ? (not asked for a card with a program)
        if any("CLEAR O.K." in row for row in self._send("display-text")["result"]["rows"]):
            self._send("key y")
            self._send("wait")
        if _MODELS[self.model].cal_mode:
            self._send("key basic")   # to RUN mode
            self._send("wait")
