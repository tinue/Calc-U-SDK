# Calc-U Testkit Manual

<!-- version -->

Calc-U Testkit runs pytest tests on emulated Sharp pocket computers. A test makes a machine, presses keys, types
lines, loads programs and plugs in modules and media, then checks the display, memory, the printer's paper or the
BASIC program. Each test gets a fresh machine, and many run at the same time. No window opens: the Calc-U app runs
the machine in the background.

| Machines | Emulator |
|---|---|
| PC-1500, PC-1500A, PC-1600 | Calc-U-1600 |
| PC-1403H, PC-1403, PC-1401, PC-1402, PC-1360, PC-1421, PC-1261, PC-1460, PC-1350 | Calc-U-1600 |

The Testkit is the Python package `calcu-testkit`, part of [Calc-U-SDK](https://github.com/tinue/Calc-U-SDK). To
step through a program by hand instead, use the
[Calc-U Debugger](https://github.com/tinue/Calc-U-SDK/blob/main/docs/debugger/manual.md).

## Contents

- Part I: Getting started.
  [1 Install](#1-install) ·
  [2 Quick start](#2-quick-start) ·
  [3 Tutorial: test a BASIC program](#3-tutorial-test-a-basic-program)
- Part II: How-to guides.
  [4 Test machine code](#4-test-machine-code) ·
  [5 Run one test on several setups](#5-run-one-test-on-several-setups) ·
  [6 Plug in modules and ROMs](#6-plug-in-modules-and-roms) ·
  [7 Check what a program prints](#7-check-what-a-program-prints) ·
  [8 Use disks, cassettes and host drives](#8-use-disks-cassettes-and-host-drives) ·
  [9 Talk to a program over the serial port](#9-talk-to-a-program-over-the-serial-port) ·
  [10 Name the folders your tests use](#10-name-the-folders-your-tests-use) ·
  [11 Add steps of your own](#11-add-steps-of-your-own) ·
  [12 Make a machine outside make_machine](#12-make-a-machine-outside-make_machine) ·
  [13 Write a report of each run](#13-write-a-report-of-each-run) ·
  [14 Run on a Calc-U build instead of the app](#14-run-on-a-calc-u-build-instead-of-the-app) ·
  [15 Find out why a test failed](#15-find-out-why-a-test-failed)
- Part III: Reference.
  [16 pytest.ini](#16-pytestini) ·
  [17 Environment variables](#17-environment-variables) ·
  [18 Fixtures](#18-fixtures) ·
  [19 Steps](#19-steps) ·
  [20 Reads](#20-reads) ·
  [21 PC-1500, PC-1500A and PC-1600](#21-pc-1500-pc-1500a-and-pc-1600) ·
  [22 PC-1403H, PC-1403, PC-1401, PC-1402, PC-1360, PC-1421, PC-1261, PC-1460 and PC-1350](#22-pc-1403h-pc-1403-pc-1401-pc-1402-pc-1360-pc-1421-pc-1261-pc-1460-and-pc-1350) ·
  [23 Paths](#23-paths) ·
  [24 Serial port commands](#24-serial-port-commands) ·
  [25 The run's report](#25-the-runs-report) ·
  [26 Other classes and functions](#26-other-classes-and-functions) ·
  [27 Limits](#27-limits)
- Part IV: Explanation.
  [28 How a test runs](#28-how-a-test-runs) ·
  [29 Why steps wait until the machine settles](#29-why-steps-wait-until-the-machine-settles) ·
  [30 Why the Testkit brings no modules or media](#30-why-the-testkit-brings-no-modules-or-media)
- Appendices.
  [A Troubleshooting](#a-troubleshooting) ·
  [B Words used in this manual](#b-words-used-in-this-manual)

---

## Part I: Getting started

### 1 Install

You need three things:

- **The app.** Calc-U-1600 1.0.0 or later, for the PC-1403 family and the PC-1360 1.1.0 or later,
  or both, from [calc-u.org](https://calc-u.org). Install it in the usual place for your system. The app carries the ROMs, the
  bundled modules, media and examples.
- **[uv](https://docs.astral.sh/uv/)**, which brings Python and pytest. On macOS: `brew install uv`. On Linux and
  WSL: `curl -LsSf https://astral.sh/uv/install.sh | sh`.
- **The Testkit**, which uv takes from the SDK when you make a test project ([Quick start](#2-quick-start)): from
  GitHub, or from a clone of the SDK.

To check the installation, run the Testkit's own tests and its two example projects from a clone of the SDK:

```sh
git clone https://github.com/tinue/Calc-U-SDK.git
cd Calc-U-SDK/python
./run_tests.sh -q
```

It makes three runs, one after the other: the Testkit's own tests, then each example project. Each run prints a dot for
each test that passes (an `F` for one that fails), then a last line with how many passed and how long it took:

```text
bringing up nodes...
bringing up nodes...

........................................................................ [ 83%]
..............                                                           [100%]
86 passed in 3.05s
bringing up nodes...
…
37 passed in 4.32s
bringing up nodes...
…
9 passed in 1.19s
```

The counts grow as tests are added, and the times depend on the computer. What counts: all three runs end in
`passed`, with no `failed` or `error` on their last line.

### 2 Quick start

1. **Make a test project:**

   ```sh
   mkdir ~/pc-tests && cd ~/pc-tests
   uv init --bare
   uv add --dev pytest pytest-xdist \
       "calcu-testkit @ git+https://github.com/tinue/Calc-U-SDK#subdirectory=python"
   ```

   With a clone of the SDK, give its folder instead: `uv add --dev pytest pytest-xdist ~/Calc-U-SDK/python`.

2. **Write `pytest.ini`:**

   ```ini
   [pytest]
   calcu_product = c1600
   ```

3. **Write `conftest.py`:**

   ```python
   pytest_plugins = ["calcu_testkit"]
   ```

4. **Write `test_hello.py`:**

   ```python
   def test_answer(make_machine):
       machine = make_machine()
       assert machine.type("6*7").lcd[1].strip() == "42"
   ```

5. **Run it:** `uv run pytest`. pytest reports that the test passed:

   ```text
   test_hello.py .                                                          [100%]

   ============================== 1 passed in 0.11s ===============================
   ```

### 3 Tutorial: test a BASIC program

In this tutorial you test a BASIC program that asks for values and prints their average. You load the program into
a PC-1600, check its listing, answer its questions, and run one test with several sets of values. You need the test
project of the [Quick start](#2-quick-start).

#### Step 1: Write the program

Make a folder `programs` in the test project, and save this as `programs/average.bas`:

```basic
10 N=0:S=0
20 INPUT "VALUE=?";V
30 IF V<0 THEN 60
40 N=N+1:S=S+V
50 GOTO 20
60 PRINT "AVERAGE=";S/N
70 END
```

The program asks for values until you type a negative one, then shows the average.

#### Step 2: Check that the program loads

Save this as `test_average.py`:

```python
from pathlib import Path

PROGRAM = Path(__file__).parent / "programs" / "average.bas"


def test_loaded(make_machine):
    machine = make_machine().load_basic("programs/average.bas")
    assert machine.listing() == PROGRAM.read_text().splitlines()
```

`load_basic` puts the program straight into the machine's memory, and `listing()` reads it back as text. Run the
test with `uv run pytest test_average.py`. It fails:

```text
E         At index 2 diff: '30 IF V<0THEN 60' != '30 IF V<0 THEN 60'
```

The machine stores BASIC as tokens, and the PC-1600 lists a keyword after a number without a blank. `listing()`
gives the lines as the machine lists them, so write the expected lines in that form.

#### Step 3: Expect the lines as the machine lists them

Replace the file's contents with:

```python
LISTED = [
    "10 N=0:S=0", '20 INPUT "VALUE=?";V', "30 IF V<0THEN 60", "40 N=N+1:S=S+V",
    "50 GOTO 20", '60 PRINT "AVERAGE=";S/N', "70 END",
]


def test_loaded(make_machine):
    machine = make_machine().load_basic("programs/average.bas")
    assert machine.listing() == LISTED
```

Run `uv run pytest test_average.py` again. It shows `1 passed`.

#### Step 4: Run the program

Add a test that starts the program and reads the screen:

```python
def test_asks(make_machine):
    machine = make_machine().load_basic("programs/average.bas")
    assert machine.type("RUN").lcd[1] == "VALUE=?"
```

`type` types a line and ENTER, then waits until the machine waits for you: here, at the `INPUT`. `lcd` gives the
screen's lines; the PC-1600 shows `RUN` on the first and `VALUE=?` on the second. Run the tests. pytest shows
`2 passed`.

#### Step 5: Answer the questions

Add a test that types values and checks the average. Put `import pytest` at the top of the file:

```python
@pytest.mark.parametrize("values, average", [([3, 4, 8], "5"), ([1, 2], "1.5"), ([7], "7")])
def test_average(make_machine, values, average):
    machine = make_machine().load_basic("programs/average.bas").type("RUN")
    for value in values:
        machine.type(str(value)).expect("VALUE=?")
    assert f"AVERAGE= {average}" in machine.type("-1").lcd
```

`expect` checks, at the next read, that a screen line holds the text; if not, the test fails with the screen in the
message. Each set of values gets a fresh machine. Run `uv run pytest -v test_average.py`:

```text
test_average.py::test_loaded PASSED                                      [ 20%]
test_average.py::test_asks PASSED                                        [ 40%]
test_average.py::test_average[values0-5] PASSED                          [ 60%]
test_average.py::test_average[values1-1.5] PASSED                        [ 80%]
test_average.py::test_average[values2-7] PASSED                          [100%]

============================== 5 passed in 0.45s ===============================
```

#### Step 6: Run the tests in parallel

Run `uv run pytest -n auto`. pytest-xdist starts one worker per processor core, and each test runs its own machine.
pytest shows all six tests of the project as passed.

#### Next steps

- To test machine code, see [Test machine code](#4-test-machine-code).
- To plug in a memory module or a printer, see [Plug in modules and ROMs](#6-plug-in-modules-and-roms) and
  [Check what a program prints](#7-check-what-a-program-prints).
- Every step and read is in [Steps](#19-steps) and [Reads](#20-reads).

## Part II: How-to guides

### 4 Test machine code

Assemble the program with Calc-U-Asm, load its bytes, start it with `CALL`, then read the screen, memory or
registers. This test project checks the PC-1403H program that the Calc-U Debugger's *Create Debug Project…* writes,
saved as `hello.asm`. Its `pytest.ini` has `calcu_product = c1403`.

```python
import subprocess

import pytest


@pytest.fixture(scope="session")
def program(pytestconfig):
    source = pytestconfig.rootpath / "hello.asm"
    subprocess.run(["cuasm", str(source)], check=True)    # writes hello.bin beside it
    return source.with_suffix(".bin")


def test_shows_hello(make_machine, program):
    machine = make_machine().load(program, address=0x8030).type("CALL &8030")
    assert machine.lcd == ["HELLO, WORLD!"]
    assert machine.key("enter").lcd == [">"]


def test_text_in_memory(make_machine, program):
    machine = make_machine().load(program, address=0x8030)
    machine.type("CALL &8030")
    assert machine.peek("SC61860", "memory", 0x8044, 13) == b"HELLO, WORLD!"


def test_reaches_the_key_wait(make_machine, program):
    machine = make_machine().load(program, address=0x8030)
    machine.command("type CALL &8030")          # types the line, without waiting
    machine.run_to("SC61860", 0x8040, timeout=5)           # call WAIT_KEY_DISP
    assert machine.registers("SC61860")["PC"] == 0x8040
```

- `load` writes the bytes into RAM without starting them. On the PC-1403 family, a headerless `.bin` needs
  `address`; a `CSAVE M` tape image and a `.ce140f.bin` bring their own. The PC-1500 and PC-1600 take the address from the file's header.
- The program waits for a key, so `type("CALL &8030")` returns while the text is on the screen.
- `run_to` stops the machine at an address. Type the `CALL` with `command("type …")`, which doesn't wait for the
  machine to settle, or the program would already wait for the key.
- The debug target is `SC61860` on the PC-1403 family, `LH5801` on the PC-1500 and PC-1500A, `SC7852` (the Z80) on
  the PC-1600.

`cuasm` must be on the `PATH` for this test ([Calc-U-Asm](https://github.com/tinue/Calc-U-Asm/blob/main/docs/manual.md)).

### 5 Run one test on several setups

Give a fixture `params`, and every test that uses the fixture runs once per value. Two fixtures with two values
each, and a test with three cases, make twelve runs. The example project
[`docs/testkit/example/test_renum.py`](https://github.com/tinue/Calc-U-SDK/blob/main/docs/testkit/example/test_renum.py)
tests `RENUM`, a ROM extension for the PC-1500, on both models and with both ways of entering the program:

```python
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
```

Run the suite with `-n auto`: the runs are independent, and each has its own machine.

### 6 Plug in modules and ROMs

Pass the hardware to `make_machine`. The machine is built with it, cold.

```python
make_machine(model="PC-1600", slot_1="CE-161", slot_2="superRAM r4")
make_machine(model="PC-1600", slot_2="cards/CE-1601M - Progs.module.yaml")
make_machine(model="PC-1500", bus_rom=[{"file": "roms/renum.bin", "address": 0x8800, "pv": 0}])
```

- A slot takes a bundled module by its name, or a module file by its path ([Paths](#23-paths)). A value without `/`
  and without `.module.yaml` is a name.
- Give a module file of the test project `template: true`. The machine never writes it back, so tests that run side
  by side never see each other's writes. Read what the machine wrote with `card(n)`.
- `bus_rom` plugs ROMs into the 60-pin bus, in the order given.

The example [`docs/testkit/example/test_mode1.py`](https://github.com/tinue/Calc-U-SDK/blob/main/docs/testkit/example/test_mode1.py)
checks which modules let the PC-1600 switch to PC-1500 mode:

```python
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

`run()` sends the collected steps and checks the `expect`; it is a read without a result.

### 7 Check what a program prints

Give the machine a printer, run the program to its end, and compare `paper()` with what you expect. The example
[`docs/testkit/example-pc1403/test_calendar.py`](https://github.com/tinue/Calc-U-SDK/blob/main/docs/testkit/example-pc1403/test_calendar.py)
prints the calendar program the app ships, on a CE-126P:

```python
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

`wait_finished()` waits until the program has ended. `paper()` reads the CE-126P of the PC-1403 family. The
PC-1500 and PC-1600 take the printers `CE-150`, `CE-1600P` and `CE-1600P:old`, but their machines have no `paper()`.

### 8 Use disks, cassettes and host drives

A *host drive* is a folder on your computer that the machine sees as a disk drive. Use a per-test folder. This
test, from the `c1403` example project, saves a program on one PC-1403H and loads it on a PC-1403:

```python
def test_saved_on_the_host_drive(make_machine, tmp_path):
    machine = make_machine(host_drive=tmp_path / "disk").load_basic("$programs/average.bas")
    machine.type('SAVE "X:AVERAGE.BAS"').not_expect("ERROR").run()
    assert (tmp_path / "disk" / "AVERAGE.BAS").is_file()
    other = make_machine(model="PC-1403", host_drive=tmp_path / "disk")
    other.type('LOAD "X:AVERAGE.BAS"').not_expect("ERROR")
    assert other.listing() == machine.listing()
```

- **PC-1403H, PC-1403, PC-1360 and PC-1460:** `host_drive` is the CE-140F's `X:`. With `disk_drive="CE-140F"` too, the host drive is
  `Y:`, and `X:` takes disks: `floppy(name="Formatted")`, `floppy("disks/progs.floppy.yaml")`, `floppy_y()` for `Y:`.
- **PC-1600:** `host_drive` is the drive `S3:`. A floppy disk needs the CE-1600P: `floppy(path, side=0)`.
- **Cassettes:** `cassette(name="Blank")` on the PC-1403 family's CE-126P, `cassette(path)` on the printer's recorder
  of the PC-1500 and PC-1600. `CSAVE` onto it, then hand the cassette on.

To pass a disk or cassette to the next machine, save it with `floppy_file()` or `cassette_file()` and insert the
file they return.

### 9 Talk to a program over the serial port

A test plays the other side of the cable with harness commands: it feeds bytes in, captures what the machine sends,
and reads a report. The port is `rs232c` for the PC-1600's own port, `ce158` for the PC-1500's CE-158 interface.

```python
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
```

- A program that waits for the port counts as waiting for the user: `type("RUN")` returns at the `INPUT`. While bytes
  come in, the machine is busy, and `wait()` lasts until it waits again or has ended.
- A capture file is complete when the harness ends: call `close()` before you read it.
- Bytes fed before a `LOAD` has started are lost: feed the file once the `LOAD` waits.
- The PC-1500 gets the CE-158 with `command("attach interface CE-158")`.

The example [`docs/testkit/example/test_serial.py`](https://github.com/tinue/Calc-U-SDK/blob/main/docs/testkit/example/test_serial.py)
also saves and loads a program over the port, and copies a program between two PC-1500A machines through the
CE-158. The commands are in [Serial port commands](#24-serial-port-commands).

### 10 Name the folders your tests use

A test names files by path. A path that starts with `$name/` is in a named folder; any other relative path is in the
test project root, the folder of `pytest.ini`. To name a folder of your own, list it in `pytest.ini`:

```ini
[pytest]
calcu_paths =
    programs = programs
    cards = test-cards
    stick = /Volumes/STICK
```

Then `$cards/superram-full.module.yaml` is in `test-cards/`. On another computer, an environment variable overrides
the name:

```sh
CALCU_PATH_STICK=/media/me/STICK uv run pytest
```

[Paths](#23-paths) lists the names the Testkit defines.

### 11 Add steps of your own

Subclass the machine and give it to `make_machine` through the fixture `machine_class`, in `conftest.py`:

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

A step returns `self`, so steps chain: `make_machine().new0().type("RUN")`.

### 12 Make a machine outside make_machine

`make_machine` is a function-scoped fixture: each test gets new machines. For a machine that several tests share, as
in a session-scoped fixture, make it yourself and pass the project root and the path names:

```python
import pytest
from calcu_testkit import path_names
from calcu_testkit.pc1600 import Machine


@pytest.fixture(scope="session")
def shared(tmp_path_factory, pytestconfig):
    machine = Machine(tmp_path_factory.mktemp("shared"), model="PC-1600",
                      project=pytestconfig.rootpath, paths=path_names(pytestconfig))
    yield machine
    machine.close()
```

The same way, a test can use a machine of the other family: `calcu_testkit.pc1403.Machine(tmp_path / "pc1403",
model="PC-1401")` in a `c1600` project.

### 13 Write a report of each run

Name a folder in `pytest.ini`:

```ini
[pytest]
calcu_report = reports
calcu_report_title = superRAM r4 regression
```

Each run writes a Markdown report into `reports/`: `latest.md` and one file per run. The terminal shows the verdict
and the report's path. To add facts of your own, such as the checksum of the program under test, define the hook
`pytest_calcu_report_facts` in `conftest.py`:

```python
from calcu_testkit.report import sha256


def pytest_calcu_report_facts(config):
    program = config.rootpath / "build" / "PROG.BIN"
    return {"PROG.BIN": f"{program} {sha256(program)}"}
```

[The run's report](#25-the-runs-report) says what the report holds.

### 14 Run on a Calc-U build instead of the app

Set `CALCU` to a `calcu` program built from the Calc-U sources. It runs every product:

```sh
CALCU=~/Development/calc-u/Calc-U/build/library/harness/cli/calcu uv run pytest
```

To run an app that isn't in the usual place, set `CALCU_APP_1600` to the app: its program, its
macOS bundle, or its install folder. The order in which the Testkit looks is in
[Environment variables](#17-environment-variables).

### 15 Find out why a test failed

1. Read the message. A failed `expect` names the text and shows the screen, its lines separated by `|`:

   ```text
   MachineError: expect 43: Expected 43; the display shows 6*7 |                         42 |  | .
   ```

2. Look into the machine's work folder. It holds the preset the Testkit wrote and what the harness saved and wrote.
   pytest keeps the folders of its last three runs; `--basetemp` puts them in a fixed place:

   ```sh
   uv run pytest --basetemp=/tmp/calcu-run -k average
   ```

3. Print what the machine shows at a point of the test: `print(machine.lcd)`, then run with `uv run pytest -s`.
4. To step through the program, debug it with the
   [Calc-U Debugger](https://github.com/tinue/Calc-U-SDK/blob/main/docs/debugger/manual.md).

## Part III: Reference

### 16 pytest.ini

| Key | Value | Default |
|---|---|---|
| `calcu_product` | the machine `make_machine` makes: `c1600` (PC-1500, PC-1500A, PC-1600) or `c1403` (PC-1403H, PC-1403, PC-1401, PC-1402, PC-1360, PC-1421, PC-1261, PC-1460, PC-1350) | `c1600` |
| `calcu_paths` | names for folders, `name = path`, one per line; relative to the root, or absolute | none |
| `calcu_report` | a folder for a report of each run, relative to the root | none: no report |
| `calcu_report_title` | the report's title | the root's folder name |

The test project root is pytest's root folder, the folder of `pytest.ini`. A `calcu_product` of another value, or a
`calcu_paths` line that isn't `name = path`, stops pytest with a usage error.

### 17 Environment variables

The Testkit looks for the harness in this order:

| | Where | Runs |
|---|---|---|
| 1 | `CALCU`: a `calcu` program, for every product | `calcu --product c1600 --json serve` |
| 2 | `CALCU_APP_1600`: the app as its program, its macOS bundle (`…/Calc-U-1600.app`) or its install folder | `<app> --serve` |
| 3 | the installed app (below) | `<app> --serve` |

The installed app is looked for in:

- **macOS:** `/Applications/<App>.app`, `~/Applications/<App>.app`.
- **Windows:** `%ProgramFiles%\<App>\<App>.exe`, `%LOCALAPPDATA%\Programs\<App>\<App>.exe`.
- **Linux:** `<App>` or `<App>*.AppImage` on `PATH`, or an AppImage in `~/Applications`.

`<App>` is `Calc-U-1600`. An app that is too old (before 1.0.0; for `c1403`, before 1.1.0) is passed over where its version can be read, as from a macOS bundle.

| Variable | Does |
|---|---|
| `CALCU_PATH_<NAME>` | the folder of the path name `$<name>`, over the Testkit's and `pytest.ini`'s, e.g. `CALCU_PATH_ROMS` |

### 18 Fixtures

| Fixture | Gives |
|---|---|
| `make_machine` | `make_machine(**options)` makes a machine of `machine_class` in a work folder of its own under `tmp_path`, with the project root and the path names; closes every machine it made at the end of the test |
| `machine_class` | the class `make_machine` makes: `calcu_testkit.pc1600.Machine` or `calcu_testkit.pc1403.Machine`, by `calcu_product`; override it in `conftest.py` |

`calcu_testkit.path_names(config)` returns the names of `calcu_paths` as a dict, for a machine made outside
`make_machine`.

The options of `make_machine` are the arguments of the machine class: [PC-1500, PC-1500A and
PC-1600](#21-pc-1500-pc-1500a-and-pc-1600), [PC-1403H, PC-1403, PC-1401, PC-1402,
PC-1360, PC-1421, PC-1261, PC-1460 and PC-1350](#22-pc-1403h-pc-1403-pc-1401-pc-1402-pc-1360-pc-1421-pc-1261-pc-1460-and-pc-1350).

### 19 Steps

A step is collected, not run. The collected steps run at the next read, in order, on one live machine. Each step
returns the machine, so steps chain.

| Step | Does |
|---|---|
| `key(names, hold=None)` | presses keys by name, several separated by blanks: `key("shift mode")`. Each key waits until the machine takes keys and is held until it has taken it; then the machine runs until it has settled. The break key goes in while a program runs too. `hold`: each key held exactly this many seconds of machine time |
| `type(text)` | types one line and ENTER, then waits until the machine has settled |
| `wait(seconds=None)` | waits in machine time; without seconds, until the machine has settled |
| `wait_finished()` | waits until the program has ended, back at the BASIC prompt, and the machine has settled |
| `expect(text)` | the next read fails unless a screen line holds the text, or matches `/regex/` |
| `not_expect(text)` | the next read fails if a screen line holds the text |
| `command(line)` | any harness command, without a wait after it |
| `load(path, …)` | machine code straight into memory ([21](#21-pc-1500-pc-1500a-and-pc-1600), [22](#22-pc-1403h-pc-1403-pc-1401-pc-1402-pc-1360-pc-1421-pc-1261-pc-1460-and-pc-1350)) |
| `load_basic(path)` | a BASIC program straight into the program area |

*Settled* means that the machine waits for the user (the prompt, `INPUT`, a `PRINT` stop, a program reading
`INKEY$`) and nothing is busy, for 20 frames. A character that blinks, such as the `:` after the line number of a
listed line on the PC-1600, is in one phase or the other at the check: match both, `expect('/10[ :]PRINT/')`.

### 20 Reads

A read runs the collected steps first, then returns its result.

| Read | Returns |
|---|---|
| `run()` | the replies of all steps sent so far; a read without a result |
| `send(line)` | the result of a harness command, e.g. `send("c1600 serial rs232c report")["sent"]` |
| `wait_for(text, timeout=60, step=0.25)` | the machine, once a screen line holds the text or matches `/regex/`, checked every `step` seconds of machine time; for a screen that passes without the machine settling, such as a title during a `WAIT` |
| `lcd` | the screen's text lines; `[]` while the display is off |
| `indicators` | the names of the screen's indicators that are on: `RUN`, `PRO`, `SHIFT`, … |
| `display()` | the screen's dots or segments, e.g. 156 × 32 dots on the PC-1600 |
| `about()` | which release runs: `product`, `version`, `harnessVersion`, `presetFormat`, `model`, `variant`, and the ROM files, each `{file, md5, user, place}` |
| `peek(target, space, address, count=1, bank=, vbank=)` | memory bytes, read without side effects |
| `poke(target, space, address, values, bank=, vbank=)` | writes memory bytes |
| `expect_memory(target, space, address, values, …)` | raises `MachineError` unless the bytes match |
| `registers(target)` | the registers by name, as numbers; names as the CPU manuals write them (`PC`, `AF'`), looked up in any case |
| `set_register(target, name, value)` | writes a register |
| `run_to(target, address, timeout, bank=)` | runs until the CPU reaches the address, with `bank=` only in that bank, and stays paused there; the seconds of machine time it took |
| `step(count=1, level="cpu")` | steps the paused machine; the run state (`paused`, `reason`, …) |
| `resume()` | lets the paused machine run on; the run state |
| `save_state(path)`, `restore_state(path)` | the whole machine (Calc-U-1600 only) |
| `close()` | ends the harness; files it writes at the end, such as a serial capture, are complete afterwards |

`run_to` on a paused machine runs on first, so a `run_to` to where the machine stands comes back there the next
time round. Steps after a read continue from where the machine is.

A machine also has `workdir`, its work folder, and `path(p)`, which resolves a path as the steps do
([Paths](#23-paths)).

### 21 PC-1500, PC-1500A and PC-1600

```python
calcu_testkit.pc1600.Machine(workdir, slot_1=None, slot_2=None, host_drive=None, model="PC-1600",
                             printer=None, bus_rom=None, project=None, paths=None)
```

| Option | Values | Default |
|---|---|---|
| `model` | `PC-1500`, `PC-1500A`, `PC-1600` | `PC-1600` |
| `slot_1`, `slot_2` | a bundled module's name or a module file; `slot_2` on the PC-1600 only | empty |
| `printer` | `CE-150`, `CE-1600P`, `CE-1600P:old` | none |
| `host_drive` | a folder, the PC-1600's drive `S3:` | none |
| `bus_rom` | a list of `{"file", "address", "pv"}`: ROMs on the 60-pin bus, in plug order | none |

A fresh machine is a PC-1600 in RUN mode, or a PC-1500 or PC-1500A in PRO mode, with `>` on the screen. The
real-time clock is set once when the machine is built, to 2000-01-01 00:00:00, and then runs in machine time.

| Step or read | Does |
|---|---|
| `load(path)` | machine code straight into memory; its header gives the address |
| `load_basic(path)` | a BASIC listing or tokenized BASIC, straight into memory |
| `floppy(path, side=0)` | inserts a floppy disk file into the CE-1600F; needs the CE-1600P |
| `cassette(path)` | inserts a cassette file into the printer's recorder |
| `eject(place)` | `floppy` or `cassette` |
| `listing()` | the BASIC program as text lines, as the machine lists them (MODE 0 on the PC-1600) |
| `card(slot)` | a module's bytes, in bank order; also saved as `$work/slot-<n>.module.yaml` |

Debug targets: `LH5801` (PC-1500, PC-1500A), `SC7852` (the PC-1600's Z80). On the PC-1600, `peek(…, bank="3b")`
reads the hidden ROM half P1-B3B and `bank="3a"` P1-B3 at 4000-7FFF, whatever port 3DH selects; a plain `bank=3`
there is refused. The banks are in Calc-U's
[PC-1500/1600 harness commands](https://github.com/tinue/Calc-U/blob/main/products/calc-u-1600/docs/developer/Harness.md).

To save a module as a raw image, the form a preset's `slot-N-rom:` loads: `(tmp_path / "slot-2.bin").write_bytes(machine.card(2))`.

Key names: a letter, digit or `+ - * / = ( ) .`; `enter`, `space`, `cl`, `mode`, `shift`, `def`, `sml`, `rcl`,
`rsv`, `off`, `up`, `down`, `left`, `right`, `f1` to `f6`, `on` (or `break`); on the PC-1600 also `ctrl`, `kbii`,
`bs`.

### 22 PC-1403H, PC-1403, PC-1401, PC-1402, PC-1360, PC-1421, PC-1261, PC-1460 and PC-1350

```python
calcu_testkit.pc1403.Machine(workdir, model="PC-1403H", printer=None, disk_drive=None,
                             host_drive=None, slot_1=None, slot_2=None, project=None, paths=None)
```

| Option | Values | Default |
|---|---|---|
| `model` | `PC-1403H`, `PC-1403`, `PC-1401`, `PC-1402`, `PC-1360`; `PC-1421`, `PC-1261`, `PC-1460`, `PC-1350` (the harness only: no app shows them) | `PC-1403H` |
| `printer` | `CE-126P`, with its cassette recorder | none |
| `disk_drive` | `CE-140F`, drives `X:` and `Y:`; PC-1403H, PC-1403, PC-1360 and PC-1460 only | none |
| `host_drive` | a folder as a CE-140F disk: `X:`, or `Y:` beside `disk_drive`; PC-1403H, PC-1403, PC-1360 and PC-1460 only | none |
| `slot_1`, `slot_2` | a RAM card of the PC-1360, `slot_1` also the PC-1460's and the PC-1350's: a fresh one by name, `RAM card 8 KB` (2, 4, 8, 16 or 32 KB; PC-1350: 8 or 16 KB), or a card file `.ramcard.yaml` | `slot_1`: a fresh 32 KB card, as the PC-1360 and PC-1460 show only an asterisk without one; PC-1350: none |

An option the model doesn't take raises `MachineError` when the machine is made. A fresh machine is built cold, with
the question whether to clear the memory (PC-1403H, PC-1403, PC-1460) or the RAM card (PC-1360) answered with `Y`, then
switched to RUN mode, `>` on the screen. BASIC lines go in in PRO mode: `key("basic")`, on the PC-1360 and PC-1350 `key("mode")`,
switches between RUN and PRO; on the PC-1261 it is `key("mode")` too, or `key("pro")` and
`key("run")` for one of them. To calculate, type the expression:
`type("6*7").lcd[0].strip()` is `"42."`.

| Step or read | Does |
|---|---|
| `load(path, address=None)` | machine code straight into RAM: a `CSAVE M` tape image or a `.ce140f.bin` at its own address, a headerless `.bin` at `address`; not started |
| `load_basic(path)` | a `.bas` listing (tokenized for the model), a `CSAVE` tape image `.tap`, or program lines `.img` |
| `floppy(path=None, side=0, name=None)` | inserts a disk into `X:`: a file, or a bundled one by name, `Formatted` or `Blank` |
| `floppy_y(path=None, side=0, name=None)` | the same for `Y:`; none while a host drive is `Y:` |
| `cassette(path=None, name=None)` | inserts a cassette into the CE-126P: a file, or `name="Blank"` |
| `eject(place)` | `floppy`, `floppy-y` or `cassette` |
| `power(on)` | the POWER switch: off, the display goes blank; on, the machine starts again with its memory kept, in CAL mode (PC-1360, PC-1350, PC-1261: in RUN mode) |
| `cut_paper()` | cuts the CE-126P's paper: `paper()` starts empty again |
| `listing()` | the BASIC program as text lines |
| `save_basic(path)` | writes the program: a `CSAVE` tape image when the name ends in `.tap`, else a listing; returns the path |
| `paper()` | the text lines on the CE-126P's paper |
| `tape()` | the cassette recorder: `{cassette: playing\|recording\|empty, position, length, motor}` |
| `floppy_file(place="floppy")` | the disk in `X:` (or `floppy-y`) as it is now, saved into `$work`; returns its path |
| `cassette_file()` | the cassette as it is now, saved into `$work`; returns its path |
| `card_file(slot=1)` | the RAM card of the PC-1360, PC-1460 or PC-1350 as it is now, saved into `$work`; returns its path, for another machine's `slot_1` or `slot_2` |

The debug target is `SC61860`, also as `calcu_testkit.pc1403.CPU`. Its registers are `A`, `B`, `I`, `J`, `K`, `L`,
`M`, `N`, `X`, `Y`, `P`, `Q`, `R`, `DP`, `PC`, `C`, `Z`. These machines have no machine state to save:
`save_state` is refused. `calcu_testkit.pc1403.MODELS` lists the models.

Key names: letters and digits; `enter`, `spc`, `shift`, `def`, `sml`, `basic`, `cal`, `cce`, `brk` (ON/BRK), `up`,
`down`, `left`, `right`, `plus`, `minus`, `mul`, `div`, `eq`, `dot`, `comma`, `sign`, `lpar`, `rpar`, `xm`, `rm`,
`mplus`, `fse`, `stat`, `recip`, `hyp`, `sin`, `cos`, `tan`, `hex`, `deg`, `ln`, `log`, `exp`, `pow`, `sqrt`, `sq`.
The PC-1421 has its financial keys in place of the function keys: `pct`, `pmt`, `fv`, `pv`, `fin-i`, `fin-n`,
`cfi`, `acc`, `p1p2`, `amrt`, `comp`, `mar`, `sel`, `cst`. The PC-1360 and the PC-1350 have letters, digits, `enter`, `spc`, `shift`,
`def`, `sml`, `mode`, `cls`, `brk`, `ins`, `del`, the cursor keys, `plus`, `minus`, `mul`, `div`, `eq`, `dot`, `comma`,
`colon`, `semicolon`, `lpar` and `rpar`. The PC-1460 has the PC-1403's keys. The PC-1261 has letters, digits, `enter`,
`spc`, `shift`, `def`, `cce`, `brk`, the cursor keys, `plus`, `minus`, `mul`, `div`, `eq`, `dot`, and for its slide
switch `mode` (RUN and PRO in turn; `key("shift mode")`: RSV) or a position, `run`, `pro` and `rsv`; `type()` presses SHIFT for its other signs.

**BASIC on the PC-1261 and the PC-1460.** Calc-U cannot tokenize it yet, so `listing()`, `save_basic()`, and
`load_basic()` of a listing or a tape image raise `MachineError`. The machine's own ROM does the work: type the program,
then read what it stored.

```python
machine = Machine(tmp_path, model="PC-1261")
machine.key("pro").type('10 PRINT "HELLO"').key("run")
pointers = machine.peek("SC61860", "memory", 0x66E1, 4)      # PC-1460: 0xFF01
start, end = int.from_bytes(pointers[:2], "little"), int.from_bytes(pointers[2:], "little")
stored = machine.peek("SC61860", "memory", start, end - start + 1)
```

`stored` begins and ends with a marker `FF`; each line between them is its number (high byte first), the length of the
rest, the tokenized text and `0D`. Written to a file `.img` without the two markers, `load_basic()` takes the lines again. A program also comes
from a cassette (`CLOAD`) and, on the PC-1460, from a disk (`LOAD`), and goes out with `CSAVE`, `LLIST` and `SAVE`.

### 23 Paths

| Path | Found in | Example |
|---|---|---|
| absolute | as it is | `/Volumes/STICK/cards/test.module.yaml` |
| `$name/…` | the folder the name stands for | `$floppies/formatted.floppy.yaml` |
| anything else | the test project root | `programs/jumps.bas` |

| Name | Stands for |
|---|---|
| `$project` | the test project root |
| `$work` | this machine's work folder, also `machine.workdir` |
| `$c1600`, `$c1403` | the app's data folder: macOS `<App>.app/Contents/Resources`; Windows `resources\` in the install folder; Linux `share/calc-u-1600` beside `bin/`, in an AppImage `usr/share/calc-u-1600` inside it. With `CALCU`, the product's folder in the Calc-U source tree |
| `$roms` | the ROM images: `$c1600` in the app, `$c1600/roms` in the source tree |
| `$examples` | the examples the app shows in **File ▸ Examples**: `$c1600/examples` |
| `$floppies`, `$cassettes` | the bundled media: `formatted.floppy.yaml`, `blank.floppy.yaml`, `blank.cassette.yaml` |
| `$saved` | the app's save folder, by default `~/Calc-U-1600`, from its settings file; the app must have been started once |
| your own | a folder named in `calcu_paths` |

`$roms`, `$examples`, `$floppies` and `$cassettes` name the same files with an app and with `CALCU`, so a test that
uses them runs on both. An AppImage keeps its files inside it: the Testkit mounts it (`--appimage-mount`) while the
tests run. An unknown name raises `MachineError`.

A module file is used as the app uses it. One with `template: true` is never written; one without, as `card()` saves
it, gets the machine's writes back. One without `battery: true` is a ROM module and is never written.

### 24 Serial port commands

Each is a harness command, sent with `command()` or, for its result, `send()`. The port is `rs232c` (the PC-1600's
`COM1:`) or `ce158` (the CE-158 interface).

| Command | Does |
|---|---|
| `c1600 serial <port> feed <file> [hold=<n>]` | sends the file's bytes to the machine, one per character time at the port's speed, after `n` character times of nothing |
| `c1600 serial <port> capture <file>` | writes what the machine sends into the file; complete when the harness ends |
| `c1600 serial <port> report` | `baud` (0 when not set), `used`, `fed` and `taken` (bytes), `sent` (everything sent, as text), for the CE-158 also `printer` |

In `sent`, printable ASCII and LF are as they are, CR is left out, and any other byte is `<XX>`. The other side holds
CTS, DSR and CD on. The BASIC side:

| | PC-1600, `COM1:` | CE-158 |
|---|---|---|
| speed, bits, parity, stop bits | `SETCOM "COM1:",9600,8,N,1,N,N` | `SETCOM 1200,8,N,1` (50 to 2400 baud) |
| handshake lines | automatic | `OUTSTAT 0`: RTS and DTR on |
| `INPUT` from, `LPRINT` to the port | `SETDEV "COM1:",KI,PO`; CR LF with `PCONSOLE "COM1:",0,2` | `SETDEV KI,PO` (`DO` for `PRINT`) |
| a program out, a program in | `SAVE"COM1:",A`, `LOAD"COM1:"` | `SETDEV CO` and `CSAVE`; `SETDEV CI` and `CLOAD` |

The harness's other commands are specified in Calc-U:
[the harness](https://github.com/tinue/Calc-U/blob/main/docs/formats/harness.md), its
[PC-1500/1600](https://github.com/tinue/Calc-U/blob/main/products/calc-u-1600/docs/developer/Harness.md) and
[PC-1403](https://github.com/tinue/Calc-U/blob/main/products/calc-u-1600/sc61860/docs/developer/Harness.md) commands.

### 25 The run's report

With `calcu_report` set, each run writes a Markdown report: `latest.md`, and one file per run named by its time. The
last 20 runs are kept.

- **The verdict:** `**PASSED**, complete`, `**FAILED**`, or `PARTIAL: …` with why the run didn't cover the suite:
  `-m`, `-k`, `--lf`, `--deselect`, `--maxfail`, single files or tests, an abort. A run without tests is FAILED,
  and so is every run that pytest ends with an exit code other than 0.
- **What was tested on what:** the time and length of the run, the test project's commit (with
  `+ uncommitted changes`), per product the version and the harness, and each ROM file the machines ran with its
  MD5.
- **The results:** a table per test file (passed, failed, error, skipped; an error is a failed setup or teardown,
  or a file that couldn't be loaded), a total, and per failure its test and the first line of its message.
- **Facts of your own:** the hook `pytest_calcu_report_facts(config)` returns a dict of name and text.

### 26 Other classes and functions

| Name | What it is |
|---|---|
| `calcu_testkit.MachineError` | raised when the harness refuses a step, a check fails, or there is no harness; its text says why |
| `calcu_testkit.Session` | the part of every machine common to both families: steps, reads, paths, starting and ending the harness |
| `calcu_testkit.find_harness(product)` | the harness of `c1600` or `c1403`, found as in [Environment variables](#17-environment-variables) |
| `calcu_testkit.Harness` | a harness: `product`, `program`, `app` (an app's `--serve`, else a `calcu` program) |
| `calcu_testkit.HarnessNotFound` | raised by `find_harness`; its text says where it looked |
| `calcu_testkit.report.sha256(path)` | the SHA-256 of a file, as hex, for the report's facts |
| `calcu_testkit.pc1600.cardimage.read_card(path)` | the bytes of a saved module file, in bank order |
| `calcu_testkit.pc1600.cardimage.RamDisk(image, base_page=0)` | the PC-1600 RAM disk in a module's bytes: `files()`, `read(entry)`, `directory()`, `fat()` |

### 27 Limits

| Limit | Value |
|---|---|
| A harness command's time | 300 s of real time |
| The harness's first answer | 30 s of real time; after that, the run's other machines on that harness fail at once |
| `wait_for` | 60 s of machine time by default, checked every 0.25 s |
| Reports kept | 20 |
| Python | 3.10 or later; pytest 8 or later |

## Part IV: Explanation

### 28 How a test runs

A test talks to the emulator through a pipe, one command per line. The diagram shows the parts a step passes
through, from your test to the emulated machine.

```mermaid
%% pdf: width=45%
flowchart TD
    T["your test"] -- "make_machine" --> M["Machine<br/>pc1600 or pc1403"]
    M -- "one command per line" --> C["harness<br/>Calc-U-1600 --serve or calcu serve"]
    C --> E["emulated machine"]
```

1. `make_machine` makes a work folder and a `Machine`. Nothing runs yet.
2. Steps collect in the machine. Each `key` and `type` adds a `wait` after it.
3. The first read starts the harness, `<App> --serve`, with the work folder's `save/` and `out/` as its folders,
   and asks it `about`. The machine writes a short preset with the model and the hardware, and the harness builds the
   machine from it, cold.
4. The collected steps go out, one command line each (`key mode`, `type NEW0`, `wait`, `expect ERROR 110`). The
   harness answers each with one line of JSON. A refusal becomes a `MachineError`.
5. The read sends its own command and returns the result. Later steps continue from there; nothing is replayed.

The harness runs the emulation as fast as it can, in machine time. `wait(2)` is two seconds for the machine, and
much less for you. That is why a suite of a hundred tests finishes in a few seconds.

### 29 Why steps wait until the machine settles

A real user presses a key, looks at the screen, and presses the next key when the calculator is ready. A test that
sent keys at a fixed rate would be either slow or flaky: too slow for a fast screen, too fast for a long
calculation.

So each `key` and `type` waits until the machine waits for the user and nothing is busy, for 20 frames in a row. The
test doesn't need to know how long the ROM takes. The cost is the rare screen the machine passes without settling,
such as a title shown during `WAIT n`. For that, `wait_for` polls the screen instead, and `command("type …")` types
without waiting.

The other choice is collecting steps until a read. A chain of steps runs in one go on one machine, the test reads
like a sequence of user actions, and the assertions sit at the reads.

### 30 Why the Testkit brings no modules or media

The app already ships the ROMs, the bundled modules, the examples and blank media, and a test can name them
(`CE-1600M`, `$floppies/formatted.floppy.yaml`). A second copy in the Testkit would drift from the app's.

Everything else is the test project's: a module still being built, a disk with your programs, a ROM image. It lives
next to the tests that use it, under version control, and a test names it by path. To make one, copy the nearest
shipped file and change it, or save one in the app (**Name & Save**) and copy it from `$saved`.

## Appendices

### A Troubleshooting

| Problem | What to do |
|---|---|
| `no harness for Calc-U-1600: set CALCU to a calcu program or CALCU_APP_1600 to the app, or install Calc-U-1600` | No app found: install it, or set `CALCU_APP_1600` ([Environment variables](#17-environment-variables)) |
| `… did not answer within 30 s: an app without --serve? …` | The app is older than its `--serve`: install Calc-U-1600 1.0.0 or later, for `c1403` 1.1.0 or later |
| `… has no about …: too old for the test kit` | The `calcu` build is too old: build a current Calc-U |
| `… the test kit needs 1.0: update Calc-U` | The app or the `calcu` build is too old for the Testkit: install the current app, or build a current Calc-U |
| `… the test kit needs 1.0: update the Calc-U SDK's test kit` | The Testkit is too old for the app: run `uv sync --upgrade-package calcu-testkit` in your test project |
| `expect <text>: Expected <text>; the display shows …` | The screen didn't show the text: read the screen in the message; a blinking character needs `/regex/` ([Steps](#19-steps)) |
| `$<name>/…: no path name $<name>; the names: …` | Unknown path name: add it to `calcu_paths`, or set `CALCU_PATH_<NAME>` |
| `$roms: the bundled files of … are not known; set CALCU_PATH_ROMS` | The app's data folder can't be found. An AppImage that can't be mounted names the reason in brackets: FUSE, which starting the AppImage needs too. Or set the variable to a copy of the folder |
| `$saved: the Calc-U-1600 app has no settings file at …; start the app once` | The app has never run: start it once |
| `the PC-1401 takes no disk drive; only the PC-1403H, PC-1403 and PC-1360 do` | Option the model doesn't take: remove it, or choose another model |
| `SC61860 did not reach 0x8042 within 5 s` | The CPU never got there: check that the address is the start of an instruction, in the listing |
| `listing()` differs from the file in blanks | The machine lists tokens its own way: write the expected lines as `listing()` gives them ([Tutorial, step 2](#step-2-check-that-the-program-loads)) |
| A capture file is empty or short | The harness hasn't ended: call `close()` before reading it |
| `calcu_product: … is none of c1600, c1403` | Wrong value in `pytest.ini`: use `c1600` or `c1403` |
| `AttributeError: 'list' object has no attribute …` after `run()` | `run()` returns the replies, not the machine: call it on its own line |

### B Words used in this manual

| Word | Meaning |
|---|---|
| harness | the program that runs a machine for the Testkit: an app's `--serve` or a `calcu` build |
| host drive | a folder on your computer that the machine sees as a disk drive |
| machine time | the emulated machine's clock, which runs faster than real time in the harness |
| read | a call that runs the collected steps and returns a result: `lcd`, `listing()`, `run()`, … |
| settled | the machine waits for the user and nothing is busy, for 20 frames in a row |
| step | a call that is collected and runs at the next read: `key`, `type`, `wait`, `expect`, … |
| test project | a folder with `pytest.ini`, `conftest.py` and your tests; its root is the folder of `pytest.ini` |
| work folder | the folder of one machine under pytest's temporary folders: the preset, saved media, outputs |
