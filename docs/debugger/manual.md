# Calc-U Debugger Manual

<!-- version -->

Calc-U Debugger is a VS Code extension that debugs machine code for Sharp pocket computers in the Calc-U emulators.
You write the program in VS Code, press **F5**, and the program runs on an emulated calculator: breakpoints, single
steps, registers and memory, edits that go into the running machine, and a step into the ROM that opens the ROM's
commented source.

| Machine | CPU | Emulator |
|---|---|---|
| PC-1403H, PC-1403, PC-1401, PC-1402 | SC61860 | Calc-U-1403 |
| PC-1500, PC-1500A | LH5801 | Calc-U-1600 |
| PC-1600 | Z80 (SC7852) and LH5803 | Calc-U-1600 |

The extension is part of [Calc-U-SDK](https://github.com/tinue/Calc-U-SDK) and brings the SDK's shared parts with it:
the assembler Calc-U-Asm, the include files that name the ROM's routines, the commented ROM sources and the project
templates. Other manuals cover the tools around it:

- [Calc-U-Asm](https://github.com/tinue/Calc-U-Asm/blob/main/docs/manual.md) is the assembler: its syntax,
  directives and command line.
- [Calc-U Testkit](https://github.com/tinue/Calc-U-SDK/blob/main/docs/testkit/manual.md) tests programs from
  pytest, without VS Code.
- [Calc-U Agent Instructions](https://github.com/tinue/Calc-U-SDK/blob/main/docs/agents/manual.md) give an AI
  coding agent the SDK's rules.
- [Sharp-Data-Exchange](https://github.com/tinue/Sharp-Data-Exchange/blob/main/docs/manual.md) sends a program to a
  real calculator.

## Contents

- Part I: Getting started.
  [1 Install](#1-install) ·
  [2 Quick start](#2-quick-start) ·
  [3 Tutorial: HELLO, WORLD! on the PC-1403H](#3-tutorial-hello-world-on-the-pc-1403h)
- Part II: How-to guides.
  [4 Switch on the emulator's debug server](#4-switch-on-the-emulators-debug-server) ·
  [5 Start a new project](#5-start-a-new-project) ·
  [6 Choose the machine a program runs on](#6-choose-the-machine-a-program-runs-on) ·
  [7 Call ROM routines by name](#7-call-rom-routines-by-name) ·
  [8 Keep a program in several files](#8-keep-a-program-in-several-files) ·
  [9 Debug a ROM extension](#9-debug-a-rom-extension) ·
  [10 Debug a program you didn't write](#10-debug-a-program-you-didnt-write) ·
  [11 Debug a program that BASIC starts with arguments](#11-debug-a-program-that-basic-starts-with-arguments) ·
  [12 Prepare the machine that F5 starts](#12-prepare-the-machine-that-f5-starts) ·
  [13 Put the program on a real calculator](#13-put-the-program-on-a-real-calculator) ·
  [14 Assemble from a terminal](#14-assemble-from-a-terminal) ·
  [15 Add ROM sources of your own](#15-add-rom-sources-of-your-own) ·
  [16 Check the SDK](#16-check-the-sdk) ·
  [17 Update or uninstall](#17-update-or-uninstall)
- Part III: Reference.
  [18 What the SDK contains](#18-what-the-sdk-contains) ·
  [19 Machines](#19-machines) ·
  [20 Keys and the Debug toolbar](#20-keys-and-the-debug-toolbar) ·
  [21 Commands](#21-commands) ·
  [22 Breakpoints](#22-breakpoints) ·
  [23 Registers and memory](#23-registers-and-memory) ·
  [24 Expressions and the Debug Console](#24-expressions-and-the-debug-console) ·
  [25 Edit and continue](#25-edit-and-continue) ·
  [26 The editor](#26-the-editor) ·
  [27 Settings](#27-settings) ·
  [28 Launch configurations](#28-launch-configurations) ·
  [29 Project presets](#29-project-presets) ·
  [30 Include files](#30-include-files) ·
  [31 ROM sources](#31-rom-sources) ·
  [32 Templates](#32-templates) ·
  [33 install.sh](#33-installsh) ·
  [34 tools/check](#34-toolscheck) ·
  [35 Messages](#35-messages)
- Part IV: Explanation.
  [36 What happens when you press F5](#36-what-happens-when-you-press-f5) ·
  [37 Why a debug session writes no files](#37-why-a-debug-session-writes-no-files) ·
  [38 Why a key click gets lost between two steps](#38-why-a-key-click-gets-lost-between-two-steps) ·
  [39 Why a project keeps its files in one folder](#39-why-a-project-keeps-its-files-in-one-folder) ·
  [40 Why ROM addresses come from the include](#40-why-rom-addresses-come-from-the-include) ·
  [41 Which files VS Code and the extension write](#41-which-files-vs-code-and-the-extension-write)
- Appendices.
  [A Troubleshooting](#a-troubleshooting) ·
  [B Words used in this manual](#b-words-used-in-this-manual)

---

## Part I: Getting started

### 1 Install

Install three things, in this order: the emulator, VS Code, then the extension. The extension installs into VS Code
and talks to the emulator, so both come first.

#### 1.1 The emulator

| You write for | Install | At least version |
|---|---|---|
| PC-1403H, PC-1403, PC-1401, PC-1402 | Calc-U-1403 | 0.2.0 |
| PC-1500, PC-1500A, PC-1600 | Calc-U-1600 | 1.0.0 |

Download the desktop app from [calc-u.org](https://calc-u.org) or the
[Calc-U releases page](https://github.com/tinue/Calc-U/releases). The browser version has no debug server.

| System | File | How to install |
|---|---|---|
| macOS (Apple silicon) | `Calc-U-1600-mac-aarch64.dmg` | open it and drag the app into **Applications** |
| Windows | `Calc-U-1600-windows-x86_64.exe` (`-arm64.exe` on ARM) | run the installer |
| Linux | `Calc-U-1600-linux-x86_64.AppImage` (`-aarch64` on ARM) | `chmod +x` it; keep it in `~/Applications` or on your `PATH` |

For Calc-U-1403, read `1403` for `1600`. The app carries the calculators' ROMs: you never download or choose a ROM
file. Take the app and the SDK of the same release, because each carries a copy of the include files and a release's
two copies match.

#### 1.2 VS Code

Install [Visual Studio Code](https://code.visualstudio.com), version 1.90 or later, or
[VSCodium](https://vscodium.com), its build without Microsoft's telemetry. Everything in this manual works the same
in both.

If you install from a clone of the SDK ([1.3](#13-the-extension), route B), `install.sh` needs the editor's command.
It takes the first it finds: `$CALCU_CODE`, `code`, `codium`, the Flatpak `com.visualstudio.code`, the Flatpak
`com.vscodium.codium`.

- **macOS:** in VS Code, `Cmd+Shift+P` ▸ **Shell Command: Install 'code' command in PATH**.
- **Linux:** the VS Code and VSCodium packages put `code` or `codium` there; a Flatpak is found by its name. For an
  editor started some other way, name its command: `CALCU_CODE="flatpak run com.vscodium.codium" ./install.sh`.
- **Windows:** install VS Code on Windows and its **WSL** extension. `code` then works inside WSL.

Windows is supported through WSL only. Open your projects from a WSL terminal (`code .`). To also drop an `.asm` file
on the Windows app, keep the project on a Windows drive (`/mnt/c/…` in WSL): a folder in WSL's own file system is a
network path for Windows apps (`\\wsl.localhost\…`), and the emulators can't assemble a source on a network path.

Check it in a new terminal (`codium --version` for VSCodium,
`flatpak run com.vscodium.codium --version` for its Flatpak):

```sh
code --version
```

#### 1.3 The extension

There are two routes. Route A is one download and works on every system VS Code runs on.

| | Route A: release download | Route B: clone the SDK |
|---|---|---|
| You get | the extension, with Calc-U-Asm, the includes, the templates and the ROM sources inside | route A, plus `cuasm` on the command line and `tools/check` |
| Needs | VS Code or VSCodium | `git`, `curl`, `python3`, the editor's command; macOS or Linux (Windows: WSL) |

If the old **Calc-U-1403 Debugger** or **Calc-U-1600 Debugger** extension is installed, uninstall it first: it
clashes with Calc-U Debugger. In the Extensions view, search for **Calc-U**, or run:

```sh
code --uninstall-extension calcu1403.calcu1403-debug
code --uninstall-extension calcu1600.calcu1600-debug
```

**Route A: download a release.**

1. Open the latest [Calc-U-SDK release](https://github.com/tinue/Calc-U-SDK/releases/latest).
2. Download `calcu-debug-<version>.vsix`.
3. In VS Code, open the Extensions view (`Cmd+Shift+X`, on Windows and Linux `Ctrl+Shift+X`) ▸ the **⋯** menu at its
   top ▸ **Install from VSIX…**, and choose the file. In a terminal, this does the same:

   ```sh
   code --install-extension calcu-debug-0.9.3.vsix
   ```

4. Run **Developer: Reload Window** from the Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`).

`Calc-U-SDK-<version>.zip` on the same page holds the SDK's files without programs: the ROM sources and includes to
read and search, the Testkit and `install.sh`. You don't need it to debug.

**Route B: clone the SDK.**

1. Install `git`, `curl` and `python3`. On Debian or Ubuntu: `sudo apt install git curl python3`. On macOS they
   come with the Xcode command-line tools: `xcode-select --install`.
2. Clone the SDK and run its installer:

   ```sh
   git clone https://github.com/tinue/Calc-U-SDK.git
   cd Calc-U-SDK
   ./install.sh
   ```

   `install.sh` reports the Calc-U apps it finds, puts `cuasm` into `toolchain/bin/`, packages the extension and
   installs it into VS Code ([install.sh](#33-installsh) has the details).
3. Run **Developer: Reload Window** in VS Code.
4. To have `cuasm` in every terminal, add this line to `~/.zshrc` or `~/.bashrc`:

   ```sh
   export PATH="$HOME/Calc-U-SDK/toolchain/bin:$PATH"
   ```

#### 1.4 Check the installation

1. The Extensions view lists **Calc-U Debugger** as enabled, and neither *Calc-U-1403 Debugger* nor *Calc-U-1600
   Debugger*.
2. Type `Calc-U` in the Command Palette. It lists **Calc-U-1403: Create Debug Project…** and **Calc-U-1600: Create
   Debug Project…**.
3. Route B only: `toolchain/bin/cuasm --version` prints the version, for example `cuasm 0.9.2`.

### 2 Quick start

1. **Install** the emulator, VS Code and the extension ([Install](#1-install)).
2. **Switch on the debug server.** Start Calc-U-1600 (or Calc-U-1403), open **Settings… ▸ Debugger** and turn
   **Debug server (DAP)** on.
3. **Open a folder** for your projects in VS Code: **File ▸ Open Folder…**.
4. **Make a project.** Run **Calc-U-1600: Create Debug Project…** from the Command Palette (`Cmd+Shift+P` /
   `Ctrl+Shift+P`), choose **PC-1600 program** and type the name `hello`. VS Code opens `hello/main.asm`.
5. **Press F5.** VS Code asks **Select debugger**, once per source: choose **Calc-U-1600**. The emulator starts a
   clean PC-1600, and VS Code stops at the program's first line, with a yellow
   arrow beside it.
6. **Press F5 again.** The calculator shows HELLO, WORLD! until you click a key on it.

### 3 Tutorial: HELLO, WORLD! on the PC-1403H

In this tutorial you debug the PC-1403H program that *Create Debug Project…* writes. You step through it, follow a
call into the ROM's commented source, change the program while it runs, and read an assembly error. You need the
extension and Calc-U-1403 installed ([Install](#1-install)).

#### Step 1: Switch on the debug server

Start Calc-U-1403. Open **Settings…** (macOS: **Calc-U-1403 ▸ Settings…** or `Cmd+,`; Windows and Linux: **File ▸
Settings…**), go to **Debugger** and turn **Debug server (DAP)** on.

The **Status** line under the switch says *Listening on 127.0.0.1:32140*.

#### Step 2: Create the project

1. In VS Code, open an empty folder with **File ▸ Open Folder…**.
2. Run **Calc-U-1403: Create Debug Project…** from the Command Palette.
3. Choose **PC-1403H program** and type the name `hello`.

VS Code opens `hello/main.asm` and says *Created hello/ with main.asm. Press F5 to debug it.* The folder holds two
files:

```text
hello/
  main.asm      the program
  .gitignore    the build outputs: *.bin, *.tap, *.dbg.json, *.lst
```

The program's first lines name its CPU, its machine and its include file:

```asm
          .cpu     sc61860
          .machine pc1403h
          .include "PC1403.inc"

          .org     0x8030
          .entry   START
```

#### Step 3: Start the program

With `main.asm` in the editor, press **F5**. VS Code asks **Select debugger**, the first time only: choose
**Calc-U-1403**.

The emulator sets up a clean PC-1403H in RUN mode, loads the program at &8030 and types `CALL &8030`. VS Code stops
at the line `START:    lp   XREG`, with a yellow arrow beside it. The **Run and Debug** view on the left shows
the registers under **Variables**, and the Debug toolbar appears at the top of the window.

#### Step 4: Step through the program

Press **F10** (Step Over) four times. The arrow moves one line each time, down to `lidp TEXT`. Watch the
**Variables** view: the registers that an instruction changes are highlighted.

Hover the mouse over `TEXT` in that line. VS Code shows its address, 8044, where the text begins. Press **F10** four
more times, until the arrow stands on `call PROMPT_LCD`.

#### Step 5: Step into the ROM

Press **F11** (Step Into).

VS Code opens the ROM's commented source at the routine `PROMPT_LCD`, in bank 09. Its header says what the routine
expects and which registers it changes. The PC-1403H calls it through a far call that switches the ROM bank; Step
Into goes through that switching and stops in the routine itself.

Press **Shift+F11** (Step Out). The arrow is back in `main.asm`, on the line after the call, and the calculator's
display shows HELLO, WORLD!.

#### Step 6: Set a breakpoint and run

Click left of the line number of `rtn`, at the end of the program. A red dot appears. Press **F5** (Continue).

The machine runs `call WAIT_KEY_DISP`, which waits for a key. Click a key on the calculator in the emulator's
window, for example **ENTER**. The call returns, and the machine stops at the breakpoint on `rtn`. Press **F5**
again: the program returns to BASIC.

[Why a key click gets lost between two steps](#38-why-a-key-click-gets-lost-between-two-steps) explains why you step
over a call that waits for a key instead of stepping into it.

#### Step 7: Change the program while it runs

Press **Cmd+Shift+F5** (`Ctrl+Shift+F5`), **Restart**. The machine starts clean, and VS Code stops at `START` again.

In the line `TEXT:     .db  "HELLO, WORLD!"`, change the text to `"HELLO, SHARP!"` and save the file (`Cmd+S` /
`Ctrl+S`). The status bar says *Applied main.asm*: the new bytes are in the machine, and the registers and RAM are as
they were. Press **F5**. The calculator shows HELLO, SHARP!. Click a key on it: the machine stops at the breakpoint on `rtn`
again. Press **F5** to let the program end.

The new text has as many letters as the old one, so no label moves. A longer text moves `TEXTEND`, and the Debug
Console warns about it ([Edit and continue](#25-edit-and-continue)).

#### Step 8: Read an error

Press **Shift+F5** to stop debugging. In `main.asm`, change `call PROMPT_LCD` to `call PROMPT_LDC` and save.

A red underline appears under `PROMPT_LDC`, and the **Problems** view (`Cmd+Shift+M` / `Ctrl+Shift+M`) lists the
error with its line. Press **F5**: VS Code says *Build: main.asm: 1 error; see the Problems view* and starts no
session. Change the name back, save, and the error is gone.

#### Next steps

- To write a program of your own, see [Start a new project](#5-start-a-new-project) and
  [Call ROM routines by name](#7-call-rom-routines-by-name).
- To run a program on the PC-1403, PC-1401 or PC-1402, see
  [Choose the machine a program runs on](#6-choose-the-machine-a-program-runs-on).
- To test the program automatically, see the
  [Calc-U Testkit Manual](https://github.com/tinue/Calc-U-SDK/blob/main/docs/testkit/manual.md).

## Part II: How-to guides

### 4 Switch on the emulator's debug server

VS Code talks to the emulator over a network port on your own computer. The emulator listens only while its debug
server is on.

1. Start Calc-U-1403 or Calc-U-1600. The model it shows doesn't matter: the debugger sets up the machine it needs.
2. Open **Settings…**: on macOS **Calc-U-1600 ▸ Settings…** or `Cmd+,`; on Windows and Linux **File ▸ Settings…**.
3. On the **Debugger** page, turn **Debug server (DAP)** on.
4. Leave **Port** at its default: 32140 for Calc-U-1403, 32168 for Calc-U-1600.

The app keeps the setting: from now on its debug server is on whenever it runs. The **Status** line says whether
the server listens and whether a debugger is attached. **Disconnect** on the same page ends a debug session from the
app's side.

To switch the server on for one run only, without changing the settings, start the app with `--dap <port>`:

```sh
open -a Calc-U-1600 --args --dap 32168                       # macOS
Calc-U-1600-linux-x86_64.AppImage --dap 32168                # Linux
"C:\Program Files\Calc-U-1600\Calc-U-1600.exe" --dap 32168   # Windows
```

If the port is taken on your computer, choose another one from 1024 to 65535 in the app, and set the same number in
VS Code's settings `c1403.port` or `c1600.port` ([Settings](#27-settings)).

### 5 Start a new project

1. Open the folder you keep your projects in (**File ▸ Open Folder…**). The project becomes a folder inside it.
2. Run **Calc-U-1403: Create Debug Project…** or **Calc-U-1600: Create Debug Project…**.
3. Choose what you write. [Templates](#32-templates) lists the choices.
4. Type the project's name. It may hold letters, digits, `_`, `.` and `-`. If the workspace has several folders,
   VS Code first asks which one to put the project in.

The project has `main.asm` and a `.gitignore`; a ROM extension also gets its machine in `.calcu/`. There is no
`launch.json`, no `tasks.json` and no copy of the include file: F5 works on the `.asm` in the editor, and the
extension finds the SDK's includes.

Rename `main.asm` as you like. In a ROM extension, rename it in `.calcu/debug.*` too, where the preset names
`../main.bin` and `../main.dbg.json`.

The project folder doesn't depend on where the SDK is. Put it under version control as it is.

### 6 Choose the machine a program runs on

The source's `.machine` line names the models the program runs on. F5 offers those models, and only those:

```asm
          .machine pc1500, pc1500a     ; F5 asks: PC-1500A or PC-1500
          .machine pc1403              ; F5 starts on the PC-1403 at once
```

1. Put the models into `.machine`. The names are in [Machines](#19-machines).
2. Press **F5**. With one model, the session starts at once. With several, VS Code asks which one, unless the project
   has a preset for exactly one of them ([Project presets](#29-project-presets)).

To pick the machine yourself, open the **Run and Debug** view (`Cmd+Shift+D` / `Ctrl+Shift+D`) and choose from its
list, for example *Calc-U-1403: Debug current file on PC-1401 (cuasm)*.

A session keeps the machine it started on until you stop it with **Shift+F5**, even after the program has ended.
**Restart** in the Debug toolbar loads the program on that machine again, whatever
`.machine` now says. After you change `.machine`, stop the session, then press **F5**.

If the program needs a memory module, name it in the source: `.mem ce155` puts a CE-155 into the PC-1500's slot,
`.mem1` and `.mem2` fill the PC-1600's slots 1 and 2. The debugger plugs the module in before the machine starts.
Where a directive lists several modules (`.mem ce163f, ce1638`), it plugs in the first.

### 7 Call ROM routines by name

Every source reads its machine's include file, and calls the ROM by the names in it:

```asm
          .include "PC1403.inc"
          ...
          call PROMPT_LCD    ; not: call 0x1D58
```

1. Find the routine. Hover a name from the include, or press **F12** on it: VS Code opens the ROM's commented source
   at the routine. To search the ROM sources by name or address, open the SDK's `machines/<machine>/disasm/` folder
   (in a clone, or in the release's zip) and search with `Cmd+Shift+F` (`Ctrl+Shift+F`).
2. Read the routine's header: *Entry parameters*, *Modified registers*, *Error conditions*. The registers it changes
   are lost after the call. Lines marked `***` are known ROM bugs and quirks.
3. Call it by its name from the include.
4. On the PC-1600, call a routine in another ROM bank with `farcall NAME`, not with `call`. A banked name carries its
   bank (`B3RDSK = 0x4008 @ 3`), and `farcall` of a name without a bank is an error.

If the include lacks a name you need, look the routine up in the ROM source and
[report the missing name](https://github.com/tinue/Calc-U-SDK/issues). Don't define the address in your program.
[Include files](#30-include-files) lists the files per machine.

### 8 Keep a program in several files

Put every file of the project into its one folder, beside the main source, and read the others with `.include`:

```asm
          .include "PC1403.inc"     ; the SDK's include
          .include "screen.asm"     ; a file of the project, in the same folder
```

- Spell the file name as the file is named, capitals included. On macOS the disk finds `Defs.inc` for `defs.inc`,
  but VS Code's unsaved changes and its error marks don't.
- Don't use subfolders. The extension searches the source's folder and the SDK's includes, and no other folder
  ([Why a project keeps its files in one folder](#39-why-a-project-keeps-its-files-in-one-folder)).
- A file of your own with the name of an SDK include wins over the SDK's.

Errors in an included file show in the Problems view, and **F12** and **Find All References** work across the files.

### 9 Debug a ROM extension

A ROM extension is code in a ROM module on the 60-pin bus, which the calculator's ROM calls. The project's preset in
`.calcu/` describes the machine with your ROM plugged in. F5 builds `main.bin` and `main.dbg.json` beside the
source, plugs `main.bin` into the bus and powers the machine on.

1. Create the project with **PC-1600 ROM extension** or **PC-1500 ROM extension** ([Start a new
   project](#5-start-a-new-project)).
2. Set a breakpoint where you want to stop. The program has no first line to stop at: the ROM calls it.
   - PC-1600: in `MODRESET`, which the ROM's module scan calls at power-on. The preset's `boot: debug` runs the
     power-on under the debugger, so the breakpoint holds.
   - PC-1500: on `RENUM`. The preset loads a sample BASIC program and types `RENUM 100,,10` once the machine is up.
3. Press **F5**.

Edits don't go into the running machine here: the ROM is a file the machine reads at power-on. After a change, press
**Restart** (`Cmd+Shift+F5` / `Ctrl+Shift+F5`), which builds the ROM again and powers on.

The `debug:` block of `.calcu/debug.*` says what happens after power-on. [Project presets](#29-project-presets) and
the [Calc-U-1600 help, chapter Debugger](https://github.com/tinue/Calc-U/blob/main/products/calc-u-1600/help/07-debugger.md)
describe its keys.

### 10 Debug a program you didn't write

1. If the source was written for another assembler (sc61, sdas, TASM, zasm), convert it to Calc-U-Asm's syntax:

   ```sh
   cuasm convert --from zasm their.asm -o their-cuasm.asm
   ```

2. Add `.cpu` and `.machine` lines at the top if they are missing ([Machines](#19-machines)).
3. Check that the program's `.org` lies in memory that the clean start keeps free. [Machines](#19-machines) lists it
   per model.
4. If it needs a memory module, add `.mem`, `.mem1` or `.mem2` ([Choose the machine a program runs
   on](#6-choose-the-machine-a-program-runs-on)).
5. Press **F5**.

If the program needs more than that, such as a printer, a disk or BASIC lines, give it a preset of its own,
`their.pc1600` beside `their.asm` ([A preset beside the source](#122-advanced-a-preset-beside-the-source)). For a ROM
module, start from a ROM extension project ([Debug a ROM extension](#9-debug-a-rom-extension)).

### 11 Debug a program that BASIC starts with arguments

A program that BASIC calls with arguments, such as `CALL &7C01,X`, can't be started by the debugger: it doesn't know
the arguments. Leave out `.entry`, and say how to start the program with `.usage`. Mark where it should stop with
`.breakpoint`:

```asm
          .org        0x7C01
          .usage      "CALL &7C01,X"
          .breakpoint START
START:    ...
```

Press **F5**. The debugger loads the program without starting it, and the Debug Console shows the `.usage` line. Type
the command on the calculator. The machine stops once at `START`.

### 12 Prepare the machine that F5 starts

Every session starts on a machine set up from scratch. Most programs need nothing from you for that: the source says
it all. A printer, a floppy disk or a BASIC program in memory needs one more file, a preset beside the source. You
press **F5** in both cases.

| Your program needs | You write | See |
|---|---|---|
| a model, and memory modules | the source, nothing else | [12.1](#121-simple-the-source-is-enough) |
| a printer, a floppy disk, a host folder, a BASIC program in memory | a preset beside the source | [12.2](#122-advanced-a-preset-beside-the-source) |
| a build of your own, or several set-ups to choose from | a launch configuration | [12.3](#123-rare-a-launch-configuration) |

#### 12.1 Simple: the source is enough

Name the model, and the memory module if the program needs one:

```asm
          .cpu     lh5801
          .machine pc1500a
          .mem     ce155          ; leave it out if the program needs no module
```

Press **F5**. The first time you do this for a source, VS Code asks **Select debugger**: choose **Calc-U-1403** for
the PC-14xx models, **Calc-U-1600** for the PC-1500, PC-1500A and PC-1600. After a session has started, it remembers
the answer for that file.

The debugger starts from the preset it brings along for the model, the *clean start*: no printer, no drive, an empty
BASIC program, RUN mode. It plugs in the modules from `.mem`, `.mem1` and `.mem2`, then loads your program.
[Machines](#19-machines) lists the memory the clean start leaves free, and
[The bundled presets](#291-the-bundled-presets) says where these files are.

#### 12.2 Advanced: a preset beside the source

Put a preset next to the source, with the source's name and the model as its extension: `main.pc1600` beside
`main.asm`. F5 then uses it instead of the clean start. No `launch.json` is involved.

1. Copy the clean start of your model, and work from that. On macOS or Linux, in the project's folder:

   ```sh
   cp ~/.vscode/extensions/calcu.calcu-debug-*/presets/debug-pc1600.pc1600 main.pc1600
   ```

   If `cp` complains because an older version's folder is still there, put the version in place of the `*`. The files
   are also [on GitHub](https://github.com/tinue/Calc-U-SDK/tree/main/vscode/calcu-debug/presets).
2. Add what the program needs. This `main.pc1600` has the plotter with its floppy drive, a disk with files on it, and
   a BASIC program in memory:

   ```yaml
   format-version: 2
   model: PC-1600
   printer: CE-1600P                           # the plotter, with the floppy drive

   keys:
     - floppy: { file: Progs.floppy.yaml }     # beside this file
     - key: mode                               # to PRO mode
     - type: NEW0

   program:
     text: |
       10 REM TEST DATA
       20 A=5:END

   keys:
     - key: mode                               # back to RUN mode
   ```

3. Press **F5**. The Debug Console names the preset it used:

   ```text
   Clean start: preset /Users/me/projects/hello/main.pc1600
   Loaded main.asm at C0C5-C0E6; start with CALL &C0C5
   ```

Keep three things from the clean start:

- The `keys:` that set up BASIC. On the PC-1403H, PC-1403, PC-1401 and PC-1402 they move BASIC behind your program's
  memory.
- RUN mode at the end, because the debugger types the program's `CALL` there.
- No line for your own machine code. The debugger loads the source itself.

These are the usual additions:

| To get | Add | Models |
|---|---|---|
| the CE-150 printer | `printer: CE-150` | PC-1500, PC-1500A |
| the CE-1600P plotter and floppy drive | `printer: CE-1600P` | PC-1600 |
| the CE-126P printer | `printer: CE-126P` | all of Calc-U-1403 |
| the CE-140F disk drive | `disk-drive: CE-140F` | PC-1403H, PC-1403 |
| a disk in the drive | the step `- floppy: { file: … }`, in `keys:` | with one of the two drives |
| a folder of your computer as a drive | `host-drive: { folder: … }` | PC-1600, PC-1403H, PC-1403 |
| a BASIC program | `program:` with `text:`, or with `file:` and a `.bas` | all |

Paths start at the preset's folder. An empty, formatted disk for the PC-1600 is `- floppy: { name: Formatted }`.

To make a disk with files on it, fill it in Calc-U-1600 by hand: choose the **Formatted** disk in the control bar,
save your files to it on the calculator, and press **Name & Save**. Copy the `<name>.floppy.yaml` from the app's
save folder (**Settings ▸ Storage**, by default `~/Calc-U-1600`) to the source.

[Project presets](#29-project-presets) lists the other places a preset may be in. The emulator's help, chapter
*Presets*, describes every key of the format.

#### 12.3 Rare: a launch configuration

Two cases need an entry in `.vscode/launch.json`:

- **Several set-ups for one source**, to choose from by name. Each configuration names its preset:

  ```json
  {
      "type": "c1600",
      "request": "attach",
      "name": "With the disk",
      "sdkVersion": "0.9.0",
      "currentFile": "pc1600",
      "preset": "${workspaceFolder}/with-disk.pc1600"
  }
  ```

- **A build of your own**, such as a Makefile target. Name the task in `buildTask`, and the files it makes:

  ```json
  {
      "type": "c1600",
      "request": "attach",
      "name": "Debug the Makefile build",
      "sdkVersion": "0.9.0",
      "buildTask": "make",
      "program": { "bin": "${workspaceFolder}/build/prog.bin",
                   "listing": "${workspaceFolder}/build/prog.dbg.json",
                   "after": "stopOnEntry" }
  }
  ```

To add one:

1. Run **Run ▸ Add Configuration…** and choose *Calc-U-1403* or *Calc-U-1600*.
2. Replace the entry VS Code writes with one of the two above, and change its paths.
3. Choose it in the **Run and Debug** view, and press **F5**. From now on F5 starts this entry ([What a launch configuration is](#412-what-a-launch-configuration-is)).

Keep the `"sdkVersion"` line. When a later SDK changes the format of launch configurations, VS Code offers to delete
the old ones when you open the folder; make them again. Your sources are never touched.
[Launch configurations](#28-launch-configurations) lists every key.

### 13 Put the program on a real calculator

A debug session writes no files. To get them, run the build:

1. Run **Terminal ▸ Run Build Task…** (`Cmd+Shift+B` / `Ctrl+Shift+B`) ▸ **cuasm: build current file**. It writes
   `main.bin` and `main.dbg.json` beside the source.
2. Send the program with [Sharp-Data-Exchange](https://github.com/tinue/Sharp-Data-Exchange/blob/main/docs/manual.md):

   ```sh
   sde put main.asm
   ```

   `sde` assembles the source, makes the file its `.machine` loads and sends it: a tape for the PC-1403H, the CE-158
   file for the PC-1500, the serial file for the PC-1600. It prints how to start the program.

To get the loadable file without sending it, run `sde convert main.asm`:

```text
Assembled main.asm -> main.tap (55 bytes)
```

On the PC-1403H, [`CLOAD M`](https://github.com/tinue/Sharp-BASIC-Ref/blob/main/PC-1403-BASIC-Reference.md#cload-m)
loads the tape, and
[`CALL &8030`](https://github.com/tinue/Sharp-BASIC-Ref/blob/main/PC-1403-BASIC-Reference.md#call) runs it.

### 14 Assemble from a terminal

The extension has the assembler built in. For a terminal, a script or a Makefile, use `cuasm` from route B of the
installation ([The extension](#13-the-extension)):

```sh
cuasm --debug main.asm           # main.bin and main.dbg.json, for the debugger
cuasm --list main.asm            # main.bin and main.lst, the listing
```

`cuasm` finds the SDK's include files by itself (`cuasm include` lists them). It writes the plain bytes; `sde`
makes the file a calculator loads ([Put the program on a real calculator](#13-put-the-program-on-a-real-calculator)).
The [Calc-U-Asm Manual](https://github.com/tinue/Calc-U-Asm/blob/main/docs/manual.md) describes every option.

### 15 Add ROM sources of your own

The extension brings the commented sources of the ROMs the emulators run. To add your own, for example of a ROM you
are disassembling, add their folders to the setting `c1403.romSources` or `c1600.romSources`:

```json
"c1600.romSources": ["~/my-rom-sources"]
```

A source is used when its first 16 lines name the MD5 of a ROM the machine runs ([ROM sources](#31-rom-sources)).
For ROM code you assembled yourself, add its debug info with `romListings`, or its symbol table with `romSymbols`
([Settings](#27-settings)).

### 16 Check the SDK

In a clone, after `./install.sh`:

```sh
tools/check
```

It reassembles every ROM source, assembles every template and checks every include's names against the ROM sources
([tools/check](#34-toolscheck)). To also compare each ROM source with its dump, clone the dump repositories into the
folder that holds `Calc-U-SDK`:

```sh
cd ~/Development                     # the folder that holds Calc-U-SDK
git clone https://github.com/tinue/PC-1403-ROM.git
git clone https://github.com/tinue/PC-1500-ROM.git
git clone https://github.com/tinue/PC-1600-ROM.git
```

### 17 Update or uninstall

To update after route A, install the new `.vsix` the same way; it replaces the old one, and your `c1403.*` and
`c1600.*` settings stay. After route B, run `git pull`, then `./install.sh`, then **Developer: Reload Window**.

To uninstall:

- **The extension:** Extensions view ▸ *Calc-U Debugger* ▸ **Uninstall**, or
  `code --uninstall-extension calcu.calcu-debug`.
- **A clone of the SDK:** delete its folder. `toolchain/` inside it holds everything `install.sh` made.
- **The apps:** as any app on your system. Their settings are in `~/Library/Application Support/<App>/` (macOS) or
  `%APPDATA%\<App>\` (Windows).

## Part III: Reference

### 18 What the SDK contains

```text
install.sh                  setup: reports the apps, builds cuasm, installs the extension
toolchain/                  made by install.sh, not in git: bin/cuasm, wasm/, licenses/
machines/pc1403/            PC-1403H and PC-1403, SC61860
  disasm/pc1403h/           the commented ROM: internal ROM and banks 08-0B
  include/                  PC1403.inc
  templates/                pc1403h-program
machines/pc1500/            PC-1500 and PC-1500A, LH5801
  disasm/                   a01, a03, a04 (the ROM revisions), ce150, ce158
  include/                  PC1500.inc, PC1500-A01/A03/A04.inc, CE150.inc, CE158.inc
  templates/                pc1500a-program, pc1500-bus-rom
machines/pc1600/            PC-1600, Z80 and LH5803
  disasm/                   new, old (the ROM versions), ce1600p
  include/                  PC1600.inc, PC1600-NEW/OLD.inc, PC1600-LH5803*.inc
  templates/                pc1600-program, pc1600-bus-rom
vscode/calcu-debug/         the VS Code extension, Calc-U Debugger
python/                     the test kit, calcu-testkit
docs/                       the manuals
AGENTS.md                   Calc-U Agent Instructions
tools/                      check, install_vscode_extension.sh and the SDK's build tools
```

The `.vsix` carries `machines/` and the assembler, so the extension needs nothing else from the SDK.

### 19 Machines

| Model | `.cpu` | `.machine` | App | Free for code after the clean start |
|---|---|---|---|---|
| PC-1403H | `sc61860` | `pc1403h` | Calc-U-1403 | &8030 to &882F |
| PC-1403 | `sc61860` | `pc1403` | Calc-U-1403 | &E030 to &E82F |
| PC-1401 | `sc61860` | `pc1401` | Calc-U-1403 | &3800 to &3FFF |
| PC-1402 | `sc61860` | `pc1402` | Calc-U-1403 | &2000 to &27FF |
| PC-1500A | `lh5801` | `pc1500a` | Calc-U-1600 | from &7C01 |
| PC-1500 | `lh5801` | `pc1500` | Calc-U-1600 | from &40C5; from &0112 with `.mem ce163f` |
| PC-1600 | `z80` | `pc1600` | Calc-U-1600 | from C0C5H |

The *clean start* is the [bundled preset](#291-the-bundled-presets) that F5 uses when the project has none of its
own:

- **PC-1403H, PC-1403, PC-1401, PC-1402:** a cold start with no printer and no drive, then BASIC moved 2 KB up, behind
  the free area, in RUN mode. The debugger loads the program and types its `CALL`.
- **PC-1500, PC-1500A:** no memory module, `NEW0`, RUN mode. The module the source names with `.mem` is plugged in.
- **PC-1600:** no CE-1600P and no memory modules, `NEW0`, RUN mode. The modules `.mem1` and `.mem2` name are plugged
  in.

The PC-1421 has a `.machine` name (`pc1421`), and the editor checks its sources, but it has no debug target. F5 on
its source says that Calc-U-1403 debugs it on the PC-1403H, PC-1403, PC-1401 and PC-1402.

Each source belongs to one app: Calc-U-1403 takes `.cpu sc61860` and the PC-14xx models, Calc-U-1600 takes `.cpu
z80`, `lh5801`, `lh5803` and the PC-1500 and PC-1600 models. Each app's settings, commands and debug type (`c1403`,
`c1600`) are its own.

### 20 Keys and the Debug toolbar

| Key | Toolbar | Does |
|---|---|---|
| **F5** | Continue | run on, to the next breakpoint; without a session, start one |
| **F6** | Pause | stop wherever the machine is |
| **F10** | Step Over | one line; a call runs to its return |
| **F11** | Step Into | one line, into a call |
| **Shift+F11** | Step Out | run to the return of the current routine |
| **Shift+Alt+F11** | Step Into (Verbose), the ⇩ in a circle | as Step Into, and also stops in the ROM's switching between banks |
| **Cmd+Shift+F5** (`Ctrl+Shift+F5`) | Restart | assemble the source again, set up a clean machine, load and start the program |
| **Shift+F5** | Stop | end the session; the machine runs on in the app |

On the PC-1403, Step Into on a far call goes through the ROM's bank switching and stops in the routine it calls;
Step Out of that routine stops right after the far call. Step Into (Verbose) is the same as Step Into on the PC-1500
and PC-1600.

### 21 Commands

Each command exists twice, once per app: **Calc-U-1403: …** and **Calc-U-1600: …**.

| Command | Does | Needs |
|---|---|---|
| **Create Debug Project…** | a new project from a template ([Start a new project](#5-start-a-new-project)) | an open folder |
| **Debug ROM Reset** | a cold start with the memory cleared, stopped at the ROM's first instruction. Without a session, it starts one, on the model the app shows | the app's debug server on |
| **Step Into (Verbose)** | see [Keys and the Debug toolbar](#20-keys-and-the-debug-toolbar) | a stopped session |

The build task **cuasm: build current file** (**Terminal ▸ Run Build Task…**) assembles the source in the editor and
writes `<name>.bin` and `<name>.dbg.json` beside it. Its terminal shows what the assembler prints and the files it
wrote. On an error it writes nothing.

### 22 Breakpoints

| Kind | How to set it | Stops |
|---|---|---|
| Line | click left of a line number, or **F9** | when the machine reaches the line |
| Conditional | right-click a breakpoint ▸ **Edit Breakpoint…** ▸ *Expression* | when the expression is not 0, e.g. `a == 0x41` |
| Hit count | **Edit Breakpoint…** ▸ *Hit Count* | at the nth hit: `5`, `>= 5`, `% 3` (every third) |
| Logpoint | **Edit Breakpoint…** ▸ *Log Message* | never; writes the message to the Debug Console |
| Function | **Run and Debug** view ▸ **Breakpoints** ▸ **+** | at a label of the program or the ROM |
| Data | right-click a value in **Variables** ▸ **Break on Value Change** | after an instruction writes the memory |
| `.breakpoint` | the directive in the source | once, at the address it names, then never again |

- A line breakpoint goes to the first line with code at or after it. On a line without code nearby, VS Code shows
  the breakpoint grey, with the message *No code at or after this line in a loaded listing*.
- A breakpoint in a ROM source of a banked ROM holds only while that bank is switched in. Its message says so, for
  example *Only while bank 0x0a*.
- A log message writes text with `{expression}` parts, e.g. `A is {a}`. A value up to FF shows as `0xHH`, above as
  `0xHHHH`.
- A condition that can't be worked out stops, and the Debug Console says why.
- Registers can't be watched with a data breakpoint: use a conditional breakpoint.

### 23 Registers and memory

While the machine is stopped:

- **Variables** shows the CPU's registers, a **Flags** group, and for the current frame a **Banks** group with the
  memory state. Double-click a register, or right-click ▸ **Set Value**, to change it.
- A 16-bit register has a binary icon. It opens memory at the register's address in a hex view, where you can also
  change bytes of RAM. The first time, VS Code offers to install Microsoft's *Hex Editor* extension, which it needs.
- **Call Stack** shows the current instruction and, below it, the last 20 instructions the CPU ran, named by the
  labels of your program and the ROM.
- **Watch** shows expressions at every stop ([Expressions and the Debug
  Console](#24-expressions-and-the-debug-console)).
- Hover a register or label in the editor to see its value.

| CPU | Registers | Flags |
|---|---|---|
| SC61860 | `A`, `B`, `I`, `J`, `K`, `L`, `M`, `N`, `X`, `Y`, `P`, `Q`, `R`, `DP`, `PC` | `C`, `Z` |
| LH5801, LH5803 | `A`, `X`, `Y`, `U`, `S`, `P`, `T`, `PU`, `PV`, `TM`; halves `XL`, `XH`, `YL`, `YH`, `UL`, `UH` | `C`, `IE`, `Z`, `V`, `H` |
| Z80 | `AF`, `BC`, `DE`, `HL`, `IX`, `IY`, `SP`, `PC`, `AF'`, `BC'`, `DE'`, `HL'`, `I`, `R`, `IM`, `IFF1`, `IFF2`; halves `A` … `L`, `IXH`, `IXL`, `IYH`, `IYL` | `C`, `N`, `PV`, `H`, `Z`, `S` |

On the PC-1600, the **Call Stack** has one thread per CPU: `Z80 (SC7852)` and `LH5803`.

### 24 Expressions and the Debug Console

Conditions, log messages, **Watch**, hovers and the Debug Console (`Cmd+Shift+Y` / `Ctrl+Shift+Y`) take the same
expressions:

| Element | Syntax |
|---|---|
| Numbers | `42` decimal; `0x7A00`, `$7A00`, `&7A00` hexadecimal |
| Registers | the CPU's names, in any case: `a`, `hl` |
| Flags | the flag's name and `f`: `zf`, `cf` |
| Labels | the labels of your program and of the ROM sources |
| Memory | `[addr]` a byte; `w[addr]` a word, in the CPU's byte order; `#[addr]` a byte of the second space (the PC-1403's internal RAM, the LH5801's and LH5803's ME1) |
| Operators | as in C: `! ~ - +`, `* / %`, `+ -`, `<< >>`, `< <= > >=`, `== !=`, `&`, `^`, `\|`, `&&`, `\|\|`, parentheses |

A value from 0 to FFFF shows as `HH (n)` or `HHHH (n)`, for example `41 (65)`.

The Debug Console also assembles into memory while the machine is stopped:

| Command | Does |
|---|---|
| `asm ADDR insn[; insn…]` | assembles the instructions at ADDR and writes them at once |
| `asm ADDR` | starts a block: each following line is one source line; an empty line or `.` ends it |
| `asm undo` | writes back the bytes of the latest `asm` write |
| `asm undo all` | the same for every `asm` write, newest first |

ADDR is an expression; `$pc` is the current PC. `asm` writes RAM only and refuses ROM and I/O. On the PC-1600,
`bank=` before or after ADDR names the Z80's page bank; on the LH5801 and LH5803, `me=`, `pu=` and `pv=`.
`cpu=z80u` assembles the Z80's undocumented instructions.

### 25 Edit and continue

During a session started with F5 on a source, an edit goes into the running machine in place. RAM, registers and the
stack stay as they are.

- **When:** on saving the file, by default. The setting `liveApply` chooses `onSave` or `onEdit` (half a second after
  each edit that assembles).
- **The PC:** if the machine is stopped in your program, the yellow arrow moves with its line. An edit that deletes or
  changes the line the machine stands on is refused, and the old code stays.
- **Moved labels:** if an edit moves labels, the Debug Console says from which label on. Return addresses on the
  stack and addresses your program stored in RAM still point to the old places. With `movedLabels: refuse` such an
  edit is refused. **Restart** starts cleanly.
- **Where:** only into RAM. A program in a ROM module (a ROM extension) is rebuilt with **Restart**.
- **Status:** the status bar says *Applied main.asm*, with the new PC when it moved. A refusal while saving shows as a
  warning *Not applied: …*; while typing, in the status bar.

### 26 The editor

Every `.asm` file gets the language **cuasm**, and so does any file an assembly reads with `.include`.

| Feature | How |
|---|---|
| Highlighting | of instructions, directives, labels and numbers |
| Comment lines | `Cmd+/` (`Ctrl+/`) |
| Errors while typing | in the **Problems** view, shortly after each edit; for an include, its main sources are checked |
| Go to Definition | `Cmd`-click (`Ctrl`-click) or **F12** on a label, local label, constant, macro or macro parameter |
| Find All References | **Shift+F12** |
| Hover | the name's value, its bank, where it is defined |
| Include links | the file name in an `.include` line opens the file |
| ROM names | **F12** on a name of an SDK include goes on to the routine in the commented ROM source; the hover shows both places |

A source is checked while typing when it names a `.cpu` or `.machine` of one of the apps, or when a checked source
includes it. The check reads open editors first, so it sees what is on the screen, saved or not.

### 27 Settings

VS Code ▸ **Settings** (`Cmd+,` / `Ctrl+,`) ▸ search for `c1403` or `c1600`. Each setting exists for both apps.
[Where VS Code keeps settings](#411-where-vs-code-keeps-settings) names the files.

| Setting | Default | Values |
|---|---|---|
| `c1403.port`, `c1600.port` | `32140`, `32168` | the app's debug server port, as in its **Settings ▸ Debugger** |
| `….liveApply` | `onSave` | `onSave`, `onEdit` ([Edit and continue](#25-edit-and-continue)) |
| `….movedLabels` | `apply` | `apply`: with a warning; `refuse` |
| `….checkWhileTyping` | `true` | check sources while you type |
| `….romSources` | none | more folders of ROM sources; `~` is your home folder |
| `….romListings` | none | debug info (`.dbg.json`) of ROM code, loaded into every session |
| `….romSymbols` | none | symbol tables (`.SYMBOLS:`, as `cuasm --sym` writes) loaded into every session |

An entry of `romListings` or `romSymbols` is a path, or an object with the path and where the code lives:

- `c1403`: `{path, bank}`, `bank` 08 to 0B: the PC-1403's ROM bank at 4000-7FFF.
- `c1600`: `{path, cpu, bank, me, pu, pv}`. `cpu` is `lh5801`, `z80` or `lh5803`. `bank` is the Z80's page bank, 0
  to 7. Page B's (4000-7FFF) bank 3 is one ROM chip with two halves, `"3a"` (P1-B3) and `"3b"` (the hidden P1-B3B);
  a plain `3` there is refused.

### 28 Launch configurations

A launch configuration lives in `.vscode/launch.json` and has `"request": "attach"`: the debugger attaches to the
running app ([What a launch configuration is](#412-what-a-launch-configuration-is)). These keys come from the
extension:

| Key | Value |
|---|---|
| `type` | `c1403` or `c1600` |
| `sdkVersion` | the format of the configuration, written by the extension; a missing or older one is offered for deleting |
| `currentFile` | debug the `.asm` in the editor on this model: `pc1403h`, `pc1403`, `pc1401`, `pc1402`; `pc1600`, `pc1500a`, `pc1500` |
| `build` | `{"assembler": "cuasm", "file": …}`: assemble the file before the session and on Restart |
| `buildTask` | the name of a task to run instead of `build`, e.g. a Makefile target |
| `port` | the server port, if not the `port` setting |
| `romSources` | more folders of ROM sources, added to the setting's |

The other keys go to the app. They are the keys of a preset's `debug:` block:

| Key | Value |
|---|---|
| `preset` | a preset loaded first; it rebuilds the machine |
| `project` | a project preset: it sets the machine up, and its `debug:` block gives the keys the configuration doesn't |
| `model` | `c1403` only: the model, e.g. `"PC-1403H"`, when no preset sets one |
| `boot` | `"debug"`: run the power-on under the debugger, breakpoints armed |
| `command` | a BASIC line typed to start the code, instead of the program's `CALL` |
| `reset` | `none` (default), `reset`, `allReset`: reset the machine when attaching |
| `stopOnEntry` | `true`: stop right after attaching |
| `program` | the program to load: `bin`, `listing`, `symbols`, `address`, `entry`, `after`, `cleanStart` |
| `listings`, `symbols` | more debug info and symbol tables, e.g. of ROM code |

In `program`:

| Key | Value |
|---|---|
| `bin` | the program's bytes (required) |
| `listing` | its debug info, the `.dbg.json` that `cuasm --debug` writes |
| `address` | the load address of headerless code: a number, or text such as `"&8030"`; default: the listing's lowest address |
| `entry` | where it starts: an address or a label; default: the load address |
| `after` | `none` (default): load only; `call`: type its `CALL` and run it; `stopOnEntry`: the same, stopping at the entry |
| `cleanStart` | `true` (default): apply `preset`, or the model's startup preset, before each load |
| `symbols` | symbol tables |
| `bank` | `c1403` only: the ROM bank 08 to 0B at 4000-7FFF |

A source without `.entry` is only loaded, whatever `after` says, unless the configuration gives `command`.

Paths may use `${workspaceFolder}`. The [Calc-U-1600 help, chapter
Debugger](https://github.com/tinue/Calc-U/blob/main/products/calc-u-1600/help/07-debugger.md) describes these keys
with examples.

### 29 Project presets

A preset is a file that describes a machine: the model, its modules, its memory, and what to load at start. The
emulator's help describes the format (chapter *Presets*, **Help** menu). Its extension names the model: `.pc1403h`,
`.pc1403`, `.pc1401`, `.pc1402`, `.pc1500`, `.pc1500a`, `.pc1600`.

For **Debug current file**, the debugger takes the first of these that exists, for the model it debugs on:

1. `<name>.<model>` beside the source, e.g. `their.pc1600` beside `their.asm`;
2. `.calcu/debug.<model>` in the source's folder, as *Create Debug Project…* writes it;
3. `debug.<model>` in the workspace folder;
4. the clean start, [bundled with the extension](#291-the-bundled-presets).

The memory modules the source names with `.mem`, `.mem1` and `.mem2` are plugged in on top of any of them, and
replace what the preset puts into that slot.

A preset with a `debug:` block decides what is loaded, for example a ROM on the bus. The debugger then builds the
source into files beside it (`<name>.bin`, `<name>.dbg.json`), and the preset names them.

#### 29.1 The bundled presets

The extension brings one preset per model, the *clean start*, in its `presets/` folder:

| Model | File |
|---|---|
| PC-1403H, PC-1403 | `debug-pc1403h.pc1403h`, `debug-pc1403.pc1403` |
| PC-1401, PC-1402 | `debug-pc1401.pc1401`, `debug-pc1402.pc1402` |
| PC-1500A, PC-1500 | `debug-pc1500a.pc1500a`, `debug-pc1500.pc1500` |
| PC-1600 | `debug-pc1600.pc1600` |

They are in `~/.vscode/extensions/calcu.calcu-debug-<version>/presets/`
([Where VS Code keeps settings](#411-where-vs-code-keeps-settings) has the folder for other systems), and in a clone
of the SDK in `vscode/calcu-debug/presets/`. An update of the extension replaces them, so change a copy, not the
original ([A preset beside the source](#122-advanced-a-preset-beside-the-source)).

### 30 Include files

All of them are in the SDK's `machines/<machine>/include/` and built into cuasm.

| File | Holds |
|---|---|
| `PC1403.inc` | the PC-1403H: ROM routines (banked ones through their far-call slots), system RAM, the CPU's internal RAM |
| `PC1500.inc` | the PC-1500 and PC-1500A names that are the same in the ROM revisions A01, A03 and A04 |
| `PC1500-A01.inc`, `-A03.inc`, `-A04.inc` | all names of one ROM revision |
| `CE150.inc`, `CE158.inc` | the printer/plotter, and the RS-232C and parallel interface |
| `PC1600.inc` | the PC-1600 names that the new and the old ROM share; its macro `farcall` calls a banked routine |
| `PC1600-NEW.inc`, `PC1600-OLD.inc` | all names of one ROM version |
| `PC1600-LH5803.inc`, `-LH5803-NEW.inc`, `-LH5803-OLD.inc` | the PC-1600's second CPU, the LH5803 |

Use one kind per program: `PC1500.inc` or one revision's file, never both. The same holds for the PC-1600.

`PC1403.inc` also names the CPU's internal RAM (`I`, `J`, `A`, `B`, `XL` … `N`, `XREG` … `WREG`, `IA`, `IB`, `FO`,
`C`): write `lp XREG`, not `lp 0x10`. Its header describes the far-call contract of the banked routines.

The include files are generated from the ROM sources and never edited in the SDK. A wrong or missing name is
[reported](https://github.com/tinue/Calc-U-SDK/issues) and fixed at its source.

### 31 ROM sources

The SDK's `machines/*/disasm/` holds annotated disassemblies of every ROM the emulators run, and the extension adds
them to every session:

| Machine | Sources |
|---|---|
| PC-1403H, PC-1403 | `pc1403/disasm/pc1403h/`: internal ROM, banks 08 to 0B |
| PC-1500, PC-1500A | `pc1500/disasm/`: ROM revisions `a01`, `a03`, `a04`; the `ce150` and `ce158` |
| PC-1600 | `pc1600/disasm/`: the `new` and `old` ROM, the `ce1600p` |

- Each source reassembles byte for byte to its ROM dump, and names the dump's MD5 in its first lines. The debugger
  takes the source whose MD5 is that of a ROM the machine runs, so the PC-1500's three revisions never mix.
- A routine's header gives its interface: *Entry parameters*, *Modified registers*, *Error conditions*.
- Lines marked `***` are known ROM bugs and quirks.
- Where no source covers the code, as in the ROMs of the PC-1401 and PC-1402, a step into it shows a disassembly made
  on the spot, named like `C00E.asm`.

### 32 Templates

| App | Choice | What you get |
|---|---|---|
| Calc-U-1403 | **PC-1403H program** | SC61860 code at &8030 that shows HELLO, WORLD! until a key is pressed |
| Calc-U-1600 | **PC-1600 program** | Z80 code at C0C5H that shows HELLO, WORLD! until a key is pressed |
| Calc-U-1600 | **PC-1500A program** | LH5801 code at &7C01 that shows HELLO, WORLD! until a key is pressed |
| Calc-U-1600 | **PC-1600 ROM extension** | a ROM module in page 1, bank 6 of the 60-pin bus, called by the ROM at power-on |
| Calc-U-1600 | **PC-1500 ROM extension** | `RENUM`, a new BASIC command, in a ROM at &8800 on the bus |

Each `main.asm` starts with a header that explains the program. The templates are in the SDK's
`machines/*/templates/`.

### 33 install.sh

```text
./install.sh [--force] [--tools-only]
```

| Option | Does |
|---|---|
| none | all three steps below |
| `--force` | rebuild `cuasm` even when it is up to date |
| `--tools-only` | step 2 only |

1. **Apps.** It reports the Calc-U apps it finds, with their versions, and warns about one older than the extension
   needs. It never installs an app. It looks in `/Applications` and `~/Applications` on macOS; on Linux on the `PATH`,
   for the program or its AppImage, and in `~/Applications`. For an app elsewhere, `CALCU_APP_1403` and
   `CALCU_APP_1600` name it, as they do for the Testkit. The Debugger itself never needs to know where the app is:
   it connects to the running app.
2. **Assembler.** It puts `cuasm` into `toolchain/bin/`: built with `cargo` from the pinned commit of Calc-U-Asm when
   Rust is installed, else the release binary for macOS on Apple silicon, Linux x86_64 or Linux aarch64, checked
   against its pinned SHA-256. It downloads the extension's WebAssembly assembler into `toolchain/wasm/`, checked
   the same way, and copies the licences to `toolchain/licenses/`.
3. **VS Code.** It packages the extension into `toolchain/vsix/` and installs it with the editor's
   `--install-extension`, into VS Code or VSCodium, also as a Flatpak; [1.2](#12-vs-code) says which editor it
   takes, and `CALCU_CODE` names another. Without an editor it skips this step and says how to fix it.
   `tools/install_vscode_extension.sh` does this step alone.

For work on Calc-U-Asm and the SDK together, `CUASM_DIR` names a Calc-U-Asm checkout whose `target/release/cuasm`
is copied instead of the pinned build, and `CUASM_WASM_DIR` its WebAssembly build. Never release with them.

It needs `sh`, `curl`, `git` and `python3`, on macOS or Linux; on Windows, WSL.

### 34 tools/check

```text
tools/check [sources] [templates] [includes] [wasm] [--dumps DIR ...]
```

Without a part named, it checks all four. It exits with status 1 on any failure.

| Part | Checks |
|---|---|
| `sources` | every ROM source reassembles to the image whose MD5 its header names, and that image is the dump, where the dump is found |
| `templates` | every template assembles with the includes, as the extension does |
| `includes` | `machines/*/include/` is Calc-U-Asm's built-in copy, and every name in it has its value in the ROM sources it covers |
| `wasm` | the extension's assembler writes the same files as `toolchain/bin/cuasm`; skipped without `node` |

It looks for the dump repositories (PC-1403-ROM, PC-1500-ROM, PC-1600-ROM) in this order: the folders of `--dumps`,
the folders in `$CALCU_ROM_DUMPS` (separated by `:`), beside the SDK, then in `../../sharp/*/` from the SDK. It says
which it didn't find.

It needs `python3` and `toolchain/` from `./install.sh`, and `node` for the `wasm` part.

### 35 Messages

Messages from the extension:

| Message | Cause |
|---|---|
| `Build: <file>: <n> error(s); see the Problems view` | the source doesn't assemble. On F5 no session starts; on Restart the session goes on with the old program |
| `<file> is for the PC-1500A; Calc-U-1403 debugs it on the PC-1403H, …` | the source's `.machine` names no model of this app |
| `Open the .asm file to debug in the editor first.` | F5 or a *Debug current file* configuration without a source in the editor |
| `Calc-U-1600 <version> is older than 1.0.0, which this extension needs: update the app.` | the app is too old |
| `Calc-U-1600 did not say its version: it is older than 1.0.0, …` | an app from before version 1.0.0 (Calc-U-1403: 0.2.0) |
| `Calc-U-1600 <version> reads presets of format <n>; the extension's presets and templates are format 2.` | the app and the extension come from different releases |
| `Not applied: <why>` | an edit was refused ([Edit and continue](#25-edit-and-continue)) |
| `… was made by an older Calc-U SDK and no longer works. Delete, then create the project again?` | an old launch configuration in `.vscode/launch.json` |
| `Open a folder first (File ▸ Open Folder…): the project is made in it.` | *Create Debug Project…* without a folder |
| `No task named "<name>"` | `buildTask` names no task |
| `cuasm-wasm not found (looked in …): run the SDK's ./install.sh` | a clone of the SDK without `toolchain/wasm/` |

Messages from the app, in the Debug Console or as an error:

| Message | Cause |
|---|---|
| `connect ECONNREFUSED 127.0.0.1:32168` | the app isn't running, or its debug server is off |
| `Calc-U-1600 already has a debugger attached. …` | another VS Code window has a session |
| `Load failed: <source> is for the PC-1500A; this is a PC-1500.` | the session's machine isn't one the source names |
| `No .entry: the debugger does not start it. Start it yourself:` | the source has no `.entry`; its `.usage` lines follow |
| `Stops once at <addr> (.breakpoint)` | the source's `.breakpoint` |
| `Labels moved by <n> from <name> (<file>:<line>) on: …` | an edit moved labels |
| `The machine was rebuilt; breakpoints re-applied.` | a preset or model switch in the app rebuilt the machine |
| `Disconnected from the app (Settings > Debugger).` | **Disconnect** in the app ended the session |

## Part IV: Explanation

### 36 What happens when you press F5

Three programs take part: VS Code with the extension, the assembler inside the extension, and the emulator. The
emulator does the debugging itself; the extension prepares the session and connects VS Code to it. The diagram
shows the order: the assembly happens before any connection, and the machine is set up before your breakpoints go
in.

```mermaid
%% pdf: scale=0.75
sequenceDiagram
    participant V as VS Code + extension
    participant A as cuasm (in the extension)
    participant E as Emulator (debug server)
    V->>A: assemble main.asm, in memory
    A-->>V: bytes and debug info, or errors
    V->>E: connect to 127.0.0.1:32140
    E-->>V: hello: version, preset format
    V->>E: attach: preset, program with its bytes
    E->>E: clean start, load at .org, type CALL
    V->>E: your breakpoints
    V->>E: configuration done
    E-->>V: stopped at .entry
```

1. **Which source, which machine.** F5 takes the `.asm` in the editor. Its `.machine` line says which models it runs
   on, and the project's presets say which of those the project is set up for
   ([Choose the machine a program runs on](#6-choose-the-machine-a-program-runs-on)).
2. **Assembly.** The extension runs Calc-U-Asm, compiled to WebAssembly, on the source and its includes, as the
   editors show them. An error stops here, before VS Code talks to the emulator.
3. **Connection.** VS Code opens the port of the app's debug server. The app says its version, and the extension
   warns when the app is older than it needs.
4. **Set-up.** The extension sends the configuration: the preset for the clean start, the memory modules, the
   program's bytes and debug info, and the folders of the ROM sources. The app builds the machine from the preset,
   writes the bytes at the program's address, binds the debug info to them, and picks the ROM sources by the MD5s
   of the ROMs it runs.
5. **Breakpoints.** VS Code sends your breakpoints. They are kept by the app, against the debug info's lines, so they
   hold whichever window you look at.
6. **Start.** The app types the program's `CALL` with a breakpoint at its entry. When the CPU gets there, the app
   reports a stop, and VS Code shows the yellow arrow.

From then on every step, every register and every byte you see comes from the app. The extension's part is the
editor: assembling, checking while you type, and sending edits into the machine.

### 37 Why a debug session writes no files

F5 assembles the program in memory and sends the bytes to the emulator with the request. Nothing lands on disk.

Files on disk would have to stay in step with the editor. A build that wrote `main.bin` would be stale the moment
you typed, and edit and continue would need to rebuild it on every save. With the bytes in the request, what the
machine runs is always what the editor shows, saved or not, and the project folder stays as clean as you left it.

Files are for the places that need them: a real calculator, or a ROM module that the emulator reads at power-on.
The build task writes them when you ask, and a ROM extension's preset names them, so its sessions do write
`main.bin` and `main.dbg.json`.

### 38 Why a key click gets lost between two steps

The calculators have no key buffer. The ROM reads the key matrix when it scans, and a key counts only if it is down
at that moment. In the emulator, a key you click is down while the mouse holds it, plus a short time of machine run
time (at least 60 ms on the PC-1403).

While the debugger holds the machine stopped, no machine time passes, but real time does. Between two single steps,
your click comes and goes before the ROM's next scan runs. So step **over** a call that waits for a key (**F10** on
`call WAIT_KEY_DISP`), then click: the machine runs until the call returns.

To follow the scan itself, hold the mouse button down on the key while you press **F11**.

### 39 Why a project keeps its files in one folder

The emulators can assemble a source themselves: drop an `.asm` on the app, or name it in a preset's `program:`. They
search the source's folder and their built-in includes, and nothing else. A project that needed another folder
would debug in VS Code and fail in the app.

Earlier SDKs had the settings `c1403.includeDirs` and `c1600.includeDirs` for more folders. They are gone: one rule
for VS Code and the app is easier to keep than a setting that works in one of them. The browser version of an
emulator has even less, the source and the built-in includes only, so a program for it is one file.

### 40 Why ROM addresses come from the include

The commented ROM sources are disassemblies that reassemble to the dumps byte for byte, so their addresses are right
by construction. The includes take their names from those sources and are checked against them by `tools/check`. An
address typed from a book or another source has no such check.

A name also carries more than its number. Hover it and you see the ROM's comment; press **F12** and you are in the
routine. On the PC-1500, `PC1500.inc` holds only the names whose addresses agree in all three ROM revisions, so a
program that uses it runs on every PC-1500. A `SHOWTEXT = 0x1D58` in your own source throws all of that away, and
nobody notices when the address is wrong for one revision.

### 41 Which files VS Code and the extension write

Installing the extension changes none of your VS Code settings and puts nothing into your projects. Files appear in a
project when you run a command that makes them. The diagram shows each action and the files it writes.

```mermaid
%% pdf: scale=0.75
flowchart LR
    I["Install the extension"] --> X["VS Code's extensions folder"]
    S["Change a setting"] --> U["settings.json,<br/>yours or the project's"]
    C["Create Debug Project…"] --> P["hello/: main.asm, .gitignore,<br/>.calcu/ for a ROM extension"]
    L["Add Configuration…"] --> J[".vscode/launch.json"]
    B["Build task"] --> O["main.bin, main.dbg.json"]
    F["F5 on a program"] --> N["no file"]
```

#### 41.1 Where VS Code keeps settings

VS Code reads a setting from three places. A later one wins over an earlier one:

1. **The default**, which the extension declares in its own `package.json`. `c1600.port` is 32168 without any file of
   yours saying so.
2. **Your user settings**, one `settings.json` for all projects.
3. **The workspace settings**, `.vscode/settings.json` in the folder you opened. They hold for that folder only, and
   go under version control with it if you like.

The Settings editor has a tab for each of the two files, **User** and **Workspace**. It writes a setting into the file
when you change it there, so a `settings.json` holds only what differs from the default. A workspace with several
folders keeps its settings in its `.code-workspace` file instead of `.vscode/settings.json`.

| System | User settings | Extensions folder |
|---|---|---|
| macOS | `~/Library/Application Support/Code/User/settings.json` | `~/.vscode/extensions/` |
| Linux | `~/.config/Code/User/settings.json` | `~/.vscode/extensions/` |
| Windows with WSL | `%APPDATA%\Code\User\settings.json`, on Windows | `~/.vscode-server/extensions/`, in WSL |

VSCodium has `VSCodium` in place of `Code`, and `~/.vscode-oss/extensions/`. A Flatpak keeps its files under
`~/.var/app/`. With a VS Code profile other than the default, the user settings are in `User/profiles/<id>/`. To open
the right file on any system, run **Preferences: Open User Settings (JSON)** from the Command Palette.

Not everything VS Code remembers is a setting. Your breakpoints, watch expressions and the configuration you chose
last are in a database in `User/workspaceStorage/`, one per folder you open. They never show up in the project.

#### 41.2 What a launch configuration is

A *launch configuration* is a named set of answers to the question "what does F5 start?": which debugger, which
machine, which program, how to build it. It's a JSON object, one entry in the `configurations` list of
`.vscode/launch.json`, in the folder you opened. This is the one VS Code writes for a PC-1600 source:

```json
{
    "type": "c1600",
    "request": "attach",
    "name": "Calc-U-1600: Debug current file on PC-1600 (cuasm)",
    "sdkVersion": "0.9.0",
    "currentFile": "pc1600"
}
```

`type` picks the debugger: VS Code hands every `c1403` and `c1600` configuration to Calc-U Debugger. `name` is what the
list in the **Run and Debug** view shows. With `request` set to `attach`, the debugger connects to an app that
already runs; it doesn't start one. `currentFile` says to assemble the `.asm` in the editor and debug it on that
model. Other keys say what to build and load
([Launch configurations](#28-launch-configurations)).

The configuration does nothing until you start it. The extension then builds the program, adds the port and the ROM
source folders from your settings, and sends the result to the app. It doesn't write them back into `launch.json`.

A setting and a launch configuration answer different questions. `c1600.port` says how your computer is set up, for
every session. A configuration describes one way to debug one project. Where both can give a value, as with `port`,
the configuration wins.

Calc-U Debugger works without a `launch.json`, because the extension makes the configuration itself, in memory, from
the source in the editor: that's **Debug current file**. For a printer, a disk or a BASIC program you don't need one
either: a preset beside the source does it ([Prepare the machine that F5
starts](#12-prepare-the-machine-that-f5-starts)). The list in the **Run and Debug** view offers these configurations
too.

**A `launch.json` changes what F5 does.** Once the file has a configuration, F5 starts the one selected in the **Run
and Debug** view, on the model or with the files it names, and no longer looks at the source's `.machine`. To go back,
delete `launch.json`, or choose the *Debug current file* entry for the model in that list.

#### 41.3 What the installation writes

Both routes of the [installation](#13-the-extension) end with VS Code unpacking the `.vsix`:

| File | Change |
|---|---|
| `calcu.calcu-debug-<version>/` in the extensions folder | added: the extension, with the assembler, the includes, the templates, the ROM sources and the clean-start presets (27 MB) |
| `extensions.json` in the extensions folder | modified: VS Code adds the extension to its list |

The commands, the key bindings, the defaults of the settings and the **cuasm** language come from the `package.json`
inside that folder. Your `settings.json`, `keybindings.json` and `launch.json` stay as they are.

Route B also writes into your clone of the SDK, in `toolchain/`, which git ignores:

| File | Holds |
|---|---|
| `toolchain/bin/cuasm` | the assembler for the terminal |
| `toolchain/wasm/` | the assembler for the extension: `cuasm_wasm.js`, `cuasm_wasm_bg.wasm`, `LICENSE`, `version.json` |
| `toolchain/licenses/cuasm.txt` | the assembler's licence |
| `toolchain/cuasm.pin`, `toolchain/cuasm-wasm.pin` | which versions are installed, so that the next run can skip them |
| `toolchain/vsix/` | the `.vsix` while `install.sh` installs it; empty afterwards |

`install.sh` doesn't touch your shell's start-up file: the `PATH` line in `~/.zshrc` or `~/.bashrc` is yours to add.

Uninstalling the extension removes its folder and its entry in `extensions.json`. Any `c1403.*` and `c1600.*` lines in
a `settings.json`, and every `launch.json`, stay until you delete them.

#### 41.4 What adding a launch configuration writes

**Run ▸ Add Configuration…** writes one file, `.vscode/launch.json` in the folder you opened:

- **Without a `launch.json`**, VS Code asks which debugger to use, then makes `.vscode/` and the file, with the
  configuration shown [above](#412-what-a-launch-configuration-is).
- **With a `launch.json`**, VS Code opens it and offers the entries in a list. Your choice goes into the editor, and
  into the file when you save it.

Nothing else is added. The new configuration does what F5 did before, fixed to one model: the one the source in the
editor names with `.machine`, or the app's first model if it names none. Change it for the two cases that need it
([A launch configuration](#123-rare-a-launch-configuration)).

The extension itself changes `launch.json` in one case only: when it finds configurations of an older SDK and you
answer its question with **Delete**. It removes those entries and leaves the others and your comments
([A launch configuration](#123-rare-a-launch-configuration)).

#### 41.5 What the other actions write

| Action | Files |
|---|---|
| *Create Debug Project…*, a program | added: `<project>/main.asm` and `<project>/.gitignore` |
| *Create Debug Project…*, a ROM extension | the same, and `<project>/.calcu/debug.pc1600` or `debug.pc1500a` |
| **cuasm: build current file** | `<name>.bin` and `<name>.dbg.json` beside the source, added or replaced |
| **F5** or **Restart** on a program | none ([Why a debug session writes no files](#37-why-a-debug-session-writes-no-files)) |
| **F5** or **Restart** with a preset that has a `debug:` block, as in a ROM extension | `<name>.bin` and `<name>.dbg.json`, as the build task |
| A launch configuration with `build` | `<name>.bin` and `<name>.dbg.json`, as the build task |
| A launch configuration with `buildTask` | whatever your task writes |
| Changing a setting in the Settings editor | your `settings.json`, or `.vscode/settings.json` on the **Workspace** tab |

The extension never writes a `tasks.json`: VS Code asks it for the build task each time.

## Appendices

### A Troubleshooting

| Problem | What to do |
|---|---|
| `connect ECONNREFUSED 127.0.0.1:32168` (or `:32140`) | No debug server: start the app and switch it on ([Switch on the emulator's debug server](#4-switch-on-the-emulators-debug-server)). Check that the app and `c1403.port` / `c1600.port` have the same port |
| `… is older than …, which this extension needs` | Old app: install the current one from [calc-u.org](https://calc-u.org) |
| F5 asks **Select debugger** | Normal on the first F5 of each source: choose *Calc-U-1403* for the PC-14xx, *Calc-U-1600* for the PC-1500 and PC-1600. If it offers other debuggers only, open the `.asm` in the editor first |
| F5 starts the wrong program or the wrong model | The folder has a `launch.json`: delete it, or choose a *Debug current file* entry in the **Run and Debug** view ([What a launch configuration is](#412-what-a-launch-configuration-is)) |
| `Build: main.asm: 1 error; see the Problems view` | The source doesn't assemble: fix the errors the Problems view lists |
| `<file> is for the PC-1500A; Calc-U-1403 debugs it on …` | Wrong answer to **Select debugger**: press **F5** again and choose the other app; check `.cpu` and `.machine` |
| After a change to `.machine`, the program runs on the old model and fails | The session keeps its machine: press **Shift+F5**, then **F5** ([Choose the machine](#6-choose-the-machine-a-program-runs-on)) |
| Breakpoints can't be set (grey dots) in an `.asm` | Another extension took `.asm` files: click the language in the status bar and choose **cuasm**, or set `"debug.allowBreakpointsEverywhere": true` |
| An `.include` isn't found | The file isn't beside the source: move it into the project's folder ([Keep a program in several files](#8-keep-a-program-in-several-files)) |
| A source gets no error marks at all | It names no `.cpu` or `.machine`: add them ([Machines](#19-machines)) |
| A key click on the calculator does nothing while stepping | The ROM didn't scan: step over the call that reads the key, then click ([Why a key click gets lost](#38-why-a-key-click-gets-lost-between-two-steps)) |
| Stepping into the ROM shows a short file named like `C00E.asm` | No ROM source covers that code: the extension disassembled it on the spot ([ROM sources](#31-rom-sources)) |
| `… was made by an older Calc-U SDK and no longer works. Delete, …?` | Old launch configuration: choose **Delete**, then make the project again; your `.asm` files stay |
| Two *Create Debug Project…* commands per app, or odd errors | An old *Calc-U-1403 Debugger* or *Calc-U-1600 Debugger* is installed: uninstall it, reload the window |
| The commands don't show up after installing | Window not reloaded: run **Developer: Reload Window** and check that the extension is enabled |
| `found no VS Code or VSCodium`, and the VS Code step is skipped | No editor command: install it ([VS Code](#12-vs-code)), open a new terminal, run `./install.sh` again; for an editor started otherwise, set `CALCU_CODE` |
| `cuasm: no release binary for …` | No binary for this system (e.g. an Intel Mac): install Rust from [rustup.rs](https://rustup.rs) and run `./install.sh` again |
| `… the download's SHA-256 is …, expected …: not installed` | Damaged download: run `./install.sh` again; if it repeats, [report it](https://github.com/tinue/Calc-U-SDK/issues) |
| `install.sh` says an app is *not found* | Fine for the debugger: it finds the app by its port, wherever it runs. For the Testkit, name it: `CALCU_APP_1403=~/Apps/Calc-U-1403.AppImage` |
| `Calc-U-1600 already has a debugger attached.` | Another session holds the app: stop it with **Shift+F5**, or **Disconnect** in the app's **Settings ▸ Debugger** |

### B Words used in this manual

| Word | Meaning |
|---|---|
| app, emulator | Calc-U-1403 or Calc-U-1600, the desktop program that emulates the calculator |
| clean start | the bundled preset that sets up a plain machine for **Debug current file** |
| debug server | the part of the app that VS Code talks to, on 127.0.0.1, port 32140 or 32168 |
| Debug current file | the configuration F5 uses without a `launch.json`: the `.asm` in the editor, on a model it names |
| edit and continue | an edit that goes into the running machine in place, without a restart |
| extension | Calc-U Debugger, the SDK's VS Code extension |
| far call | on the PC-1403 and PC-1600, a call that switches the ROM bank before it jumps |
| include | a file such as `PC1403.inc` that a program reads with `.include`: the ROM's routines and RAM by name |
| launch configuration | an entry in `.vscode/launch.json` that says what F5 starts and how |
| preset | a file that describes a machine: the model, its modules, its memory, and what to load at start |
| project preset | a preset of the project's own, in `.calcu/` or beside the source, that replaces the clean start |
| ROM extension | code in a ROM module on the 60-pin bus, which the calculator's ROM calls |
| ROM source | the commented disassembly of a ROM, which VS Code shows when you step into the ROM |
| session | the time from **F5** to **Shift+F5**, during which VS Code is attached to the app |
