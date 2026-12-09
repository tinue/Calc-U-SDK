# Automated tests with Calc-U

Write pytest tests that run on an emulated Sharp pocket computer: a PC-1500, PC-1500A or PC-1600
(Calc-U-1600), or a PC-1403H, PC-1403, PC-1401, PC-1402 or PC-1421 (Calc-U-1403). Press keys, type
lines, plug modules and media, then check the display, memory, modules, the paper or the BASIC
program. Each test gets a fresh machine; many run in parallel.

The test kit is the Python package `calcu-testkit` in [`python/`](../../python/): a pytest plugin on
the Calc-U harness, which the installed app runs without a window (`Calc-U-1600 --serve`). It was
developed together with spellbound.

Contents: [1 Setup](#1-setup) · [2 A test project](#2-a-test-project) ·
[3 Example: MODE 1 and memory modules](#3-example-mode-1-and-memory-modules) ·
[4 Example: RENUM on the PC-1500](#4-example-renum-on-the-pc-1500) ·
[5 Example: the serial ports](#5-example-the-serial-ports) ·
[6 Example: the PC-1403](#6-example-the-pc-1403) · [7 Paths](#7-paths) ·
[8 Reference](#8-reference) · [Appendix: how it works](#appendix-how-it-works)

## 1 Setup

You need:

- **The app:** Calc-U-1600 and/or Calc-U-1403 from https://calc-u.org, a release with `--serve`
  (Calc-U-1600 1.0, Calc-U-1403 0.2 or later). It carries the ROMs, the bundled modules, media and
  examples; nothing else of Calc-U is needed.
- **[uv](https://docs.astral.sh/uv/)**, which brings Python and pytest: `brew install uv` (macOS),
  `curl -LsSf https://astral.sh/uv/install.sh | sh` (Linux, WSL).
- **This SDK** checked out, for the kit: `git clone https://github.com/tinue/Calc-U-SDK.git`.

**Finding the harness.** The kit looks for it in this order:

| | Where | Runs |
|---|---|---|
| 1 | `CALCU`: a `calcu` program, for both products (a Calc-U build: `build/…/library/harness/cli/calcu`) | `calcu --product c1600 --json serve` |
| 2 | `CALCU_APP_1600`, `CALCU_APP_1403`: that product's app, as its program, its macOS bundle (`…/Calc-U-1600.app`) or its install folder | `<app> --serve` |
| 3 | The installed app: macOS `/Applications/<App>.app`, `~/Applications/<App>.app`, then where Spotlight finds `<App>.app`; Windows `%ProgramFiles%\<App>\<App>.exe`, `%LOCALAPPDATA%\Programs\<App>\<App>.exe`; Linux `<App>` or `<App>*.AppImage` (any case) on `PATH` or in `~/Applications`, `~/AppImages`, `~/.local/bin`, `~/bin`, `/opt`, `/opt/<App>`, `/usr/local/bin`, `~/Downloads` | `<app> --serve` |

`<App>` is `Calc-U-1600` or `Calc-U-1403`. Without any of them a test fails with `MachineError`
saying where it looked. An app too old for `--serve` (Calc-U-1600 before 1.0.0, Calc-U-1403 before
0.2.0) is passed over where its version can be read (a macOS bundle), else its first machine fails
within 30 seconds and the run's other machines on it at once, saying so.

**Check.** The kit's own tests and the two example projects of this guide:

```sh
cd Calc-U-SDK/python
./run_tests.sh                          # uv run pytest -n auto, then the examples
```

## 2 A test project

A test project is a folder of its own, anywhere:

```
~/pc-tests/
├── pyproject.toml      made by uv: pytest, pytest-xdist and the kit
├── pytest.ini          the product; names for your folders
├── conftest.py         one line: loads the kit
├── programs/           your files, wherever you like in the project
│   └── jumps.bas
├── test_mode1.py
└── test_renum.py
```

**1. Make it.**

```sh
mkdir ~/pc-tests && cd ~/pc-tests
uv init --bare
uv add --dev pytest pytest-xdist ~/Calc-U-SDK/python    # the kit, from your SDK checkout
mkdir programs
```

Without a checkout, uv takes the kit from GitHub:
`uv add --dev "calcu-testkit @ git+https://github.com/tinue/Calc-U-SDK#subdirectory=python"`.

**2. `pytest.ini` and `conftest.py`.** `pytest.ini` says which machine `make_machine` makes
(`c1600`, the default, or `c1403`) and, if you like, names your own folders:

```ini
[pytest]
calcu_product = c1600
calcu_paths =
    programs = programs
```

`conftest.py` loads the kit's pytest plugin: the fixture `make_machine` and the path names of
[7 Paths](#7-paths).

```python
pytest_plugins = ["calcu_testkit"]
```

**3. A first test,** `test_hello.py`:

```python
def test_hello(make_machine):
    machine = make_machine().type('PRINT "=";6*7')
    assert "= 42" in machine.lcd
```

**4. Run.**

```sh
uv run pytest -n auto          # all tests, in parallel
uv run pytest -k hello         # some of them
```

How a test runs:

- `make_machine(...)` makes a machine in a work folder of its own (under pytest's temporary
  folders). Nothing runs yet.
- Steps (`key`, `type`, `wait`, `expect`, …) are collected. Each `key` and `type` waits until the
  machine has settled again: it waits for the user, and nothing is busy.
- A read (`lcd`, `listing()`, `card()`, `paper()`, `run()`, …) starts the harness the first time,
  then runs the collected steps and returns the result. Steps after a read continue from there.
- A failed `expect` or a refused step raises `MachineError` with the reason: the test fails with
  the screen in the message.

A fresh machine always starts the same way: a PC-1600 in RUN mode, a PC-1500 or PC-1500A in PRO
mode, a PC-1403H, PC-1403, PC-1401, PC-1402 or PC-1421 in RUN mode, all with `>` on the screen. So
a test knows the mode without looking.

## 3 Example: MODE 1 and memory modules

The examples are test projects in this SDK, [`example/`](example/) (PC-1500/1600) and
[`example-pc1403/`](example-pc1403/), that run as they are, with the kit of `python/`:
`cd python && uv run pytest -n auto ../docs/testing/example`.

On the PC-1600, `MODE 1` switches to PC-1500 mode. It needs the RAM the PC-1500 code sees to be one
flat block of at most 16 KB. A banked PC-1600 module (the bank number on the data bus, Port 28H)
refuses it with `ERROR 110`, and so does more than one module's RAM.

| Slot 1 | Slot 2 | `MODE1` |
|---|---|---|
| — | — | accepted |
| CE-151, CE-155 or CE-161 | — | accepted |
| CE-163F or CE-1638 | — | accepted: the ROM can't detect their RAM and ignores the module |
| — | CE-161, CE-163F or CE-1638 | accepted (their banks are ignored) |
| CE-1600M (32 KB) | — | ERROR 110 |
| — | CE-1600M, CE-1601M, 256K custom or superRAM r4 | ERROR 110 |
| CE-155 | CE-163F or CE-1638 | ERROR 110 |

The CE-163F and CE-1638 are PC-1500 modules: they take their bank from the address bus, so the
PC-1600 doesn't treat them as banked. In slot 1 their bank changes all the time, the ROM finds no
RAM, and `MEM` stays as it is without a module.

`test_mode1.py`:

```python
import pytest

REFUSED, ACCEPTED = True, False
CASES = {
    "none":               ({}, ACCEPTED),
    "CE-161 in 1":        ({"slot_1": "CE-161"}, ACCEPTED),
    "CE-163F in 1":       ({"slot_1": "CE-163F"}, ACCEPTED),
    "CE-163F in 2":       ({"slot_2": "CE-163F"}, ACCEPTED),
    "CE-1600M in 1":      ({"slot_1": "CE-1600M"}, REFUSED),
    "CE-1600M in 2":      ({"slot_2": "CE-1600M"}, REFUSED),
    "superRAM in 2":      ({"slot_2": "superRAM r4"}, REFUSED),
    "CE-155 and CE-1638": ({"slot_1": "CE-155", "slot_2": "CE-1638"}, REFUSED),
    "a module file in 2": ({"slot_2": "cards/CE-1601M - Progs.module.yaml"}, REFUSED),
}


@pytest.mark.parametrize("slots, refused", CASES.values(), ids=CASES.keys())
def test_mode1(make_machine, slots, refused):
    machine = make_machine(model="PC-1600", **slots)
    machine.key("mode").type("NEW0").key("mode")     # NEW0 needs PRO mode; back to RUN
    machine.type("MODE1")
    if refused:
        machine.expect("ERROR 110")
    else:
        machine.not_expect("ERROR")
    machine.run()
```

- A slot takes a bundled module by its name (`CE-1600M`, …) or a module file. The last case
  uses a module with content, a file of the test project ([7 Paths](#7-paths)).
- `expect` and `not_expect` take effect at the next read; `run()` is a read without a result.
- One test function, nine machines: pytest shows each case by its id, and `-n auto` runs them at
  the same time.

## 4 Example: RENUM on the PC-1500

Calc-U's debugger has a ROM extension as its *PC-1500 ROM extension* example: it adds
`RENUM [new][,[old][,step]]` to PC-1500 BASIC, as a module on the 60-pin bus at &8800. The test
project carries its built ROM, `roms/renum.bin`.

RENUM gives the lines from `old` on (default: the first) the numbers `new`, `new+step`, …
(defaults 10 and 10) and changes every `GOTO`, `GOSUB`, `THEN`, `ON…GOTO` and `RESTORE` to match. On
an error the program stays as it was: `ERROR 19` (a number 0 or above 65279), `ERROR 11` (no line
`old`), `ERROR 30` (the last new number above 65279).

`programs/jumps.bas`, a program with every kind of jump (`$programs/jumps.bas` in the test, by the
name from `pytest.ini`):

```basic
10 REM RENUM DEMO
20 RESTORE 80
30 READ N
40 ON N+1 GOTO 70,50,50,50
50 GOSUB 90
60 IF N THEN 30
70 PRINT "DONE":END
80 DATA 3,2,1,0
90 PRINT N:RETURN
```

The tests try every combination of the model, how the program gets in, and the RENUM command:

| | Choices |
|---|---|
| model | PC-1500, PC-1500A |
| program entry | typed line by line, `load_basic` (straight into memory) |
| command | three that renumber, three that are refused |

`test_renum.py`:

```python
from pathlib import Path

import pytest

# listing() gives the lines as the detokenizer writes them: no blank between a
# variable or number and the keyword after it (ON N+1GOTO, IF NTHEN).
LISTED = [
    "10 REM RENUM DEMO", "20 RESTORE 80", "30 READ N",
    "40 ON N+1GOTO 70,50,50,50", "50 GOSUB 90", "60 IF NTHEN 30",
    '70 PRINT "DONE":END', "80 DATA 3,2,1,0", "90 PRINT N:RETURN",
]
PROGRAM = Path(__file__).parent / "programs"
RENUM_ROM = "roms/renum.bin"
RENUMBERED = {
    "RENUM": LISTED,                          # 10, 20, ... again
    "RENUM 100,,10": [
        "100 REM RENUM DEMO", "110 RESTORE 170", "120 READ N",
        "130 ON N+1GOTO 160,140,140,140", "140 GOSUB 180", "150 IF NTHEN 120",
        '160 PRINT "DONE":END', "170 DATA 3,2,1,0", "180 PRINT N:RETURN",
    ],
    "RENUM 1000,50,100": [                    # from line 50 on only
        "10 REM RENUM DEMO", "20 RESTORE 1300", "30 READ N",
        "40 ON N+1GOTO 1200,1000,1000,1000", "1000 GOSUB 1400", "1100 IF NTHEN 30",
        '1200 PRINT "DONE":END', "1300 DATA 3,2,1,0", "1400 PRINT N:RETURN",
    ],
}
REFUSED = {"RENUM 100,,0": "ERROR 19", "RENUM 60000,,1000": "ERROR 30", "RENUM 100,55": "ERROR 11"}


@pytest.fixture(params=["PC-1500", "PC-1500A"])
def machine(request, make_machine):
    renum = {"file": RENUM_ROM, "address": 0x8800, "pv": 0}
    return make_machine(model=request.param, bus_rom=[renum])


@pytest.fixture(params=["typed", "load_basic"])
def with_program(request, machine):
    machine.key("cl").type("NEW0")             # a fresh PC-1500 is in PRO mode
    if request.param == "typed":
        for line in (PROGRAM / "jumps.bas").read_text().splitlines():
            machine.type(line)
    else:
        getattr(machine, request.param)("$programs/jumps.bas")
    return machine.key("mode")                 # to RUN mode


@pytest.mark.parametrize("command", RENUMBERED)
def test_renum(with_program, command):
    assert with_program.type(command).listing() == RENUMBERED[command]


@pytest.mark.parametrize("command", REFUSED)
def test_renum_refused(with_program, command):
    machine = with_program.type(command).expect(REFUSED[command])
    assert machine.listing() == LISTED
```

Two fixtures with two choices each, two tests with three commands each: 24 runs. A fixture
with `params` multiplies every test that uses it.

`listing()` gives the lines as the program's detokenizer writes them, which isn't always as they
were typed: no blank between a variable or number and the keyword after it (`ON N+1GOTO`,
`IF NTHEN`). Write the expected lines in that form.

## 5 Example: the serial ports

The PC-1600 has its own RS-232C port, `COM1:`. The PC-1500 and PC-1500A get one with the CE-158
interface (the PC-1600 too, in MODE 1, without a CE-1600P). A test plays the other side of the
cable with harness commands: `rs232c` is the PC-1600's port, `ce158` the CE-158's.

| Command, from `command()` | Does |
|---|---|
| `c1600 serial rs232c\|ce158 feed <file> [hold=<n>]` | sends the file's bytes to the machine, one per character time at the speed the port is set to, after `n` character times of nothing |
| `c1600 serial rs232c\|ce158 capture <file>` | writes what the machine sends into the file; the file is complete when the harness ends |
| `c1600 serial rs232c\|ce158 report` | with `send()`: `baud` (0 when not set), `used`, `fed` and `taken` (bytes fed, bytes the machine took), `sent` (everything the port sent, as text: printable ASCII and LF as they are, CR left out, any other byte `<XX>`); for the CE-158 also `printer`, its parallel port |

The other side holds CTS, DSR and CD on: the PC-1600 sends without a `SNDSTAT` of its own. The
BASIC side, as the examples set it up:

| | PC-1600, `COM1:` | CE-158 |
|---|---|---|
| speed, bits, parity, stop bits | `SETCOM "COM1:",9600,8,N,1,N,N` (then XON/XOFF and shift in/out, both off) | `SETCOM 1200,8,N,1` (50 to 2400 baud) |
| handshake lines | automatic | `OUTSTAT 0`: RTS and DTR on (off at power-on) |
| `INPUT` from the port, `LPRINT` to it | `SETDEV "COM1:",KI,PO`; line ends with `PCONSOLE "COM1:",0,2` (CR LF) | `SETDEV KI,PO` (`DO` for `PRINT`) |
| a program out, a program in | `SAVE"COM1:",A` (ASCII: CR LF after each line, 1AH at the end), `LOAD"COM1:"` | `SETDEV CO`, then `CSAVE "name"`; `SETDEV CI`, then `CLOAD "name"` |

`test_serial.py`, with `programs/greet.bas`, a console program:

```basic
10 SETCOM "COM1:",9600,8,N,1,N,N
20 PCONSOLE "COM1:",0,2
30 SETDEV "COM1:",KI,PO
40 LPRINT "NAME?"
50 INPUT N$
60 LPRINT "HELLO ";N$
70 END
```

```python
from pathlib import Path

PROGRAMS = Path(__file__).parent / "programs"
COM1 = 'SETCOM "COM1:",9600,8,N,1,N,N'
LISTED = (PROGRAMS / "greet.bas").read_text().splitlines()   # listing() gives these lines as they are


def test_console(make_machine, tmp_path):
    name = tmp_path / "name.txt"
    name.write_bytes(b"WORLD\r")                 # INPUT takes the line up to CR
    machine = make_machine(model="PC-1600")
    machine.key("mode").type("NEW0").load_basic("$programs/greet.bas").key("mode")
    machine.type("RUN")                          # until INPUT waits for the port
    machine.command(f"c1600 serial rs232c feed {name}").wait()
    report = machine.send("c1600 serial rs232c report")
    assert report["sent"].splitlines() == ["NAME?", "HELLO WORLD"]
    assert report["taken"] == report["fed"] == 6


def test_save(make_machine, tmp_path):
    sent = tmp_path / "sent.bas"
    machine = make_machine(model="PC-1600")
    machine.key("mode").type("NEW0").load_basic("$programs/greet.bas").key("mode")
    machine.command(f"c1600 serial rs232c capture {sent}")
    machine.type(COM1).type('SAVE"COM1:",A').run()   # type waits until the SAVE has ended
    machine.close()                              # the capture file is complete when the harness ends
    data = sent.read_bytes()
    assert data.endswith(b"\r\n\x1a")            # CR LF after each line, 1AH at the end
    assert [line.rstrip() for line in data[:-3].decode("ascii").split("\r\n")] == LISTED


def test_load(make_machine, tmp_path):
    file = tmp_path / "greet.txt"
    file.write_bytes(b"".join(line.encode("ascii") + b"\r\n" for line in LISTED) + b"\x1a")
    machine = make_machine(model="PC-1600")
    machine.key("mode").type("NEW0").key("mode").type(COM1)
    machine.type('LOAD"COM1:"')                  # until the LOAD waits for the port
    machine.command(f"c1600 serial rs232c feed {file}").wait()   # until the LOAD has ended
    assert machine.listing() == LISTED


def test_ce158_csave_cload(make_machine, tmp_path):
    sent = tmp_path / "sent.bin"
    one = make_machine(model="PC-1500A").command("attach interface CE-158")
    one.key("cl").type("NEW0").type('10 PRINT "HELLO"').type("20 GOTO 10").key("mode")
    one.command(f"c1600 serial ce158 capture {sent}")
    one.type("SETCOM 1200,8,N,1").type("OUTSTAT 0").type("SETDEV CO").type('CSAVE "P"')
    listing = one.listing()
    one.close()
    two = make_machine(model="PC-1500A").command("attach interface CE-158")
    two.key("cl").type("NEW0").key("mode")
    two.type("SETCOM 1200,8,N,1").type("OUTSTAT 0").type("SETDEV CI")
    two.type('CLOAD "P"')
    two.command(f"c1600 serial ce158 feed {sent}").wait()
    assert two.listing() == listing == ['10 PRINT "HELLO"', "20 GOTO 10"]
```

- **Waiting for the port:** a program or command that waits for bytes from the port waits for
  a medium, as for a key: `type` returns once INPUT, `LOAD` or `CLOAD` waits with nothing on its
  way. While bytes come (a feed, held ones too) the machine works, and `wait()` lasts until it
  waits again or has ended. The signals: Calc-U's
  [Idle](https://github.com/tinue/Calc-U/blob/main/products/calc-u-1600/docs/developer/Idle.md#a-medium-awaited).
- **A console:** `report` shows what the program sent.
- **A program out:** `type` waits until the `SAVE` has ended. The capture file is complete when
  the harness ends: `run()` sends the collected steps, then `close()` ends it.
- **A program in:** the file is fed once the `LOAD` waits: bytes that come before it has started
  are not loaded.
- **The CE-158:** the machine has no option for it; `command("attach interface CE-158")` plugs it
  in. `CLOADa` needs two seconds of silence between the lines, which `feed` doesn't give: the
  test sends the program the binary way, from one machine to the next.

## 6 Example: the PC-1403

[`example-pc1403/`](example-pc1403/) has `calcu_product = c1403` in its `pytest.ini`, so
`make_machine` makes a PC-1403 machine (`calcu_testkit.pc1403.Machine`). A fresh one is built
cold, MEMORY ALL CLEAR answered with ENTER where the model asks it (PC-1403H, PC-1403), then
BASIC: RUN mode, `>` on the screen. BASIC lines go in in PRO mode: `key("basic")` switches between
RUN and PRO.

`test_calendar.py` runs the calendar program the app bundles (`$examples/printer/…`) for three
years on a PC-1403H and a PC-1401 with a CE-126P, and compares the paper with Python's own
calendar:

```python
import calendar

import pytest

PROGRAMS = {"PC-1403H": "$examples/printer/calendar.bas", "PC-1401": "$examples/printer/calendar-1401.bas"}
DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]


def printed(year: int) -> list[str]:
    """The calendar as the program prints it: per month its name, then a row per weekday."""
    lines = [f"Calendar {year}", ""]
    for month in range(1, 13):
        first, days = calendar.monthrange(year, month)          # weekday of the 1st, Monday 0
        lines.append(f"{calendar.month_name[month]} {year}")
        for weekday, name in enumerate(DAYS):
            start = 1 + (weekday - first) % 7
            pad = "   " if weekday < first else ""
            lines.append(name + pad + "".join(f"{day:>3}" for day in range(start, days + 1, 7)))
        lines.append("")
    return lines


@pytest.mark.parametrize("model", PROGRAMS)
@pytest.mark.parametrize("year", [1900, 2000, 2026])
def test_calendar(make_machine, model, year):
    machine = make_machine(model=model, printer="CE-126P").load_basic(PROGRAMS[model])
    upper = model == "PC-1401"                                     # no lower case
    machine.type("RUN").expect("YEAR CALENDAR" if upper else "Year calendar")   # the title waits
    machine.key("enter").expect("YEAR=?" if upper else "Year=?")
    machine.type(str(year)).wait_finished()
    paper = machine.paper()
    if upper:
        assert paper == [line.upper() for line in printed(year)]
    else:
        assert paper == printed(year)
```

`test_average.py`: a program of the project's own that asks for values (`INPUT` waits like a
prompt, so each `type` returns at the next question), a host drive (a folder as the CE-140F's
disk `X:`), and machine code loaded and started with `CALL`. `programs/average.bas`:

```basic
10 N=0:S=0
20 INPUT "VALUE=?";V
30 IF V<0 THEN 60
40 N=N+1:S=S+V
50 GOTO 20
60 PRINT "AVERAGE=";S/N
70 END
```

```python
def test_average(make_machine):
    machine = make_machine().load_basic("$programs/average.bas")
    machine.type("RUN").expect("VALUE=?")
    for value in (3, 4, 8):
        machine.type(str(value)).expect("VALUE=?")
    assert machine.type("-1").lcd == ["AVERAGE=5."]


def test_saved_on_the_host_drive(make_machine, tmp_path):
    machine = make_machine(host_drive=tmp_path / "disk").load_basic("$programs/average.bas")
    machine.type('SAVE "X:AVERAGE.BAS"').not_expect("ERROR").run()
    assert (tmp_path / "disk" / "AVERAGE.BAS").is_file()
    other = make_machine(model="PC-1403", host_drive=tmp_path / "disk")
    other.type('LOAD "X:AVERAGE.BAS"').not_expect("ERROR")
    assert other.listing() == machine.listing()


def test_machine_code(make_machine, tmp_path):
    code = tmp_path / "store.bin"
    code.write_bytes(bytes([0x10, 0xE0, 0x10, 0x02, 0x2A, 0x52, 0x37]))   # LIDP E010, LIA 2A, STD, RTN
    machine = make_machine().load(code, address=0xE000).type("CALL &E000")
    assert machine.peek("SC61860", "memory", 0xE010, 1) == b"\x2a"
```

- To calculate, type the expression: `type("6*7").lcd[0].strip()` is `"42."`.
- With a `disk_drive="CE-140F"` too, the host drive is `Y:` and the CE-140F's own drive `X:`
  takes disks: `floppy(name="Formatted")`, `floppy("disks/progs.floppy.yaml")`, and `floppy_y()`
  for `Y:` without a host drive. `floppy_file()` saves the disk as it is, for the next machine.
- The CE-126P's cassette: `cassette(name="Blank")`, `CSAVE`, then `cassette_file()` for the next
  machine's `cassette()` and `CLOAD`.

## 7 Paths

The kit brings no modules, media or programs of its own. A test runs on what the app ships, and on
what the test project brings:

- **Shipped:** the bundled modules by name (`CE-1600M`, `superRAM r4`); the ROMs, bundled media and
  examples as files of the app, by `$c1600` / `$c1403` and the names below. The app carries only
  the examples it shows in File ▸ Examples.
- **Brought:** anything else is a file of the test project, whatever the medium: a module still
  being built, a floppy disk or a cassette with your programs, a ROM image, a program. Copy the
  nearest shipped file and change it, or save one in the app (Name & Save, then `$saved`) and
  copy it into the project.

A test names these files and folders by path. A path is one of three:

| Path | Found in | Example |
|---|---|---|
| absolute | as it is | `/Volumes/STICK/cards/test.module.yaml` |
| `$name/…` | the folder the name stands for | `$floppies/formatted.floppy.yaml` |
| anything else | the test project root | `programs/jumps.bas`, `MyFloppy.floppy.yaml` |

The **test project root** is the folder of `pytest.ini`: the same for every test file, whatever
folder pytest is started from.

The names:

| Name | Stands for |
|---|---|
| `$project` | the test project root |
| `$c1600`, `$c1403` | the product's bundled files: the app's data folder (macOS `<App>.app/Contents/Resources`; Windows `resources\` in the install folder; Linux `share/calc-u-1600` beside `bin/`). With `CALCU`, the product's folder in the source tree the program was built from |
| `$roms` | the ROM images: `$c1600` in the app, `$c1600/roms` in the source tree |
| `$examples` | the examples: `$c1600/examples`, in both |
| `$floppies`, `$cassettes` | the bundled media (`formatted.floppy.yaml`, `blank.floppy.yaml`, `blank.cassette.yaml`): `$c1600/floppies` in the app, the library's `media/` in the source tree |
| `$saved` | the save folder of the app, by default `~/Calc-U-1600` or `~/Calc-U-1403`: the media you saved there with Name & Save; from the app's settings file, `[storage] save-folder`; an error if the app was never started |
| `$work` | this machine's work folder (also `machine.workdir`) |
| your own | a folder you name in `pytest.ini`, `calcu_paths` |

`$roms`, `$examples`, `$floppies` and `$cassettes` are the same files with an app and with
`CALCU`: a test that uses them runs on both. An AppImage keeps its files inside it: set
`CALCU_PATH_C1600` (and the others a test uses) to a copy.

Names of your own, one per line, relative to the root or absolute:

```ini
calcu_paths =
    cards = test-cards
    stick = /Volumes/STICK
```

An environment variable `CALCU_PATH_<NAME>` wins over a name, for example on another computer:
`CALCU_PATH_STICK=/media/me/STICK uv run pytest`. An unknown name raises `MachineError`.

- A **slot** value without `/` and without `.module.yaml` is a bundled module's name (`CE-1600M`,
  `superRAM r4`). Anything else is a path: `cards/my-ram.module.yaml`, `$cards/superram-full.module.yaml`.
  A module file is used as the app uses it: one with `template: true` is never written, one
  without (an instance, as `card()` saves it) gets the machine's writes back. Give a test project's
  module fixtures `template: true`, so tests run side by side never see each other's writes; read
  what the machine wrote with `card(n)`. A module file without `battery: true` (a ROM module) is
  plugged as the module it defines and never written.
  The other media are always paths, or a bundled medium's name where a step takes `name=`:
  `floppy("$floppies/formatted.floppy.yaml")`, `floppy("disks/progs.floppy.yaml")`.
- `host_drive` is a folder on your computer, found like any path; usually an absolute one or a
  per-test folder: `host_drive=tmp_path / "drive"`.
- **Files a test makes** belong in pytest's per-test folder `tmp_path` or in `$work`. A module saved
  with `card(2)` is `$work/slot-2.module.yaml`, to put into the next machine; its bytes alone, a
  raw image, are `card(2)` written to a file ([8 Reference](#8-reference)).

## 8 Reference

`make_machine(**options)` → a machine in a work folder of its own: `calcu_testkit.pc1600.Machine`,
or with `calcu_product = c1403` `calcu_testkit.pc1403.Machine`. A suite with steps of its own
overrides the fixture `machine_class` in its `conftest.py`:

```python
import pytest
from calcu_testkit.pc1600 import Machine

pytest_plugins = ["calcu_testkit"]

class MyMachine(Machine):
    def new0(self):
        return self.key("mode").type("NEW0").key("mode")

@pytest.fixture
def machine_class():
    return MyMachine
```

A machine made outside `make_machine`, for example in a session-scoped fixture, takes the project
root and the names itself: `MyMachine(workdir, project=config.rootpath, paths=path_names(config))`
(`from calcu_testkit import path_names`). A test may use both products: make the other one
directly, `calcu_testkit.pc1403.Machine(tmp_path / "pc1403", model="PC-1401")`.

`pytest.ini` keys: `calcu_product` (`c1600`, `c1403`), `calcu_paths`, `calcu_report`,
`calcu_report_title`.

### PC-1500, PC-1500A, PC-1600

Options:

| Option | Values | Default |
|---|---|---|
| `model` | `PC-1500`, `PC-1500A`, `PC-1600` | `PC-1600` |
| `slot_1`, `slot_2` | a bundled module's name or a path; `slot_2` on the PC-1600 only | empty |
| `printer` | `CE-150`, `CE-1600P`, `CE-1600P:old` | none |
| `host_drive` | a folder, the PC-1600's drive `S3:` | none |
| `bus_rom` | a list of `{"file", "address", "pv"}`: ROMs on the 60-pin bus, in plug order | none |

Its own steps and reads:

| | Does, returns |
|---|---|
| `load(path)` | machine code straight into memory (its header gives the address) |
| `load_basic(path)` | a BASIC listing or tokenized BASIC, straight into memory |
| `floppy(path, side=0)`, `cassette(path)`, `eject(place)` | inserts or ejects (`floppy`, `cassette`) a medium |
| `listing()` | the BASIC program as text lines, the detokenizer's (MODE 0 on the PC-1600) |
| `card(slot)` | a module's bytes, in bank order; also saved as `$work/slot-<n>.module.yaml`. As a raw image, the form a preset's `slot-N-rom:` loads into a ROM module: `(tmp_path / "slot-2.bin").write_bytes(machine.card(2))` |

Debug targets: `LH5801` (PC-1500, PC-1500A), `SC7852` (the PC-1600's Z-80). On the PC-1600, `peek(…, bank="3b")` reads the
hidden ROM half P1-B3B and `bank="3a"` P1-B3 at 4000–7FFF, whatever port 3DH selects now (a plain
`bank=3` there is refused); the banks are in Calc-U's
[PC-1500/1600 harness commands](https://github.com/tinue/Calc-U/blob/main/products/calc-u-1600/docs/developer/Harness.md).

The real-time clock is set once, when the machine is built (2000-01-01 00:00:00), and then runs in
machine time: a program that sets it keeps its time for the rest of the test.

Key names: a letter, digit or `+ - * / = ( ) .`; `enter`, `space`, `cl`, `mode`, `shift`, `def`,
`sml`, `rcl`, `rsv`, `off`, `up`, `down`, `left`, `right`, `f1`–`f6`, `on` (or `break`); on the
PC-1600 also `ctrl`, `kbii`, `bs`.

### PC-1403H, PC-1403, PC-1401, PC-1402, PC-1421

`calcu_testkit.pc1403.Machine(workdir, model="PC-1403H", printer=None, disk_drive=None,
host_drive=None, project=None, paths=None)`.

| Option | Values | Default |
|---|---|---|
| `model` | `PC-1403H`, `PC-1403`, `PC-1401`, `PC-1402`, `PC-1421` (the harness only: no app shows it) | `PC-1403H` |
| `printer` | `CE-126P`, with its cassette recorder | none |
| `disk_drive` | `CE-140F`, drives `X:` and `Y:` (PC-1403H and PC-1403) | none |
| `host_drive` | a folder as a CE-140F's disk: `X:`, or `Y:` beside `disk_drive` (PC-1403H and PC-1403) | none |

An option the model does not take raises `MachineError` when the machine is made.

| | Does, returns |
|---|---|
| `load(path, address=None)` | machine code straight into RAM: a `CSAVE M` tape image at its own address, a headerless `.bin` at `address`. Not started: `type("CALL &E000")` |
| `load_basic(path)` | a `.bas` listing (tokenized for the model), a `CSAVE` tape image `.tap`, program lines `.img`, straight into the program area |
| `floppy(path=None, side=0, name=None)`, `floppy_y(…)` | inserts a disk into `X:` / `Y:`: a file, or a bundled one by name (`Formatted`, `Blank`) |
| `cassette(path=None, name=None)` | inserts a cassette into the CE-126P: a file, or `name="Blank"` |
| `eject(place)` | `floppy`, `floppy-y` or `cassette` |
| `power(on)` | the POWER switch: off, the display goes blank; on, the machine starts again in CAL mode with its memory kept |
| `cut_paper()` | cuts the CE-126P's paper |
| `listing()` | the BASIC program as text lines |
| `save_basic(path)` | writes the program: a `CSAVE` tape image when the name ends in `.tap`, else a listing; returns the path |
| `paper()` | the text lines on the CE-126P's paper |
| `tape()` | the cassette recorder: `{cassette: playing\|recording\|empty, position, length, motor}` |
| `floppy_file(place="floppy")`, `cassette_file()` | the disk or cassette as it is now, saved into `$work`; returns its path, for the next machine |

The debug target is `SC61860` (`calcu_testkit.pc1403.CPU`): `peek("SC61860", "memory", 0xE010, 1)`,
`registers("SC61860")` (A, B, I, J, K, L, M, N, X, Y, P, Q, R, DP, PC, C, Z). These machines have no
machine state to save (`save_state` is refused).

Key names, as the harness names them: letters and digits; `enter`, `spc`, `shift`, `def`, `sml`,
`basic`, `cal`, `cce`, `brk` (ON/BRK), `up`, `down`, `left`, `right`, `plus`, `minus`, `mul`, `div`,
`eq`, `dot`, `comma`, `sign`, `lpar`, `rpar`, `xm`, `rm`, `mplus`, `fse`, `stat`, `recip`, `hyp`,
`sin`, `cos`, `tan`, `hex`, `deg`, `ln`, `log`, `exp`, `pow`, `sqrt`, `sq`. The PC-1421 has its
financial keys in place of the function keys (`pct`, `pmt`, `fv`, `pv`, `fin-i`, `fin-n`, `cfi`,
`acc`, `p1p2`, `amrt`, `comp`, `mar`, `sel`, `cst`).

### Steps and reads of every machine

Steps, collected until the next read:

| Step | Does |
|---|---|
| `key(names, hold=None)` | presses keys by name, several separated by blanks: `key("shift mode")`. Each key waits until the machine takes keys and is held until it has taken it, then the machine runs until it has settled. The break key goes in while a program runs too. `hold`: each key held exactly this many seconds, e.g. a finger's press that the program may miss: `key("y", hold=0.1)` |
| `type(text)` | types one line and ENTER |
| `wait(seconds=None)` | waits in machine time; without seconds until the machine has settled: it waits for the user (the prompt, INPUT, a PRINT stop, a program reading INKEY$) and nothing is busy, for 20 frames |
| `wait_finished()` | waits in machine time until the program has ended (back at the BASIC prompt) and the machine has settled |
| `expect(text)`, `not_expect(text)` | the next read fails unless / if a screen line holds text (`/regex/` too). A character that blinks, such as the `:` after the line number of a listed line on the PC-1600, is in one phase or the other at the check: match both, `expect('/10[ :]PRINT/')` |
| `command(line)` | any harness command |

Reads:

| Read | Returns |
|---|---|
| `run()` | runs the steps; the replies |
| `send(line)` | runs the steps, then any harness command; its result (the command's `--json` value), e.g. `send("c1600 serial rs232c report")["sent"]` |
| `wait_for(text, timeout=60)` | runs the steps, then waits in machine time until a screen line holds text (`/regex/` too); for a screen the machine passes without settling, such as a title shown during a `WAIT n` delay, or a program that waits for the serial port |
| `lcd` | the screen's text lines |
| `indicators` | the names of the screen's indicators that are on (`RUN`, `PRO`, `SHIFT`, …) |
| `display()` | the screen's dots (PC-1600: 156 × 32) |
| `about()` | which release runs: `product`, `version`, `presetFormat`, `model`, `variant`, and the machine's ROM files, each `{file, md5, user, place}` |
| `peek(target, space, address, count, bank=, vbank=)` | memory bytes, without side effects |
| `expect_memory(target, space, address, values, …)` | raises unless the bytes match |
| `save_state(path)`, `restore_state(path)` | the whole machine (Calc-U-1600) |
| `run_to(target, address, timeout)` | runs until the CPU reaches the address and stays paused there; seconds taken. A paused machine runs on first, so a `run_to` to where it stands comes back there the next time round |
| `registers(target)` | the registers by name, as numbers; named as the CPU manuals write them (`PC`, `AF'`), looked up in any case (`["pc"]`) |
| `set_register(target, name, value)` (the name in any case), `poke(target, space, address, values, bank=, vbank=)` | write a register, memory bytes |
| `step(count=1)`, `resume()` | steps the paused machine, lets it run on; the run state (`paused`, `reason`, …) |

### The run's report

With `calcu_report` in `pytest.ini`, each run writes a Markdown report into that folder (relative
to the test project root): `latest.md` and one file per run, the last 20 kept. The report is
spellbound's.

```ini
[pytest]
calcu_report = reports
calcu_report_title = superRAM r4 regression
```

- The verdict: `**PASSED**, complete`, or `**FAILED**`, or `PARTIAL: …` with why the run did not
  cover the suite (`-m`, `-k`, `--lf`, `--deselect`, `--maxfail`, single files or tests, an abort).
  A run without tests is FAILED. The terminal shows the verdict with the report's path.
- What was tested on what: the time and length of the run, the test project's commit (with
  `+ uncommitted changes`); per product the version the harness's `about` names and the harness
  (`…/Calc-U-1600 --serve` or `calcu --product c1600`); each ROM file the machines ran with its
  MD5, as a published ROM source names it.
- A table per test file (passed, failed, error, skipped; an error is a failed setup or teardown),
  a total, and per failure its test and the first line of its message.

Facts of the project's own, such as the program under test, come from the hook
`pytest_calcu_report_facts` in `conftest.py`:

```python
from calcu_testkit.report import sha256

def pytest_calcu_report_facts(config):
    program = config.rootpath / "build" / "PROG.BIN"
    return {"PROG.BIN": f"{program} {sha256(program)}"}
```

## Appendix: how it works

```mermaid
flowchart LR
    T[your tests] --> F["make_machine<br/>(calcu_testkit)"] --> M["Machine<br/>(pc1600 / pc1403)"]
    M --> S["Session<br/>(session.py)"] -- "one command per line" --> C["Calc-U-1600 --serve<br/>or calcu serve"]
    C --> E[emulated machine<br/>ROMs, modules, media]
```

| Part | In `python/calcu_testkit/` | Does |
|---|---|---|
| the plugin | `__init__.py`, `plugin.py` | the `make_machine` fixture, the path names, the report |
| `Machine` | `pc1600/machine.py`, `pc1403/machine.py` | the product's part: models, slots, printers, drives, media, `listing()`, `card()`, `paper()` |
| `cardimage.py` | `pc1600/` | reads saved module files into bytes, and the RAM disk on them |
| `Session` | `session.py` | the part common to every product: steps, reads, path names, starting and ending the harness |
| `find_harness` | `harness.py` | the harness and its bundled files: `CALCU`, the app |
| `Calcu` | `serve.py` | the pipe to the harness: one command line, one JSON reply |
| `report.py` | | the run's report |

- `conftest.py` loads `calcu_testkit`; `make_machine` makes the work folder and a `Machine` with
  the project root and the path names. The first read starts the harness (`<App> --serve` or
  `calcu --product <p> --json serve`) with the work folder's `save/` and `out/` as its save and
  output folders, and asks it `about`.
- The `Machine` writes a short preset, `setup.pc1600` (`setup.pc1403h`, …), with the model and
  peripherals, and loads it; the machine starts cold.
- Each step and read is one harness command line: `key mode`, `type NEW0`, `wait`,
  `expect ERROR 110`, `floppy { file: …, side: 0 }`, `c1600 list-basic`. The harness answers each
  with one reply line; a refusal becomes `MachineError`.
- The harness runs the emulation as fast as it can, in machine time: `wait 2s` is two seconds for
  the machine, much less for you. The app's `--serve` and `calcu` give the same replies.
- After a failure, the work folder holds the preset and what the harness wrote: pytest keeps the
  folders of its last three runs (`pytest --basetemp=…` puts them somewhere fixed).

The commands, presets and files behind it are specified in Calc-U:
[the harness](https://github.com/tinue/Calc-U/blob/main/docs/formats/harness.md), its
[PC-1500/1600](https://github.com/tinue/Calc-U/blob/main/products/calc-u-1600/docs/developer/Harness.md) and
[PC-1403](https://github.com/tinue/Calc-U/blob/main/products/calc-u-1403/docs/developer/Harness.md)
commands, [presets](https://github.com/tinue/Calc-U/blob/main/docs/formats/preset.md),
[modules](https://github.com/tinue/Calc-U/blob/main/docs/formats/modules.md) and
[media](https://github.com/tinue/Calc-U/blob/main/docs/formats/media.md).
