# Calc-U Debugger Manual

<!-- version -->

Calc-U Debugger is a VS Code extension that debugs machine code for Sharp pocket computers in the Calc-U emulators.
You write the program in VS Code, press **F5**, and the program runs on an emulated calculator: breakpoints, single
steps, registers and memory, edits that go into the running machine, and a step into the ROM that opens the ROM's
commented source.

| Machine | CPU | Emulator |
|---|---|---|
| PC-1403H, PC-1403, PC-1401, PC-1402, PC-1421, PC-1460, PC-1360, PC-1475, PC-1350, PC-1350J, PC-1261 | SC61860 | Calc-U-1600 |
| PC-1500, PC-1500A | LH5801 | Calc-U-1600 |
| PC-1600 | Z80 (SC7852) and LH5803 | Calc-U-1600 |

Programs are in assembly language, or, for the PC-1600's Z80, in C ([Debug a C program](#111-debug-a-c-program)).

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
- Part II: VS Code for Calc-U users.
  [4 The VS Code window](#4-the-vs-code-window) ·
  [5 Find your way in VS Code](#5-find-your-way-in-vs-code) ·
  [6 Change a setting](#6-change-a-setting) ·
  [7 Where VS Code keeps settings](#7-where-vs-code-keeps-settings) ·
  [8 What a launch configuration is](#8-what-a-launch-configuration-is) ·
  [9 Which files each action writes](#9-which-files-each-action-writes)
- Part III: How-to guides.
  [10 Switch on the emulator's debug server](#10-switch-on-the-emulators-debug-server) ·
  [11 Start a new project](#11-start-a-new-project) ·
  [12 Choose the machine a program runs on](#12-choose-the-machine-a-program-runs-on) ·
  [13 Call ROM routines by name](#13-call-rom-routines-by-name) ·
  [14 Keep a program in several files](#14-keep-a-program-in-several-files) ·
  [15 Debug a ROM extension](#15-debug-a-rom-extension) ·
  [16 Debug a program you didn't write](#16-debug-a-program-you-didnt-write) ·
  [17 Debug a program that BASIC starts with arguments](#17-debug-a-program-that-basic-starts-with-arguments) ·
  [18 Prepare the machine that F5 starts](#18-prepare-the-machine-that-f5-starts) ·
  [19 Put the program on a real calculator](#19-put-the-program-on-a-real-calculator) ·
  [20 Assemble from a terminal](#20-assemble-from-a-terminal) ·
  [21 Add ROM sources of your own](#21-add-rom-sources-of-your-own) ·
  [22 Check the SDK](#22-check-the-sdk) ·
  [23 Update or uninstall](#23-update-or-uninstall)
- Part IV: Reference.
  [24 What the SDK contains](#24-what-the-sdk-contains) ·
  [25 Machines](#25-machines) ·
  [26 Keys and the Debug toolbar](#26-keys-and-the-debug-toolbar) ·
  [27 Commands](#27-commands) ·
  [28 Breakpoints](#28-breakpoints) ·
  [29 Registers and memory](#29-registers-and-memory) ·
  [30 Expressions and the Debug Console](#30-expressions-and-the-debug-console) ·
  [31 Edit and continue](#31-edit-and-continue) ·
  [32 The editor](#32-the-editor) ·
  [33 Settings](#33-settings) ·
  [34 Launch configurations](#34-launch-configurations) ·
  [35 Project presets](#35-project-presets) ·
  [36 Include files](#36-include-files) ·
  [37 ROM sources](#37-rom-sources) ·
  [38 Templates](#38-templates) ·
  [39 install.sh](#39-installsh) ·
  [40 tools/check](#40-toolscheck) ·
  [41 Messages](#41-messages)
- Part V: Explanation.
  [42 What happens when you press F5](#42-what-happens-when-you-press-f5) ·
  [43 Why a debug session writes no files](#43-why-a-debug-session-writes-no-files) ·
  [44 Why a key click gets lost between two steps](#44-why-a-key-click-gets-lost-between-two-steps) ·
  [45 Why a project keeps its files in one folder](#45-why-a-project-keeps-its-files-in-one-folder) ·
  [46 Why ROM addresses come from the include](#46-why-rom-addresses-come-from-the-include) ·
  [47 Why a C variable can be unavailable](#47-why-a-c-variable-can-be-unavailable)
- Appendices.
  [A Troubleshooting](#a-troubleshooting) ·
  [B Words used in this manual](#b-words-used-in-this-manual)

---

## Part I: Getting started

### 1 Install

Install three things, in this order: the emulator, VS Code, then the extension. The extension installs into VS Code
and talks to the emulator, so both come first.

This manual doesn't assume that you know VS Code. After the installation, the
[tutorial](#3-tutorial-hello-world-on-the-pc-1403h) explains every step the first time you need it. If something
doesn't work along the way, go to [Troubleshooting](#a-troubleshooting).

#### 1.1 The emulator

| You write for | Install | At least version |
|---|---|---|
| PC-1403H, PC-1403, PC-1401, PC-1402, PC-1360 | Calc-U-1600 | 1.1.0 |
| PC-1421, PC-1460, PC-1475, PC-1350, PC-1350J, PC-1261 | Calc-U-1600 | 1.2.0 |
| PC-1500, PC-1500A, PC-1600 | Calc-U-1600 | 1.1.0 |

Download the desktop app from [calc-u.org](https://calc-u.org) or the
[Calc-U releases page](https://github.com/tinue/Calc-U/releases). The browser version has no debug server.

| System | File | How to install |
|---|---|---|
| macOS (Apple silicon) | `Calc-U-1600-mac-aarch64.dmg` | open it and drag the app into **Applications** |
| Windows | `Calc-U-1600-windows-x86_64.exe` (`-arm64.exe` on ARM) | run the installer |
| Linux | `Calc-U-1600-linux-x86_64.AppImage` (`-aarch64` on ARM) | `chmod +x` it; keep it in `~/Applications` or on your `PATH` |

The app carries the calculators' ROMs: you never download or choose a ROM
file. Take the app and the SDK of the same release, because each carries a copy of the include files and a release's
two copies match.

#### 1.2 VS Code

VS Code is the editor you write the program in. Install
[Visual Studio Code](https://code.visualstudio.com), version 1.90 or later, or [VSCodium](https://vscodium.com), its
build without Microsoft's telemetry. The extension works the same in both. The menus and buttons in this manual are
those of VS Code 1.150 in English; other versions differ in small ways.

**The first start.** A new VS Code opens with a page titled **Welcome to VS Code** that asks you to sign in. You
don't need an account: choose **Continue without Signing In**. If it goes on to ask for a color theme or a keyboard
mapping, keep what is selected and choose **Continue**. Close the **Welcome** tab if one is open. On the right, a
**Chat** area offers GitHub Copilot and asks you to sign in again. The debugger doesn't use it: close it with the
**X** at its top right.

**On Windows**, the extension is supported through WSL only, the Linux system inside Windows. The emulator and
VS Code run on Windows, the extension and your projects in WSL:

1. If you don't have WSL yet, run `wsl --install` in PowerShell and restart the computer.
2. In VS Code, install Microsoft's **WSL** extension: click **Extensions** at the left edge, type `WSL` in the search
   field and click **Install**.
3. Let WSL reach the emulator. The extension connects to `127.0.0.1`, which by default is WSL itself and not
   Windows. On Windows 11 22H2 or later, put these lines into the file `.wslconfig` in your Windows user folder
   (`%UserProfile%\.wslconfig`; make the file if there is none):

   ```text
   [wsl2]
   networkingMode=mirrored
   ```

   Then run `wsl --shutdown` in PowerShell and open the WSL terminal again. Microsoft's
   [WSL networking page](https://learn.microsoft.com/en-us/windows/wsl/networking) has the details.
4. Always open your projects from a WSL terminal, with `code .` in the project's folder. The first time, VS Code
   installs its part for WSL. The lower left corner of the window then shows **WSL** and the name of your Linux.

To also drop an `.asm` file on the Windows app, keep the project on a Windows drive (`/mnt/c/…` in WSL): a folder in
WSL's own file system is a network path for Windows apps (`\\wsl.localhost\…`), and the emulators can't assemble a
source on a network path.

#### 1.3 The extension

There are two routes. Route A is one download, and it's all you need to write and debug programs.

| | Route A: release download | Route B: clone the SDK |
|---|---|---|
| You get | the extension, with Calc-U-Asm, the includes, the templates and the ROM sources inside | route A, plus `cuasm` on the command line and `tools/check` |
| Needs | VS Code or VSCodium | `git`, `curl`, `python3`, the editor's command; macOS or Linux (Windows: WSL) |

**Route A: download a release.**

1. Open the latest [Calc-U-SDK release](https://github.com/tinue/Calc-U-SDK/releases/latest).
2. Download `calcu-debug-<version>.vsix`. A `.vsix` file is a packed VS Code extension. Don't open or unpack it.
3. In VS Code, open the Extensions view: click **Extensions**, the icon with four squares at the left edge of the
   window, or choose **View ▸ Extensions** (`Cmd+Shift+X` on macOS, `Ctrl+Shift+X` on Windows and Linux). On Windows,
   do this in a window that is connected to WSL.
4. Click the button with three dots at the top right of the Extensions view, choose **Install from VSIX…**, and pick the file you
   downloaded. VS Code says *Completed installing extension.*, and **Calc-U Debugger** appears under **Installed**.

If you update an older version, also reload the window ([Run a command](#51-run-a-command-from-the-command-palette)
with **Developer: Reload Window**).

In a terminal, this does the same as steps 3 and 4. Put in the version you downloaded:

```sh
code --install-extension calcu-debug-1.1.0.vsix
```

`Calc-U-SDK-<version>.zip` on the same page holds the SDK's files without programs: the ROM sources and includes to
read and search, the Testkit and `install.sh`. You don't need it to debug.

**Route B: clone the SDK.** This is for readers who also want the assembler in the terminal, or who work on the SDK.

1. Install `git`, `curl` and `python3`. On Debian or Ubuntu: `sudo apt install git curl python3`. On macOS they
   come with the Xcode command-line tools: `xcode-select --install`.
2. Make sure that the terminal knows the editor's command. Try `code --version` in a new terminal
   (`codium --version` for VSCodium, `flatpak run com.vscodium.codium --version` for its Flatpak):
   - **macOS:** if the command isn't found, run **Shell Command: Install 'code' command in PATH** in VS Code
     ([Run a command](#51-run-a-command-from-the-command-palette)).
   - **Linux:** the VS Code and VSCodium packages put `code` or `codium` there; a Flatpak is found by its name. For
     an editor started some other way, name its command:
     `CALCU_CODE="flatpak run com.vscodium.codium" ./install.sh`.
   - **Windows:** with VS Code on Windows and its **WSL** extension, `code` works inside WSL.

   `install.sh` takes the first command it finds: `$CALCU_CODE`, `code`, `codium`, the Flatpak
   `com.visualstudio.code`, the Flatpak `com.vscodium.codium`.
3. Clone the SDK and run its installer:

   ```sh
   git clone https://github.com/tinue/Calc-U-SDK.git
   cd Calc-U-SDK
   ./install.sh
   ```

   `install.sh` reports the Calc-U app it finds, puts `cuasm` into `toolchain/bin/`, packages the extension and
   installs it into VS Code ([install.sh](#39-installsh) has the details).
4. Run **Developer: Reload Window** in VS Code.
5. To have `cuasm` in every terminal, add this line to `~/.zshrc` or `~/.bashrc`:

   ```sh
   export PATH="$HOME/Calc-U-SDK/toolchain/bin:$PATH"
   ```

**If you used an earlier version of the SDK**, the old **Calc-U-1403 Debugger** or **Calc-U-1600 Debugger** extension
may still be installed. It clashes with Calc-U Debugger: uninstall it. In the Extensions view, type `Calc-U` in the
search field, click the old extension and choose **Uninstall**. Or in a terminal:

```sh
code --uninstall-extension calcu1403.calcu1403-debug
code --uninstall-extension calcu1600.calcu1600-debug
```

#### 1.4 Check the installation

1. Open the Extensions view. Under **Installed** it lists **Calc-U Debugger**, and neither *Calc-U-1403 Debugger* nor
   *Calc-U-1600 Debugger*. If the entry is grey, the folder you have open isn't trusted
   ([Open a folder and trust it](#52-open-a-folder-and-trust-it)).
2. Choose **View ▸ Command Palette…** and type `Calc-U`. The list shows **Calc-U-1600: Create Debug
   Project…**. Press **Esc** to close it.
3. Route B only: `toolchain/bin/cuasm --version` prints the version, for example `cuasm 1.1.0`.

If one of these is different, go to [Troubleshooting](#a-troubleshooting).

### 2 Quick start

For readers who know VS Code. If you've never used it, skip this section and do the
[tutorial](#3-tutorial-hello-world-on-the-pc-1403h): it explains each step.

1. **Install** the emulator, VS Code and the extension ([Install](#1-install)).
2. **Switch on the debug server.** Start Calc-U-1600, open **Settings… ▸ Debugger** and turn
   **Debug server (DAP)** on.
3. **Open a folder** for your projects in VS Code: **File ▸ Open Folder…**. If VS Code shows *Restricted Mode*, click
   **Manage ▸ Trust**: without trust, the extension is off.
4. **Make a project.** Run **Calc-U-1600: Create Debug Project…** from the Command Palette (`Cmd+Shift+P` /
   `Ctrl+Shift+P`), choose **PC-1600 program** and type the name `hello`. VS Code opens `hello/main.asm`.
5. **Press F5.** The emulator starts a clean PC-1600, and VS Code stops at the program's first line, with a yellow
   arrow beside it.
6. **Press F5 again.** The calculator shows HELLO, WORLD! until you click a key on it.

### 3 Tutorial: HELLO, WORLD! on the PC-1403H

In this tutorial you make a small PC-1403H program and debug it. You step through it, follow a call into the ROM's
commented source, change the program while it runs, and read an assembly error. You need the extension and Calc-U-1600
installed ([Install](#1-install)), and no experience with VS Code.

Shortcuts are given for macOS first, then for Windows and Linux in parentheses. Every shortcut also has a menu entry
or a button. On a Mac keyboard, the keys **F5**, **F10** and **F11** may change the volume or show the desktop
instead: hold **fn** while you press them, or use the buttons this tutorial names
([The function keys on a Mac](#57-use-the-function-keys-on-a-mac)).

#### Step 1: Switch on the debug server

Start Calc-U-1600. Open **Settings…** (macOS: **Calc-U-1600 ▸ Settings…** or `Cmd+,`; Windows and Linux: **File ▸
Settings…**), go to **Debugger** and turn **Debug server (DAP)** on.

The **Status** line under the switch says *Listening on 127.0.0.1:32168*. VS Code talks to the emulator through this
server. Leave the emulator running.

#### Step 2: Open a folder for your projects

VS Code works on a folder, not on single files: it puts your projects into the folder you open, and it remembers your
breakpoints for it.

1. On macOS or Linux, start VS Code and choose **File ▸ Open Folder…**. On Linux, `Ctrl+K` and then `Ctrl+O` does the
   same.
2. In the file dialog, make a new, empty folder, for example `calcu-projects` in your home folder, and open it.

On Windows, make the folder in a WSL terminal and open it from there:

```sh
mkdir -p ~/calcu-projects
cd ~/calcu-projects
code .
```

The left side of the window now shows the **Explorer**, the list of files in the folder. It has one entry,
**calcu-projects**, and nothing below it.

**Trust the folder.** VS Code doesn't run anything in a folder it doesn't know, and that includes the debugger. It
shows a bar at the top, *Restricted Mode is intended for safe code browsing*, and a blue **Restricted Mode** at the
bottom left.

1. Click **Manage** in the bar, or **Restricted Mode** at the bottom left. A page titled **You are in Restricted
   Mode** opens.
2. Under **In a Trusted Folder**, click **Trust**. The title changes to **You trust this folder**.
3. Close the page with the **X** at its top right.

The bar and the blue **Restricted Mode** are gone. VS Code remembers this for the folder and everything in it. Some
versions ask at once instead: *Do you trust the authors of the files in this folder?* Answer **Yes, I trust the
authors**.

#### Step 3: Create the project

The extension's commands are in the **Command Palette**, a search field for everything VS Code can do.

1. Choose **View ▸ Command Palette…**, or press `Cmd+Shift+P` (`Ctrl+Shift+P`). A field opens at the top of the
   window, with a `>` in it and a list below. Leave the `>` there.
2. Type `calc create`. You don't have to type a command's whole name: parts of it are enough. The first entry in the
   list is **Calc-U-1600: Create Debug Project…**.
3. Press **Enter**. The field now asks *What are you going to write?*
4. Choose **PC-12xx, PC-13xx or PC-14xx program**. The field asks *For which model?*
5. Choose **PC-1403H**. The field asks for the name of the project.
6. Type `hello` and press **Enter**.

If the list says *No matching commands*, the folder isn't trusted yet: go back to step 2.

The command made your first assembly source, `main.asm`, and opened it in the middle of the window, the *editor*. A
message at the bottom right says *Created hello/ with main.asm. Press F5 to debug it.*

Look at the Explorer on the left. If you don't see it, click the top icon at the left edge, or choose **View ▸
Explorer** (`Cmd+Shift+E` / `Ctrl+Shift+E`). It shows the new folder with two files:

```text
hello/
  .gitignore    the build outputs: *.bin, *.tap, *.dbg.json, *.lst
  main.asm      the program
```

Click a file in the Explorer to open it. `main.asm` starts with comment lines. Then come the lines that name the
program's CPU, its machine and its include file:

```asm
          .cpu     sc61860
          .machine pc1403h
          .include "SC61860.inc"

          .org     PROG_START
          .entry   START
          .usage   "CALL &{START}"
```

#### Step 4: Start the program

1. Click into the text of `main.asm`. VS Code debugs the file you are in.
2. Press **F5**, or choose **Run ▸ Start Debugging**.

The emulator sets up a clean PC-1403H in RUN mode, loads the program at &8030 and types `CALL &8030`. VS Code stops
before the program's first instruction. Four things in the window have changed:

- **The yellow arrow** stands left of the line `START:    clear_screen`, and the line is yellow. It marks the
  line that runs *next*.
- **The Debug toolbar** is a small row of buttons above the text. Hold the mouse over a button to see its name and
  its key.
- **The Debug Console** has opened below the text. It shows what the debugger reports, such as *Loaded main.asm at
  8030-8050; start with CALL &8030*.
- **The bar at the bottom** of the window has changed its color, for as long as you debug.

To see the registers, open the **Run and Debug** view: click the icon with a triangle and a bug at the left edge, or
choose **View ▸ Run** (`Cmd+Shift+D` / `Ctrl+Shift+D`). It replaces the Explorer, and **Variables ▸ Registers** shows
`A`, `B`, `I` and the others with their values.

Without a session, this view has a blue button **Run and Debug**. It does the same as **F5**.

If you see `connect ECONNREFUSED 127.0.0.1:32168` instead, the emulator isn't running or its debug server is off: go
back to step 1.

#### Step 5: Step through the program

Click **Step Over** in the Debug toolbar, or press **F10**. The button shows an arrow that jumps over a dot. The
yellow arrow moves down one line, to `show_text`. Watch **Variables**: the registers that the line changed are
highlighted.

`clear_screen` and `show_text` are *macros*: each stands for several instructions, which `SC61860.inc` defines for
every model. Press **F12** with the cursor in `show_text` to see them, then go back to `main.asm`.

Hold the mouse over the word `TEXT` in the line of the arrow. VS Code shows its address, `0x8044`, where the text
begins.

#### Step 6: Step into the ROM

Click **Step Into**, the arrow that points down to a dot, or press **F11**. The button with the same arrow in a circle
is a different one, *Step Into (Verbose)*.

`show_text` calls the ROM. VS Code opens the ROM's commented source, `PC1403-BANK09.asm`, at the routine `PROMPT_LCD`. The comment above the
routine says what it does and which registers it changes. The PC-1403H calls it through a far call that switches the
ROM bank; Step Into goes through that switching and stops in the routine itself.

Click **Step Out**, the arrow that points up, or press **Shift+F11**. The routine runs to its end, and the arrow is
back in `main.asm`, on the line `wait_key`. The calculator's display is still empty. The next routine switches it
on.

#### Step 7: Set a breakpoint and run

A breakpoint is a line where the program stops. Click in the empty space left of the line number of `rtn`, line 43. A
red dot appears.

Click **Continue**, the first button of the Debug toolbar, or press **F5**. During a session, **F5** means *run on*.

The machine runs `wait_key`, which waits for a key, and the calculator's display shows HELLO, WORLD!. Go to
the emulator's window and click a key on the calculator, for example **ENTER**. The call returns, and the machine
stops at your breakpoint on `rtn`. Continue again: the program returns to BASIC.

[Why a key click gets lost between two steps](#44-why-a-key-click-gets-lost-between-two-steps) explains why you step
over a call that waits for a key instead of stepping into it.

#### Step 8: Change the program while it runs

Click **Restart** in the Debug toolbar, the green circular arrow, or press `Cmd+Shift+F5` (`Ctrl+Shift+F5`). The
machine starts clean, and VS Code stops at `START` again.

1. Go to the line `TEXT:     .db  "HELLO, WORLD!"`, at the end of the file, and double-click the word `WORLD`. Type
   `SHARP`. A dot replaces the **X** in the tab `main.asm` above the text: the file has changes that aren't saved.
2. Save the file: **File ▸ Save**, or `Cmd+S` (`Ctrl+S`).

The bar at the bottom says *Applied main.asm* for a few seconds: the new bytes are in the machine, and the registers
and RAM are as they were. Continue with **F5**. The calculator shows HELLO, SHARP!. Click a key on it: the machine
stops at the breakpoint on `rtn` again. Press **F5** to let the program end.

The new text has as many letters as the old one, so no label moves. A longer text moves `TEXTEND`, and the Debug
Console warns about it ([Edit and continue](#31-edit-and-continue)).

#### Step 9: Read an error

1. End the session: click **Disconnect**, the red plug in the Debug toolbar, or press **Shift+F5**. The toolbar
   disappears.
2. Double-click `wait_key`, type `wait_kye` and save the file.

A red line appears under `wait_kye`, and the bar at the bottom left counts one error. Click that count, or choose
**View ▸ Problems** (`Cmd+Shift+M` / `Ctrl+Shift+M`). The **Problems** view opens below the text and lists the error:

```text
unknown instruction `wait_kye` for cpu sc61860  cuasm  [Ln 42, Col 11]
```

`Ln 42` is the line. Click the entry, and the cursor goes there.

3. Press **F5**. VS Code says *Build: main.asm: 1 error; see the Problems view* and starts no session.
4. Change the name back and save. The list is empty again, and **F5** works.

#### Next steps

- To get around in VS Code, see [The VS Code window](#4-the-vs-code-window) and
  [Find your way in VS Code](#5-find-your-way-in-vs-code).
- To write a program of your own, see [Start a new project](#11-start-a-new-project) and
  [Call ROM routines by name](#13-call-rom-routines-by-name).
- To run a program on another model, see
  [Choose the machine a program runs on](#12-choose-the-machine-a-program-runs-on).
- To test the program automatically, see the
  [Calc-U Testkit Manual](https://github.com/tinue/Calc-U-SDK/blob/main/docs/testkit/manual.md).

## Part II: VS Code for Calc-U users

### 4 The VS Code window

The picture shows the window during a debug session. The numbers are those of the table below it.

![The VS Code window during a debug session, its eight areas numbered](img/vscode-window.svg)

| No. | Area | Holds |
|---|---|---|
| 1 | Menu bar | the menus; on macOS they are at the top of the screen |
| 2 | Activity Bar | one icon per view; a click shows that view in the Side Bar, a second click hides the Side Bar |
| 3 | Side Bar | the view you chose: Explorer, Search, Run and Debug or Extensions |
| 4 | Editor | the open files, one tab each; a dot in the tab means unsaved changes |
| 5 | Debug toolbar | the buttons that run and step the program; only during a session |
| 6 | Panel | Problems, Output, Debug Console and Terminal, as tabs |
| 7 | Secondary Side Bar | the Chat, which the debugger doesn't use |
| 8 | Status Bar | errors and warnings, short messages, the cursor's line, the file's language (**cuasm**) |

Messages appear at the bottom right and go away after a while. The bell at the right end of the Status Bar shows them
again.

#### 4.1 The views

| View | Menu | macOS | Windows, Linux |
|---|---|---|---|
| Explorer | **View ▸ Explorer** | `Cmd+Shift+E` | `Ctrl+Shift+E` |
| Run and Debug | **View ▸ Run** | `Cmd+Shift+D` | `Ctrl+Shift+D` |
| Extensions | **View ▸ Extensions** | `Cmd+Shift+X` | `Ctrl+Shift+X` |
| Problems | **View ▸ Problems** | `Cmd+Shift+M` | `Ctrl+Shift+M` |
| Debug Console | **View ▸ Debug Console** | `Cmd+Shift+Y` | `Ctrl+Shift+Y` |
| Terminal | **View ▸ Terminal** | ``Ctrl+` `` | ``Ctrl+` `` |

The shortcuts are those of a US keyboard. On other keyboards some of them differ, above all the Terminal's: the menu
shows the one that works on yours.

- **Explorer** lists the files and folders of the folder you opened.
- **Extensions** lists the installed extensions and searches for new ones.
- **Problems** lists the errors and warnings of your sources. A click on an entry goes to its line.
- **Debug Console** shows what the debugger and the emulator report. The line at its bottom takes expressions and
  `asm` commands ([Expressions and the Debug Console](#30-expressions-and-the-debug-console)).
- **Terminal** is a shell inside the window, in the folder you opened.

#### 4.2 The Run and Debug view

| Part | Shows |
|---|---|
| **Run and Debug** button | without a session and without a `launch.json`: starts the file in the editor, as **F5** does |
| Configuration list and green triangle, at the top | during a session, or when there is a `launch.json`: the configuration that **F5** starts |
| **Variables** | the CPU's registers, flags and banks ([Registers and memory](#29-registers-and-memory)) |
| **Watch** | expressions you add with **+**, worked out at every stop |
| **Call Stack** | the current instruction and the ones before it |
| **Breakpoints** | all breakpoints, each with a box that switches it on and off |

The bug icon at the left of the Status Bar also names the configuration that **F5** starts, if there is one.

### 5 Find your way in VS Code

#### 5.1 Run a command from the Command Palette

The Command Palette runs every command by its name.

1. Choose **View ▸ Command Palette…**, or press `Cmd+Shift+P` (`Ctrl+Shift+P`).
2. After the `>`, type a part of the command's name, such as `calc-u` or `reload`. Capitals don't matter.
3. Press **Enter** to run the first entry, or click another one. **Esc** closes the palette.

These commands come up in this manual:

| Command | Does |
|---|---|
| **Calc-U-1600: …** | the extension's commands ([Commands](#27-commands)) |
| **Developer: Reload Window** | starts the window and its extensions again; your files stay open |
| **Debug: Select and Start Debugging** | lists everything you can start |
| **Preferences: Open User Settings (JSON)** | opens your `settings.json` |
| **Preferences: Open Workspace Settings (JSON)** | opens the folder's `.vscode/settings.json` |

#### 5.2 Open a folder and trust it

1. Choose **File ▸ Open Folder…**. The window now shows this folder, in place of the one before. To keep both, choose
   **File ▸ New Window** first. On Windows, type `code .` in the folder in a WSL terminal.
2. If a bar at the top says *Restricted Mode is intended for safe code browsing*, click **Manage**, then **Trust**.
   If VS Code asks *Do you trust the authors of the files in this folder?*, answer **Yes, I trust the authors**.

Trust a folder only if you know where its files come from. In a folder you don't trust, VS Code switches off Calc-U
Debugger and all debugging: the extension is grey in the Extensions view, its commands are missing, and **F5** asks
for trust instead of starting. Trust holds for the folders inside as well, so it's enough to trust the one that holds
your projects. To change your answer later, run **Workspaces: Manage Workspace Trust** from the Command Palette.

VS Code calls the open folder the *workspace*. A workspace can also hold several folders (**File ▸ Add Folder to
Workspace…**). You don't need that for this extension.

#### 5.3 Edit and save a file

- **Open a file:** click it in the Explorer. For a file outside the folder, choose **File ▸ Open…** (macOS) or
  **File ▸ Open File…** (Windows, Linux).
- **Make a file:** right-click the folder in the Explorer, choose **New File…** and type the name, such as
  `screen.asm`.
- **Save:** **File ▸ Save**, or `Cmd+S` (`Ctrl+S`). A dot in the tab means that the file isn't saved yet. With **File
  ▸ Auto Save**, VS Code saves by itself.
- **Undo:** **Edit ▸ Undo**, or `Cmd+Z` (`Ctrl+Z`).

**F5** assembles what the editor shows, saved or not. During a session, saving is what sends an edit to the machine
([Edit and continue](#31-edit-and-continue)).

#### 5.4 Check, switch off or remove an extension

1. Open the Extensions view and type `@installed calc-u` in its search field.
2. Click **Calc-U Debugger**. Its page opens, with the buttons **Disable** (or **Enable**) and **Uninstall**, and the
   version under **Installation**.
3. If the entry is grey with a shield, the folder isn't trusted
   ([Open a folder and trust it](#52-open-a-folder-and-trust-it)).

#### 5.5 Start and stop a debug session

1. Click into the `.asm` file.
2. Press **F5**, choose **Run ▸ Start Debugging**, or click **Run and Debug** in the view of that name.
3. If VS Code asks **Select debugger**, choose **Calc-U-1600**. It asks only when another extension debugs this kind
   of file too, for example a `.c` file.
4. To end the session, click **Disconnect** in the Debug toolbar, or press **Shift+F5**. The menu calls it **Run ▸
   Stop Debugging**.

To choose what to start from a list, run **Debug: Select and Start Debugging** from the Command Palette, then choose
**Calc-U-1600…**.

#### 5.6 Open a terminal

Choose **Terminal ▸ New Terminal**. A shell opens in the Panel, in the folder you opened. The trash can in the
Panel's corner ends it. You only need a terminal for `cuasm`, `sde` and `install.sh`.

#### 5.7 Use the function keys on a Mac

Many Mac keyboards use the top row for volume and brightness. To send **F5**, **F10** or **F11** to VS Code, hold
**fn** as well.

macOS may keep **F11** for itself and show the desktop. Then use the button **Step Into** or **Run ▸ Step Into**, or
free the key: open **System Settings ▸ Keyboard ▸ Keyboard Shortcuts… ▸ Mission Control** and switch off **Show
Desktop**.

Every key of the debugger has a button in the Debug toolbar or an entry in the **Run** menu
([Keys and the Debug toolbar](#26-keys-and-the-debug-toolbar)).

### 6 Change a setting

The extension works without any change to the settings. [Settings](#33-settings) lists what you can change. The example
here sets the port of the app's debug server.

#### 6.1 Choose User or Workspace

| Tab | Holds for | Use it for |
|---|---|---|
| **User** | every folder you open | anything about your computer, such as the port |
| **Workspace** | the folder that is open now | something only this project needs |

If both set the same thing, **Workspace** wins. When in doubt, choose **User**. In a window that is connected to WSL,
there is a third tab, **Remote**, for everything you open in that Linux.

#### 6.2 In the Settings editor

1. Open the settings: on macOS **Code ▸ Preferences ▸ Settings** or `Cmd+,`; on Windows and Linux **File ▸
   Preferences ▸ Settings** or `Ctrl+,`.
2. Type `c1600` in the search field. The list shows the extension's settings.
3. Click **User** or **Workspace** under the search field.
4. Type the new value under **C1600: Port**. There is no save button: the setting holds at once. A colored line at
   its left marks a setting you changed.
5. Close the settings with the **X** at their top right, or press **Esc**.

To go back to the default, click the gear beside the setting and choose **Reset Setting**.

For a list, such as `c1600.romSources`, the Settings editor may show the link **Edit in settings.json** instead of a
field. It opens the file.

#### 6.3 In settings.json

The Settings editor writes into a text file, which you can also edit yourself.

1. Run **Preferences: Open User Settings (JSON)** from the Command Palette, or **Preferences: Open Workspace Settings
   (JSON)** for the folder's own file.
2. Put the setting between the outer braces. Names and texts go in double quotes, and a comma separates two settings:

   ```json
   {
       "c1600.port": 32141,
       "c1600.romSources": ["~/my-rom-sources"]
   }
   ```

3. Save the file. The settings hold at once.

VS Code shows grey text for a setting that nothing uses, and a yellow line under a value that isn't allowed. Hold the
mouse over it to see why.

### 7 Where VS Code keeps settings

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
last are in a database in `User/workspaceStorage/`, one per folder you open. They never show up in the project. The
folders you trust are in `~/.vscode-shared/`.

### 8 What a launch configuration is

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

`type` picks the debugger: VS Code hands every `c1600` configuration to Calc-U Debugger. `name` is what the
list in the **Run and Debug** view shows. With `request` set to `attach`, the debugger connects to an app that
already runs; it doesn't start one. `currentFile` says to assemble the `.asm` in the editor and debug it on that
model. Other keys say what to build and load
([Launch configurations](#34-launch-configurations)).

The configuration does nothing until you start it. The extension then builds the program, adds the port and the ROM
source folders from your settings, and sends the result to the app. It doesn't write them back into `launch.json`.

A setting and a launch configuration answer different questions. `c1600.port` says how your computer is set up, for
every session. A configuration describes one way to debug one project. Where both can give a value, as with `port`,
the configuration wins.

Calc-U Debugger works without a `launch.json`, because the extension makes the configuration itself, in memory, from
the source in the editor: that's **Debug current file**. For a printer, a disk or a BASIC program you don't need one
either: a preset beside the source does it ([Prepare the machine that F5
starts](#18-prepare-the-machine-that-f5-starts)).

**A `launch.json` changes what F5 does.** Once the file has a configuration, F5 starts the one selected in the **Run
and Debug** view, on the model or with the files it names, and no longer looks at the source's `.machine`. To go back,
delete `launch.json`. To start the source in the editor only once, choose **Calc-U-1600…** in that
list, then the *Debug current file* entry for the model.

A `"launch"` block in your user `settings.json` does the same for every folder that has no `launch.json` of its own. VS
Code marks its entries with *(user settings)*.

### 9 Which files each action writes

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

#### 9.1 What the installation writes

Both routes of the [installation](#13-the-extension) end with VS Code unpacking the `.vsix`:

| File | Change |
|---|---|
| `calcu.calcu-debug-<version>/` in the extensions folder | added: the extension, with the assembler, the includes, the templates, the ROM sources and the clean-start presets (31 MB) |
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

Uninstalling the extension removes its folder and its entry in `extensions.json`. Any `c1600.*` lines in
a `settings.json`, and every `launch.json`, stay until you delete them.

#### 9.2 What adding a launch configuration writes

**Run ▸ Add Configuration…** writes one file, `.vscode/launch.json` in the folder you opened:

- **Without a `launch.json`**, VS Code makes `.vscode/` and the file, with the
  configuration shown [above](#8-what-a-launch-configuration-is).
- **With a `launch.json`**, VS Code opens it and offers the entries in a list: *Calc-U-1600: debug the current file*,
  *Calc-U-1600: debug a C program (SDCC)* and *Calc-U-1600: debug the ROM's reset*. Your choice goes into the editor,
  and into the file when you save it.

Nothing else is added. The new configuration does what F5 did before, fixed to one model: the one the source in the
editor names with `.machine`, or the app's first model if it names none. Change it for the two cases that need it
([A launch configuration](#183-rare-a-launch-configuration)).

The extension itself changes `launch.json` in one case only: when it finds configurations of an older SDK and you
answer its question with **Delete**. It removes those entries where they are, and leaves the others and your comments
([A launch configuration](#183-rare-a-launch-configuration)): in the folder's `launch.json`, in the `.code-workspace`
file, or in the `"launch"` block of your user settings. The question names the last two places after the entry.

#### 9.3 What the other actions write

| Action | Files |
|---|---|
| *Create Debug Project…*, a program | added: `<project>/main.asm` and `<project>/.gitignore` |
| *Create Debug Project…*, a ROM extension | the same, and `<project>/.calcu/debug.pc1600` or `debug.pc1500a` |
| **cuasm: build current file** | `<name>.bin` and `<name>.dbg.json` beside the source, added or replaced |
| **F5** or **Restart** on a program | none ([Why a debug session writes no files](#43-why-a-debug-session-writes-no-files)) |
| **F5** or **Restart** with a preset that has a `debug:` block, as in a ROM extension | `<name>.bin` and `<name>.dbg.json`, as the build task |
| A launch configuration with `build` | `<name>.bin` and `<name>.dbg.json`, as the build task |
| A launch configuration with `buildTask` | whatever your task writes |
| Changing a setting in the Settings editor | your `settings.json`, or `.vscode/settings.json` on the **Workspace** tab |

The extension never writes a `tasks.json`: VS Code asks it for the build task each time.

## Part III: How-to guides

### 10 Switch on the emulator's debug server

VS Code talks to the emulator over a network port on your own computer. The emulator listens only while its debug
server is on.

1. Start Calc-U-1600. The model it shows doesn't matter: the debugger sets up the machine it needs.
2. Open **Settings…**: on macOS **Calc-U-1600 ▸ Settings…** or `Cmd+,`; on Windows and Linux **File ▸ Settings…**.
3. On the **Debugger** page, turn **Debug server (DAP)** on.
4. Leave **Port** at its default, 32168.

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
VS Code's setting `c1600.port` ([Settings](#33-settings)).

### 11 Start a new project

1. Open the folder you keep your projects in (**File ▸ Open Folder…**), and trust it if VS Code shows *Restricted
   Mode* ([Open a folder and trust it](#52-open-a-folder-and-trust-it)). The project becomes a folder inside it.
2. Run **Calc-U-1600: Create Debug Project…** from the Command Palette ([Run a command](#51-run-a-command-from-the-command-palette)).
3. Choose what you write. [Templates](#38-templates) lists the choices. For **PC-12xx, PC-13xx or PC-14xx program**,
   VS Code asks for the model next. You can change it later in the `.machine` line.
4. Type the project's name. It may hold letters, digits, `_`, `.` and `-`. If the workspace has several folders,
   VS Code first asks which one to put the project in.

The project has `main.asm` and a `.gitignore`; a ROM extension also gets its machine in `.calcu/`. There is no
`launch.json`, no `tasks.json` and no copy of the include file: F5 works on the `.asm` in the editor, and the
extension finds the SDK's includes.

Rename `main.asm` as you like. In a ROM extension, rename it in `.calcu/debug.*` too, where the preset names
`../main.bin` and `../main.dbg.json`.

The project folder doesn't depend on where the SDK is. Put it under version control as it is.

#### 11.1 Debug a C program

The debugger takes C programs for the PC-1600 that are compiled with [SDCC](https://sdcc.sourceforge.net) and built by
a Makefile on [pc1600-sdk](https://github.com/spellbound42/pc1600-sdk), a C library for the PC-1600. It runs on macOS and
Linux. The tested version of SDCC is 4.6.0.

1. Install SDCC and `make`. On macOS, `brew install sdcc` installs SDCC, and Apple's command line tools have `make`.
2. Clone pc1600-sdk into a folder without spaces in its path.
3. If you start a new program, run **Calc-U-1600: Create Debug Project…** and choose **PC-1600 program in C**. The
   first time, VS Code asks for the folder of pc1600-sdk and remembers it in the setting `c1600.pc1600SdkPath`.
   If you have a program already, open its folder.
4. Open one of the program's `.c` files and press **F5**. If the Makefile links several programs, choose one.

The program stops in `main`. Breakpoints, steps, **Variables** and **Watch** now work in C: a struct, an array or a
pointer unfolds, and the **Call Stack** shows the C functions. Double-click a variable to change it.

After an edit, press **Restart** (`Cmd+Shift+F5` / `Ctrl+Shift+F5`). It saves the project's files, builds again and
starts the program from the beginning. SDCC's errors show in the Problems view, and the session goes on with the old
program.

If a variable shows `<not available here>`, step to the next line, or see [Why a C variable can be
unavailable](#47-why-a-c-variable-can-be-unavailable).

If the program needs a memory module or a disk, put a preset into the Makefile's folder: `.calcu/debug.pc1600`, or one
with the program's name, such as `FBD.pc1600` ([A preset beside the source](#182-advanced-a-preset-beside-the-source)).
A program at 8000H to BFFFH needs one with a memory module in slot 1, for example `slot-1: { name: CE-161 }`. The
debugger takes such a program to be in bank 0, the extension memory S0. If it's in another bank, name that one as
`bank` in the `program` block of a launch configuration ([Launch configurations](#34-launch-configurations)).

To debug the same code that runs on the real calculator, set `c1600.cBuild` to `shipping` ([Settings](#33-settings)).

### 12 Choose the machine a program runs on

The source's `.machine` line names the models the program runs on. F5 offers those models, and only those:

```asm
          .machine pc1500, pc1500a     ; F5 asks: PC-1500A or PC-1500
          .machine pc1403              ; F5 starts on the PC-1403 at once
```

1. Put the models into `.machine`. The names are in [Machines](#25-machines). A program for one of several SC61860
   models gets the start address of each from `SC61860.inc`
   ([Write one program for several SC61860 models](#121-write-one-program-for-several-sc61860-models)).
2. Press **F5**. With one model, the session starts at once. With several, VS Code asks which one, unless the project
   has a preset for exactly one of them ([Project presets](#35-project-presets)).

To choose among these models yourself, also where a project preset or a `launch.json` decides for **F5**, run
**Debug: Select and Start Debugging** from the Command Palette, choose **Calc-U-1600…**, then the
entry for the model, for example *Calc-U-1600: Debug current file on PC-1401 (cuasm)*. This list has only the models
in `.machine` too. To run the program on another model, add it to `.machine` first. A source without `.machine` gets
every model with the CPU its `.cpu` names.

A session keeps the machine it started on until you stop it with **Shift+F5**, even after the program has ended.
**Restart** in the Debug toolbar loads the program on that machine again, whatever
`.machine` now says. After you change `.machine`, stop the session, then press **F5**.

If the program needs a memory module, name it in the source: `.mem ce155` puts a CE-155 into the PC-1500's slot,
`.mem1` and `.mem2` fill slots 1 and 2 of the PC-1600, and of the PC-1360 and the PC-1475 (their RAM cards: `.mem1 card8k`), `.mem1` the one slot of the PC-1460
and the PC-1350. The debugger
plugs the module in before the machine starts. Where a directive lists several modules (`.mem ce163f, ce1638`), it
plugs in the first.

#### 12.1 Write one program for several SC61860 models

The PC-12xx, PC-13xx and PC-14xx models differ in where a program goes and in the names of their ROM routines.
`SC61860.inc` has both for every model:

```asm
          .cpu     sc61860
          .machine pc1403h, pc1360
          .include "SC61860.inc"
          .org     PROG_START
          .entry   START
START:    clear_screen
          show_text TEXT, TEXTEND-TEXT
          wait_key
          rtn
TEXT:     .db  "HELLO, WORLD!"
TEXTEND:
```

1. Include `SC61860.inc` below `.machine`, and below `.mem1` if the program needs a RAM card.
2. Start the program at `PROG_START`.
3. For the display and the keyboard, use the macros. [SC61860.inc](#361-sc61860inc) describes them.
4. Press **F5** and choose a model. The extension assembles the program for that model.
5. To use a ROM routine that only some models have, put the call into a condition: `.if machine(pc1403h)`.

The addresses differ, so each model needs its own assembly. In a terminal, choose the model with
`cuasm --machine pc1360 hello.asm`. **Run Build Task** has no such choice: leave one model in `.machine` for it.

### 13 Call ROM routines by name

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
[Include files](#36-include-files) lists the files per machine.

### 14 Keep a program in several files

Put every file of the project into its one folder, beside the main source, and read the others with `.include`:

```asm
          .include "PC1403.inc"     ; the SDK's include
          .include "screen.asm"     ; a file of the project, in the same folder
```

- Spell the file name as the file is named, capitals included. On macOS the disk finds `Defs.inc` for `defs.inc`,
  but VS Code's unsaved changes and its error marks don't.
- Don't use subfolders. The extension searches the source's folder and the SDK's includes, and no other folder
  ([Why a project keeps its files in one folder](#45-why-a-project-keeps-its-files-in-one-folder)).
- A file of your own with the name of an SDK include wins over the SDK's.

Errors in an included file show in the Problems view, and **F12** and **Find All References** work across the files.

### 15 Debug a ROM extension

A ROM extension is code in a ROM module on the 60-pin bus, which the calculator's ROM calls. The project's preset in
`.calcu/` describes the machine with your ROM plugged in. F5 builds `main.bin` and `main.dbg.json` beside the
source, plugs `main.bin` into the bus and powers the machine on.

1. Create the project with **PC-1600 ROM extension** or **PC-1500 ROM extension** ([Start a new
   project](#11-start-a-new-project)).
2. Set a breakpoint where you want to stop. The program has no first line to stop at: the ROM calls it.
   - PC-1600: in `MODRESET`, which the ROM's module scan calls at power-on. The preset's `boot: debug` runs the
     power-on under the debugger, so the breakpoint holds.
   - PC-1500: on `RENUM`. The preset loads a sample BASIC program and types `RENUM 100,,10` once the machine is up.
3. Press **F5**.

Edits don't go into the running machine here: the ROM is a file the machine reads at power-on. After a change, press
**Restart** (`Cmd+Shift+F5` / `Ctrl+Shift+F5`), which builds the ROM again and powers on.

The `debug:` block of `.calcu/debug.*` says what happens after power-on. [Project presets](#35-project-presets) and
the [Calc-U-1600 help, chapter Debugger](https://github.com/tinue/Calc-U/blob/main/products/calc-u-1600/help/07-debugger.md)
describe its keys.

### 16 Debug a program you didn't write

1. If the source was written for another assembler (sc61, sdas, TASM, zasm), convert it to Calc-U-Asm's syntax:

   ```sh
   cuasm convert --from zasm their.asm -o their-cuasm.asm
   ```

2. Add `.cpu` and `.machine` lines at the top if they are missing ([Machines](#25-machines)).
3. Check that the program's `.org` lies in memory that the clean start keeps free. [Machines](#25-machines) lists it
   per model.
4. If it needs a memory module, add `.mem`, `.mem1` or `.mem2` ([Choose the machine a program runs
   on](#12-choose-the-machine-a-program-runs-on)).
5. Press **F5**.

If the program needs more than that, such as a printer, a disk or BASIC lines, give it a preset of its own,
`their.pc1600` beside `their.asm` ([A preset beside the source](#182-advanced-a-preset-beside-the-source)). For a ROM
module, start from a ROM extension project ([Debug a ROM extension](#15-debug-a-rom-extension)).

### 17 Debug a program that BASIC starts with arguments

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

### 18 Prepare the machine that F5 starts

Every session starts on a machine set up from scratch. Most programs need nothing from you for that: the source says
it all. A printer, a floppy disk or a BASIC program in memory needs one more file, a preset beside the source. You
press **F5** in both cases.

| Your program needs | You write | See |
|---|---|---|
| a model, and memory modules | the source, nothing else | [18.1](#181-simple-the-source-is-enough) |
| a printer, a floppy disk, a host folder, a BASIC program in memory | a preset beside the source | [18.2](#182-advanced-a-preset-beside-the-source) |
| a build of your own, or several set-ups to choose from | a launch configuration | [18.3](#183-rare-a-launch-configuration) |

#### 18.1 Simple: the source is enough

Name the model, and the memory module if the program needs one:

```asm
          .cpu     lh5801
          .machine pc1500a
          .mem     ce155          ; leave it out if the program needs no module
```

Press **F5**.

The debugger starts from the preset it brings along for the model, the *clean start*: no printer, no drive, an empty
BASIC program, RUN mode. It plugs in the modules from `.mem`, `.mem1` and `.mem2`, then loads your program.
[Machines](#25-machines) lists the memory the clean start leaves free, and
[The bundled presets](#351-the-bundled-presets) says where these files are.

#### 18.2 Advanced: a preset beside the source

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

- The `keys:` that set up BASIC. On the SC61860 models they move BASIC behind your program's memory.
- RUN mode at the end, because the debugger types the program's `CALL` there.
- No line for your own machine code. The debugger loads the source itself.

These are the usual additions:

| To get | Add | Models |
|---|---|---|
| the CE-150 printer | `printer: CE-150` | PC-1500, PC-1500A |
| the CE-1600P plotter and floppy drive | `printer: CE-1600P` | PC-1600 |
| the CE-126P printer | `printer: CE-126P` | every SC61860 model |
| the CE-140F disk drive | `disk-drive: CE-140F` | PC-1403H, PC-1403, PC-1460, PC-1360, PC-1475 |
| a disk in the drive | the step `- floppy: { file: … }`, in `keys:` | with one of the two drives |
| a folder of your computer as a drive | `host-drive: { folder: … }` | PC-1600, PC-1403H, PC-1403, PC-1460, PC-1360, PC-1475 |
| a BASIC program | `program:` with `text:`, or with `file:` and a `.bas` | all |

Paths start at the preset's folder. An empty, formatted disk for the PC-1600 is `- floppy: { name: Formatted }`.

To make a disk with files on it, fill it in Calc-U-1600 by hand: choose the **Formatted** disk in the control bar,
save your files to it on the calculator, and press **Name & Save**. Copy the `<name>.floppy.yaml` from the app's
save folder (**Settings ▸ Storage**, by default `~/Calc-U-1600`) to the source.

[Project presets](#35-project-presets) lists the other places a preset may be in. The emulator's help, chapter
*Presets*, describes every key of the format.

#### 18.3 Rare: a launch configuration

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

1. Run **Run ▸ Add Configuration…** and choose *Calc-U-1600: debug the current file*, if VS Code shows a list.
2. Replace the entry VS Code writes with one of the two above, and change its paths.
3. Choose it in the **Run and Debug** view, and press **F5**. From now on F5 starts this entry ([What a launch configuration is](#8-what-a-launch-configuration-is)).

Keep the `"sdkVersion"` line. When a later SDK changes the format of launch configurations, VS Code offers to delete
the old ones when you open the folder; make them again. Your sources are never touched.
[Launch configurations](#34-launch-configurations) lists every key.

### 19 Put the program on a real calculator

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
Assembled main.asm -> main.ce140f.bin (49 bytes)
```

For the PC-1403H, this is the file for a disk of the CE-140F, which `LOAD M` loads.

On the PC-1403H, [`CLOAD M`](https://github.com/tinue/Sharp-BASIC-Ref/blob/main/PC-1403-BASIC-Reference.md#cload-m)
loads the tape of `sde put`, and
[`CALL &8030`](https://github.com/tinue/Sharp-BASIC-Ref/blob/main/PC-1403-BASIC-Reference.md#call) runs it.

### 20 Assemble from a terminal

The extension has the assembler built in. For a terminal, a script or a Makefile, use `cuasm` from route B of the
installation ([The extension](#13-the-extension)):

```sh
cuasm --debug main.asm           # main.bin and main.dbg.json, for the debugger
cuasm --list main.asm            # main.bin and main.lst, the listing
```

`cuasm` finds the SDK's include files by itself (`cuasm include` lists them). It writes the plain bytes; `sde`
makes the file a calculator loads ([Put the program on a real calculator](#19-put-the-program-on-a-real-calculator)).
The [Calc-U-Asm Manual](https://github.com/tinue/Calc-U-Asm/blob/main/docs/manual.md) describes every option.

### 21 Add ROM sources of your own

The extension brings the commented sources of the ROMs the emulators run. To add your own, for example of a ROM you
are disassembling, add their folders to the setting `c1600.romSources`:

```json
"c1600.romSources": ["~/my-rom-sources"]
```

A source is used when its first 16 lines name the MD5 of a ROM the machine runs ([ROM sources](#37-rom-sources)).
For ROM code you assembled yourself, add its debug info with `romListings`, or its symbol table with `romSymbols`
([Settings](#33-settings)).

### 22 Check the SDK

In a clone, after `./install.sh`:

```sh
tools/check
```

It reassembles every ROM source, assembles every template and checks every include's names against the ROM sources
([tools/check](#40-toolscheck)). To also compare each ROM source with its dump, clone the dump repositories into the
folder that holds `Calc-U-SDK`:

```sh
cd ~/Development                     # the folder that holds Calc-U-SDK
git clone https://github.com/tinue/PC-1403-ROM.git
git clone https://github.com/tinue/PC-1500-ROM.git
git clone https://github.com/tinue/PC-1600-ROM.git
```

### 23 Update or uninstall

To update after route A, install the new `.vsix` the same way; it replaces the old one, and your
`c1600.*` settings stay. After route B, run `git pull`, then `./install.sh`, then **Developer: Reload Window**.

To uninstall:

- **The extension:** Extensions view ▸ *Calc-U Debugger* ▸ **Uninstall**, or
  `code --uninstall-extension calcu.calcu-debug`.
- **A clone of the SDK:** delete its folder. `toolchain/` inside it holds everything `install.sh` made.
- **The apps:** as any app on your system. Their settings are in `~/Library/Application Support/<App>/` (macOS) or
  `%APPDATA%\<App>\` (Windows).

## Part IV: Reference

### 24 What the SDK contains

```text
install.sh                  setup: reports the app, builds cuasm, installs the extension
toolchain/                  made by install.sh, not in git: bin/cuasm, wasm/, licenses/
machines/pc1403/            PC-1403H and PC-1403, SC61860
  disasm/pc1403h/           the commented ROM: internal ROM and banks 08-0B
  include/                  PC1403.inc
machines/pc1401/            PC-1401 and PC-1402, SC61860
  disasm/pc1401/            the commented ROM: internal ROM and BASIC ROM
  include/                  PC1401.inc
machines/pc1421/            PC-1421, SC61860
  disasm/pc1421/            the commented ROM: internal ROM and BASIC ROM
  include/                  PC1421.inc
machines/pc1460/            PC-1460, SC61860
  disasm/pc1460/            the commented ROM: internal ROM and banks 00-03
  include/                  PC1460.inc
machines/pc1261/            PC-1261 (PC-1260, PC-1262), SC61860
  disasm/pc1261/            the commented ROM: internal ROM and BASIC ROM
  include/                  PC1261.inc
machines/pc1350/            PC-1350 and PC-1350J, SC61860
  disasm/pc1350/            the commented ROM, version 1: internal ROM and BASIC ROM
  disasm/pc1350v0/          the BASIC ROM of version 0
  include/                  PC1350.inc, PC1350-V0.inc
machines/pc1360/            PC-1360, SC61860
  disasm/pc1360/            the commented ROM, version 5: internal ROM and banks 0-7
  disasm/pc1360v2/          version 2: the banks that differ (its internal ROM and bank 6 are version 5's)
  include/                  PC1360.inc
machines/pc1475/            PC-1475, SC61860
  disasm/pc1475/            the commented ROM: internal ROM and banks 0-7
  include/                  PC1475.inc
machines/sc61860/           all the models above
  include/                  SC61860.inc
  templates/                sc61860-program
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

### 25 Machines

| Model | `.cpu` | `.machine` | App | Free for code after the clean start |
|---|---|---|---|---|
| PC-1403H | `sc61860` | `pc1403h` | Calc-U-1600 | &8030 to &882F |
| PC-1403 | `sc61860` | `pc1403` | Calc-U-1600 | &E030 to &E82F |
| PC-1401 | `sc61860` | `pc1401` | Calc-U-1600 | &3800 to &3FFF |
| PC-1402 | `sc61860` | `pc1402` | Calc-U-1600 | &2000 to &27FF |
| PC-1421 | `sc61860` | `pc1421` | Calc-U-1600 | &3800 to &3FFF |
| PC-1460 | `sc61860` | `pc1460` | Calc-U-1600 | &8030 to &882F; with another card, see below |
| PC-1350, PC-1350J | `sc61860` | `pc1350` | Calc-U-1600 | &6030 to &682F; with a card, see below |
| PC-1261 | `sc61860` | `pc1261` | Calc-U-1600 | &4080 to &487F |
| PC-1360 | `sc61860` | `pc1360` | Calc-U-1600 | &8030 to &882F; with another card in slot 1, see below |
| PC-1475 | `sc61860` | `pc1475` | Calc-U-1600 | &8030 to &882F; with another card in slot 1, see below |
| PC-1500A | `lh5801` | `pc1500a` | Calc-U-1600 | from &7C01 |
| PC-1500 | `lh5801` | `pc1500` | Calc-U-1600 | from &40C5; from &0112 with `.mem ce163f` |
| PC-1600 | `z80` | `pc1600` | Calc-U-1600 | from C0C5H |

The *clean start* is the [bundled preset](#351-the-bundled-presets) that F5 uses when the project has none of its
own:

- **PC-1403H, PC-1403, PC-1401, PC-1402, PC-1421, PC-1261:** a cold start with no printer and no drive, then BASIC moved 2 KB up, behind
  the free area, in RUN mode. The debugger loads the program and types its `CALL`.
- **PC-1360:** the same, with a 32 KB RAM card in slot 1. The cards `.mem1` and `.mem2` name (`card2k`, `card4k`,
  `card8k`, `card16k`, `card32k`) are plugged into slots 1 and 2. The 2 KB free for code start where the card in slot 1
  puts them: &F030 with 4 KB, &E030 with 8 KB, &C030 with 16 KB, &8030 with 32 KB. A 2 KB card in slot 1 is too small
  for this clean start: it needs [a preset beside the source](#182-advanced-a-preset-beside-the-source).
- **PC-1475:** as the PC-1360, with `card64k` too; in slot 1 it counts as 32 KB.
- **PC-1460:** as the PC-1360, with one slot: `.mem1` names its card.
- **PC-1350, PC-1350J:** the same without a RAM card, in the machine's own memory. With a card named by `.mem1`, the
  2 KB start at &4030 (`card8k`) or &2030 (`card16k`). A source for `pc1350` runs on both; F5 takes the PC-1350. To
  debug on the PC-1350J, set `"currentFile": "pc1350j"` in a launch configuration, or put a preset `<name>.pc1350j`
  beside the source.
- **PC-1500, PC-1500A:** no memory module, `NEW0`, RUN mode. The module the source names with `.mem` is plugged in.
- **PC-1600:** no CE-1600P and no memory modules, `NEW0`, RUN mode. The modules `.mem1` and `.mem2` name are plugged
  in.

The PC-1260 and PC-1262 have `.machine` names (`pc1260`, `pc1262`), and the editor checks
their sources, but they have no debug target: the app doesn't have them. Add `pc1261` to `.machine` to debug on the PC-1261. F5 on such a source says that Calc-U-1600
debugs it on the models of the table.

### 26 Keys and the Debug toolbar

| Key | Toolbar | Does |
|---|---|---|
| **F5** | Continue | run on, to the next breakpoint; without a session, start one |
| **F6** | Pause | stop wherever the machine is |
| **F10** | Step Over | one line; a call runs to its return |
| **F11** | Step Into | one line, into a call |
| **Shift+F11** | Step Out | run to the return of the current routine |
| **Shift+Alt+F11** | Step Into (Verbose), the ⇩ in a circle | as Step Into, and also stops in the ROM's switching between banks |
| **Cmd+Shift+F5** (`Ctrl+Shift+F5`) | Restart | assemble the source again, set up a clean machine, load and start the program |
| **Shift+F5** | Disconnect (in the **Run** menu: Stop Debugging) | end the session; the machine runs on in the app |

**Pause** takes the place of **Continue** while the machine runs. On a Mac, hold **fn** if the keys change the volume or
show the desktop ([Use the function keys on a Mac](#57-use-the-function-keys-on-a-mac)).

On the PC-1403, Step Into on a far call goes through the ROM's bank switching and stops in the routine it calls;
Step Out of that routine stops right after the far call. Step Into (Verbose) is the same as Step Into on the PC-1500
and PC-1600.

### 27 Commands

The commands start with **Calc-U-1600: …**. They are in the Command Palette
([Run a command](#51-run-a-command-from-the-command-palette)), and only in a trusted folder.

| Command | Does | Needs |
|---|---|---|
| **Create Debug Project…** | a new project from a template ([Start a new project](#11-start-a-new-project)) | an open folder |
| **Debug ROM Reset** | a cold start with the memory cleared, stopped at the ROM's first instruction. Without a session, it starts one, on the model the app shows | the app's debug server on |
| **Step Into (Verbose)** | see [Keys and the Debug toolbar](#26-keys-and-the-debug-toolbar) | a stopped session |

The build task **cuasm: build current file** (**Terminal ▸ Run Build Task…**) assembles the source in the editor and
writes `<name>.bin` and `<name>.dbg.json` beside it. Its terminal shows what the assembler prints and the files it
wrote. On an error it writes nothing.

### 28 Breakpoints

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
- In a C source, conditions and log messages are C expressions ([C expressions](#301-c-expressions)). A data breakpoint
  on a variable covers all its bytes; a variable in a register can't be watched.

### 29 Registers and memory

While the machine is stopped:

- **Variables** shows the CPU's registers, a **Flags** group, and for the current frame a **Banks** group with the
  memory state. Double-click a register, or right-click ▸ **Set Value**, to change it.
- A 16-bit register has a binary icon. It opens memory at the register's address in a hex view, where you can also
  change bytes of RAM. The first time, VS Code offers to install Microsoft's *Hex Editor* extension, which it needs.
- **Call Stack** shows the current instruction and, below it, the last 20 instructions the CPU ran, named by the
  labels of your program and the ROM.
- **Watch** shows expressions at every stop ([Expressions and the Debug
  Console](#30-expressions-and-the-debug-console)).
- Hover a register or label in the editor to see its value.

| CPU | Registers | Flags |
|---|---|---|
| SC61860 | `A`, `B`, `I`, `J`, `K`, `L`, `M`, `N`, `X`, `Y`, `P`, `Q`, `R`, `DP`, `PC` | `C`, `Z` |
| LH5801, LH5803 | `A`, `X`, `Y`, `U`, `S`, `P`, `T`, `PU`, `PV`, `TM`; halves `XL`, `XH`, `YL`, `YH`, `UL`, `UH` | `C`, `IE`, `Z`, `V`, `H` |
| Z80 | `AF`, `BC`, `DE`, `HL`, `IX`, `IY`, `SP`, `PC`, `AF'`, `BC'`, `DE'`, `HL'`, `I`, `R`, `IM`, `IFF1`, `IFF2`; halves `A` … `L`, `IXH`, `IXL`, `IYH`, `IYL` | `C`, `N`, `PV`, `H`, `Z`, `S` |

On the PC-1600, the **Call Stack** has one thread per CPU: `Z80 (SC7852)` and `LH5803`.

In a C program, **Variables** has the groups **Locals** and **Globals** above the registers, for each function on the
**Call Stack**. The stack shows the calling functions up to `main` instead of the last instructions. When the program
stops in the ROM or in the library, the first entry is that instruction, and the C functions that led there follow.
**Step Into** passes over code without a C source, and **Step Out** runs to the calling C function.

### 30 Expressions and the Debug Console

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

A value from 0 to FFFF shows as `0xHH (n)` or `0xHHHH (n)`, for example `0x41 (65)`.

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

#### 30.1 C expressions

In a C program, expressions are C:

| Element | Syntax |
|---|---|
| Numbers | `42`, `0x2A`, `1.5`, `'A'` |
| Variables | locals and arguments of the selected function, its `static` variables, the globals |
| Parts | `point.x`, `p->x`, `parts[2]`, `*p`, `&point` |
| Functions | a function's name is its address |
| Operators | `! ~ - +`, `* / %`, `+ -`, `<< >>`, `< <= > >=`, `== !=`, `&`, `^`, `\|`, `&&`, `\|\|`, parentheses |

Casts, `sizeof`, function calls, assignments and macros don't work. The app evaluates an expression as a whole, in its
own syntax above, when it starts with memory such as `[0xF000]` or holds a name that C doesn't know, such as `hl`.

A `char` shows its number and character, `65 'A'`; a `char` array or pointer also shows its text.

### 31 Edit and continue

During a session started with F5 on a source, an edit goes into the running machine in place. RAM, registers and the
stack stay as they are.

- **When:** on saving the file, by default. The setting `liveApply` chooses `onSave` or `onEdit` (half a second after
  each edit that assembles).
- **The PC:** if the machine is stopped in your program, the yellow arrow moves with its line. An edit that deletes or
  changes the line the machine stands on is refused, and the old code stays.
- **Moved labels:** if an edit moves labels, the Debug Console says from which label on. Return addresses on the
  stack and addresses your program stored in RAM still point to the old places. With `movedLabels: refuse` such an
  edit is refused. **Restart** starts cleanly.
- **C programs:** an edit has no effect until **Restart**.
- **Where:** only into RAM. A program in a ROM module (a ROM extension) is rebuilt with **Restart**.
- **Status:** the status bar says *Applied main.asm*, with the new PC when it moved. A refusal while saving shows as a
  warning *Not applied: …*; while typing, in the status bar.

### 32 The editor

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

A source is checked while typing when it names a `.cpu` or a `.machine` that Calc-U-Asm knows, or when a checked source
includes it. The check reads open editors first, so it sees what is on the screen, saved or not.

### 33 Settings

Open VS Code's settings (`Cmd+,` / `Ctrl+,`) and search for `c1600`; [Change a
setting](#6-change-a-setting) has the steps. They hold for every model.
[Where VS Code keeps settings](#7-where-vs-code-keeps-settings) names the files.

| Setting | Default | Values |
|---|---|---|
| `c1600.port` | `32168` | the app's debug server port, as in its **Settings ▸ Debugger** |
| `c1600.liveApply` | `onSave` | `onSave`, `onEdit` ([Edit and continue](#31-edit-and-continue)) |
| `c1600.movedLabels` | `apply` | `apply`: with a warning; `refuse` |
| `c1600.checkWhileTyping` | `true` | check sources while you type |
| `c1600.romSources` | none | more folders of ROM sources; `~` is your home folder |
| `c1600.romListings` | none | debug info (`.dbg.json`) of ROM code, loaded into every session |
| `c1600.romSymbols` | none | symbol tables (`.SYMBOLS:`, as `cuasm --sym` writes) loaded into every session |
| `c1600.sdccPath` | none | SDCC for C programs: the `sdcc` program or its folder. Without it, the one on the `PATH`, in `/opt/homebrew/bin` or in `/usr/local/bin` |
| `c1600.pc1600SdkPath` | none | the checkout of pc1600-sdk. New C projects use it, and `make` gets it as `PC1600_SDK` |
| `c1600.cBuild` | `variables` | `variables`: keep C variables in memory, where the debugger can show them; `shipping`: the same code as the Makefile's own build ([Why a C variable can be unavailable](#47-why-a-c-variable-can-be-unavailable)) |

Some settings of earlier versions are gone. Every `c1403.*` setting has no effect: put its value into the `c1600.*`
setting of the same name. `includeDirs` has no effect either. `liveApply` no longer has the value `manual`:
any value but `onEdit` works as `onSave`.

An entry of `romListings` or `romSymbols` is a path, or an object with the path and where the code lives:

- PC-1403H, PC-1403, PC-1460, PC-1360, PC-1475: `{path, bank}`, the ROM bank at 4000-7FFF: `"0x08"` to `"0x0b"` on the PC-1403H
  and PC-1403, 0 to 3 on the PC-1460, 0 to 7 on the PC-1360 and the PC-1475.
- PC-1500, PC-1500A, PC-1600: `{path, cpu, bank, me, pu, pv}`. `cpu` is `lh5801`, `z80` or `lh5803`. `bank` is the
  Z80's page bank, 0 to 7. Page B's (4000-7FFF) bank 3 is one ROM chip with two halves, `"3a"` (P1-B3) and `"3b"` (the
  hidden P1-B3B); a plain `3` there is refused.

### 34 Launch configurations

A launch configuration lives in `.vscode/launch.json` and has `"request": "attach"`: the debugger attaches to the
running app ([What a launch configuration is](#8-what-a-launch-configuration-is)). These keys come from the
extension:

| Key | Value |
|---|---|
| `type` | `c1600` |
| `sdkVersion` | the format of the configuration, written by the extension; a missing or older one is offered for deleting |
| `currentFile` | debug the source in the editor on this model (a `.c` file: `pc1600`): `pc1403h`, `pc1403`, `pc1401`, `pc1402`, `pc1421`, `pc1460`, `pc1360`, `pc1475`, `pc1350`, `pc1350j`, `pc1261`, `pc1600`, `pc1500a`, `pc1500` |
| `build` | `{"assembler": "cuasm", "file": …}`: assemble the file before the session and on Restart, with `"machine": "pc1360"` for that model in place of the source's `.machine`. `{"compiler": "sdcc", "makefile": …}`: build a C program |
| `buildTask` | the name of a task to run instead of `build`, e.g. a Makefile target |
| `port` | the server port, if not the `port` setting |
| `romSources` | more folders of ROM sources, added to the setting's |

In `build` of a C program:

| Key | Value |
|---|---|
| `compiler` | `sdcc` |
| `makefile` | the program's Makefile |
| `target` | the program's name, as in `<target>.ihx`, when the Makefile links several; without it, VS Code asks |
| `variant` | `variables` or `shipping`, instead of the setting `c1600.cBuild` |

The other keys go to the app. They are the keys of a preset's `debug:` block:

| Key | Value |
|---|---|
| `preset` | a preset loaded first; it rebuilds the machine |
| `project` | a project preset: it sets the machine up, and its `debug:` block gives the keys the configuration doesn't |
| `model` | the model, e.g. `"PC-1403H"`, when no preset sets one |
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
| `entry` | where it starts: an address or a label; default: the start address in the file's header, else a label `ENTRY` in the program, else the load address |
| `after` | `none` (default): load only; `call`: type its `CALL` and run it; `stopOnEntry`: the same, stopping at the entry |
| `cleanStart` | `true` (default): before each load, apply `preset`, else the model's startup preset, else do a cold boot |
| `symbols` | symbol tables |
| `cpu` | the CPU the code is for: `sc61860`, `z80`, `lh5801` or `lh5803` |
| `bank`, `me`, `pu`, `pv` | PC-1500, PC-1500A and PC-1600 only: the bank the code is in, as in the [settings](#33-settings) |

A source without `.entry` is only loaded, whatever `after` says, unless the configuration gives `command`.

Paths may use `${workspaceFolder}`. The [Calc-U-1600 help, chapter
Debugger](https://github.com/tinue/Calc-U/blob/main/products/calc-u-1600/help/07-debugger.md) describes these keys
with examples.

### 35 Project presets

A preset is a file that describes a machine: the model, its modules, its memory, and what to load at start. The
emulator's help describes the format (chapter *Presets*, **Help** menu). Its extension names the model: `.pc1403h`,
`.pc1403`, `.pc1401`, `.pc1402`, `.pc1421`, `.pc1460`, `.pc1360`, `.pc1475`, `.pc1350`, `.pc1350j`, `.pc1261`, `.pc1500`, `.pc1500a`, `.pc1600`.

For **Debug current file**, the debugger takes the first of these that exists, for the model it debugs on:

1. `<name>.<model>` beside the source, e.g. `their.pc1600` beside `their.asm`;
2. `.calcu/debug.<model>` in the source's folder, as *Create Debug Project…* writes it;
3. `debug.<model>` in the workspace folder;
4. the clean start, [bundled with the extension](#351-the-bundled-presets).

The memory modules the source names with `.mem`, `.mem1` and `.mem2` are plugged in on top of any of them, and
replace what the preset puts into that slot.

A preset with a `debug:` block decides what is loaded, for example a ROM on the bus. The debugger then builds the
source into files beside it (`<name>.bin`, `<name>.dbg.json`), and the preset names them.

#### 35.1 The bundled presets

The extension brings one preset per model, the *clean start*, in its `presets/` folder:

| Model | File |
|---|---|
| PC-1403H, PC-1403 | `debug-pc1403h.pc1403h`, `debug-pc1403.pc1403` |
| PC-1401, PC-1402 | `debug-pc1401.pc1401`, `debug-pc1402.pc1402` |
| PC-1421 | `debug-pc1421.pc1421` |
| PC-1460 | `debug-pc1460.pc1460` |
| PC-1360 | `debug-pc1360.pc1360` |
| PC-1475 | `debug-pc1475.pc1475` |
| PC-1350, PC-1350J | `debug-pc1350.pc1350`, `debug-pc1350j.pc1350j` |
| PC-1261 | `debug-pc1261.pc1261` |
| PC-1500A, PC-1500 | `debug-pc1500a.pc1500a`, `debug-pc1500.pc1500` |
| PC-1600 | `debug-pc1600.pc1600` |

They are in `~/.vscode/extensions/calcu.calcu-debug-<version>/presets/`
([Where VS Code keeps settings](#7-where-vs-code-keeps-settings) has the folder for other systems), and in a clone
of the SDK in `vscode/calcu-debug/presets/`. An update of the extension replaces them, so change a copy, not the
original ([A preset beside the source](#182-advanced-a-preset-beside-the-source)).

### 36 Include files

All of them are in the SDK's `machines/<machine>/include/` and built into cuasm.

| File | Holds |
|---|---|
| `PC1403.inc` | the PC-1403H: ROM routines (banked ones through their far-call slots), system RAM, the CPU's internal RAM |
| `PC1401.inc`, `PC1421.inc` | the PC-1401/1402 and the PC-1421: ROM routines of the internal and the BASIC ROM, system RAM, display RAM, the CPU's internal RAM |
| `PC1360.inc` | the PC-1360, both ROM versions: ROM routines (banked ones through their slots and stubs), display RAM, gate array, system RAM, the CPU's internal RAM |
| `PC1475.inc` | the PC-1475: the same, with the display's work RAM |
| `PC1460.inc`, `PC1350.inc`, `PC1261.inc` | the PC-1460, the PC-1350 with ROM version 1, and the PC-1261 with the PC-1260 and PC-1262: ROM routines, system RAM, display RAM, the CPU's internal RAM |
| `SC61860.inc` | every SC61860 model in one file: it includes the model's own file and adds the program start and macros ([SC61860.inc](#361-sc61860inc)) |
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

#### 36.1 SC61860.inc

`SC61860.inc` includes the file of the model that `.machine` names: `PC1403.inc` for `pc1403h`, `PC1360.inc` for
`pc1360`. It then defines these names:

| Name | Holds or does |
|---|---|
| `PROG_START` | the start of the area that is free for code after the clean start ([Machines](#25-machines)); it follows the card in `.mem1` |
| `TEXT_COLS` | the characters in a display row: 16 on the PC-1401, PC-1402 and PC-1421, 24 on the others |
| `clear_screen` | a macro: blanks the text before `show_text` writes a new one |
| `show_text TEXT, LENGTH` | a macro: shows LENGTH characters, 1 to `TEXT_COLS`, from the address TEXT in the first row |
| `wait_key` | a macro: waits for a key, with the display on; `A` holds the key's code, which differs by model |

- `.machine`, `.mem1` and `PC1350_V0` stand above the `.include` line.
- On the PC-1350, the file takes `PC1350.inc`, for ROM version 1. For version 0, write `PC1350_V0 = 1`.
- Without `.mem1`, `PROG_START` is the address with a 32 KB card on the PC-1360, PC-1460 and PC-1475, and without a
  card on the PC-1350. A card in slot 2 doesn't change it.
- The macros need `J` = 1, as `CALL` leaves it, and keep it. They change `A`, `B`, `I`, `K` to `N`, `X`, `Y`, `P`, `Q`,
  `DP` and the internal RAM at 0CH to 0FH and 10H to 27H.
- On the PC-1403H, PC-1403, PC-1401, PC-1402, PC-1421 and PC-1460, `clear_screen` changes the text buffer only. The
  display changes with the next `show_text`.

The file refuses an assembly that has no single address, with these messages:

| Message | Do this |
|---|---|
| `SC61860.inc needs a .machine line above it that names an SC61860 machine` | put `.machine` above `.include` |
| `SC61860.inc needs one machine in .machine: the addresses differ (cuasm --machine picks one)` | name one model, or choose one with `--machine` |
| `SC61860.inc needs one card in .mem1: the start address differs` | name one card |
| `SC61860.inc does not know the program start of the PC-1260` | the same for the PC-1262: include `PC1261.inc` instead and set `.org` yourself |
| `show_text: the length is not 1 to TEXT_COLS` | shorten the text |

### 37 ROM sources

The SDK's `machines/*/disasm/` holds annotated disassemblies of every ROM the emulators run, and the extension adds
them to every session:

| Machine | Sources |
|---|---|
| PC-1403H, PC-1403 | `pc1403/disasm/pc1403h/`: internal ROM, banks 08 to 0B |
| PC-1401, PC-1402 | `pc1401/disasm/pc1401/`: internal ROM and BASIC ROM |
| PC-1421 | `pc1421/disasm/pc1421/`: internal ROM and BASIC ROM |
| PC-1261 | `pc1261/disasm/pc1261/`: internal ROM and BASIC ROM |
| PC-1460 | `pc1460/disasm/pc1460/`: internal ROM, banks 00 to 03 |
| PC-1350 | `pc1350/disasm/`: version 1 in `pc1350`, the BASIC ROM of version 0 in `pc1350v0` |
| PC-1360 | `pc1360/disasm/`: version 5 in `pc1360`, the banks that differ in version 2 in `pc1360v2` |
| PC-1475 | `pc1475/disasm/pc1475/`: internal ROM, banks 0 to 7 |
| PC-1500, PC-1500A | `pc1500/disasm/`: ROM revisions `a01`, `a03`, `a04`; the `ce150` and `ce158` |
| PC-1600 | `pc1600/disasm/`: the `new` and `old` ROM, the `ce1600p` |

- Each source reassembles byte for byte to its ROM dump, and names the dump's MD5 in its first lines. The debugger
  takes the source whose MD5 is that of a ROM the machine runs, so the PC-1500's three revisions never mix.
- A routine's header gives its interface: *Entry parameters*, *Modified registers*, *Error conditions*.
- Lines marked `***` are known ROM bugs and quirks.
- Where no source covers the code, a step into it shows a disassembly made on the spot, named like `C00E.asm`.

### 38 Templates

| For | Choice | What you get |
|---|---|---|
| the SC61860 models | **PC-12xx, PC-13xx or PC-14xx program** | after you choose the model, code at its `PROG_START` that shows HELLO, WORLD! until a key is pressed |
| PC-1600 | **PC-1600 program** | Z80 code at C0C5H that shows HELLO, WORLD! until a key is pressed |
| PC-1600 | **PC-1600 program in C** | Z80 code at D000H that shows HELLO, WORLD! until a key is pressed: `main.c`, a `Makefile`, and in the workspace's `.vscode/` the files that tell Microsoft's C/C++ extension about SDCC |
| PC-1500A | **PC-1500A program** | LH5801 code at &7C01 that shows HELLO, WORLD! until a key is pressed |
| PC-1600 | **PC-1600 ROM extension** | a ROM module in page 1, bank 6 of the 60-pin bus, called by the ROM at power-on |
| PC-1500 | **PC-1500 ROM extension** | `RENUM`, a new BASIC command, in a ROM at &8800 on the bus |

Each `main.asm` or `main.c` starts with a header that explains the program. For the PC-1500, take the program of the
PC-1500A: its header says which lines to change. The SC61860 models are those of [Machines](#25-machines) with
`.cpu sc61860`; they share one program, and the PC-1350J gets the PC-1350's. The templates are in the SDK's
`machines/*/templates/`.

### 39 install.sh

```text
./install.sh [--force] [--tools-only]
```

| Option | Does |
|---|---|
| none | all three steps below |
| `--force` | install both assemblers of step 2 again, even when they are up to date |
| `--tools-only` | step 2 only |

1. **App.** It reports the Calc-U-1600 it finds, with its version, and warns about one older than the extension
   needs. It never installs an app. It looks in `/Applications` and `~/Applications` on macOS; on Linux on the `PATH`,
   for the program or its AppImage, and in `~/Applications`. For an app elsewhere, `CALCU_APP_1600`
   names it, as it does for the Testkit. The Debugger itself never needs to know where the app is:
   it connects to the running app.
2. **Assembler.** It puts `cuasm` into `toolchain/bin/`: built with `cargo` from the pinned commit of Calc-U-Asm when
   Rust is installed, else the release binary for macOS on Apple silicon, Linux x86_64 or Linux aarch64, checked
   against its pinned SHA-256. It downloads the extension's WebAssembly assembler into `toolchain/wasm/`, checked
   the same way, and copies the licences to `toolchain/licenses/`.
3. **VS Code.** It packages the extension into `toolchain/vsix/` and installs it with the editor's
   `--install-extension`, into VS Code or VSCodium, also as a Flatpak; [1.3](#13-the-extension) says which editor it
   takes, and `CALCU_CODE` names another. Without an editor it skips this step and says how to fix it.
   `tools/install_vscode_extension.sh` does this step alone.

For work on Calc-U-Asm and the SDK together, `CUASM_DIR` names a Calc-U-Asm checkout whose `target/release/cuasm`
is copied instead of the pinned build, and `CUASM_WASM_DIR` its WebAssembly build. Never release with them.

It needs `sh`, `curl`, `git` and `python3`, on macOS or Linux; on Windows, WSL.

### 40 tools/check

```text
tools/check [bundle] [sources] [templates] [includes] [wasm] [c] [--dumps DIR ...]
```

Without a part named, it checks all six. It exits with status 1 on any failure.

| Part | Checks |
|---|---|
| `bundle` | every include of Calc-U-Asm is there, with every ROM source it names and its `.dbg.json`; every dump found has a source; every model and project choice of the extension has its files |
| `sources` | every ROM source reassembles to the image whose MD5 its header names, and that image is the dump, where the dump is found |
| `templates` | every assembly template assembles with the includes, as the extension does; the SC61860 one for every model and RAM card |
| `includes` | `machines/*/include/` is Calc-U-Asm's built-in copy, and every name in it has its value in the ROM sources it covers |
| `wasm` | the extension's assembler writes the same files as `toolchain/bin/cuasm`; skipped without `node` |
| `c` | the extension reads what SDCC wrote for a sample program correctly; needs no SDCC; skipped without `node` |

It looks for the dump repositories (PC-1403-ROM, PC-1500-ROM, PC-1600-ROM) in this order: the folders of `--dumps`,
the folders in `$CALCU_ROM_DUMPS` (separated by `:`), beside the SDK, then in `../../sharp/*/` from the SDK. It says
which it didn't find.

It needs `python3` and `toolchain/` from `./install.sh`, and `node` for the `wasm` and `c` parts.

### 41 Messages

Messages from the extension:

| Message | Cause |
|---|---|
| `Build: <file>: <n> error(s); see the Problems view` | the source doesn't assemble. On F5 no session starts; on Restart the session goes on with the old program |
| `<file> is for the PC-1262; Calc-U-1600 debugs it on the PC-1403H, …` | the source's `.machine` names no model of this app |
| `Open the .asm file to debug in the editor first.` | F5 or a *Debug current file* configuration without a source in the editor |
| `Calc-U-1600 <version> names no debug protocol version; this extension needs 1.0. Update the app …` | the app is too old; the session ends |
| `Calc-U-1600 <version> speaks debug protocol <n>; this extension needs 1.0. Update …` | the app and the extension don't fit together; the session ends. The message names the one to update |
| `Calc-U-1600 did not say its version: it is older than 1.1.0, …` | an app from before version 1.0.0 |
| `Calc-U-1600 <version> reads presets of format <n>; the extension's presets and templates are format 2.` | the app and the extension come from different releases |
| `Not applied: <why>` | an edit was refused ([Edit and continue](#31-edit-and-continue)) |
| `… was made by an older Calc-U SDK and no longer works. Delete, then create the project again?` | an old launch configuration in `.vscode/launch.json` or in a `"launch"` block of your user settings, then marked *(user settings)* |
| `Deleted …` | the answer to **Delete**: the entries are gone from every place the question named |
| `Could not delete …` | VS Code couldn't write the file: save or close it if it is open with changes, then press **F5** again |
| `Open a folder first (File ▸ Open Folder…): the project is made in it.` | *Create Debug Project…* without a folder |
| `Build: make: <n> error(s); see the Problems view` | the C program doesn't compile. On F5 no session starts; on Restart the session goes on with the old program |
| `<name>: the build that keeps the variables in memory does not fit (code to …, data from …). …` | the program is too large for the `variables` build: the session runs the `shipping` code |
| `SDCC not found. …`, `No sdcc at <path> …` | SDCC isn't installed, or `c1600.sdccPath` names the wrong folder |
| `No Makefile for <file>, in its folder or above it: …` | a `.c` file without a Makefile between it and the workspace folder |
| `<Makefile> links no .ihx file with sdcc` | the Makefile isn't one for pc1600-sdk |
| `C programs can be debugged on macOS and Linux only` | VS Code runs on Windows |
| `<path> is no checkout of pc1600-sdk: it has no sdk/mk/pc1600.mk` | the wrong folder was chosen in *Create Debug Project…* |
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

## Part V: Explanation

### 42 What happens when you press F5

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
    V->>E: connect to 127.0.0.1:32168
    E-->>V: hello: version, preset format
    V->>E: attach: preset, program with its bytes
    E->>E: clean start, load at .org, type CALL
    V->>E: your breakpoints
    V->>E: configuration done
    E-->>V: stopped at .entry
```

1. **Which source, which machine.** F5 takes the `.asm` in the editor. Its `.machine` line says which models it runs
   on, and the project's presets say which of those the project is set up for
   ([Choose the machine a program runs on](#12-choose-the-machine-a-program-runs-on)).
2. **Assembly.** The extension runs Calc-U-Asm, compiled to WebAssembly, on the source and its includes, as the
   editors show them. An error stops here, before VS Code talks to the emulator.
3. **Connection.** VS Code opens the port of the app's debug server. The app says its version and the version of
   the debug protocol it speaks. If that version doesn't fit the extension, the session ends here.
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

### 43 Why a debug session writes no files

F5 assembles the program in memory and sends the bytes to the emulator with the request. Nothing lands on disk.

Files on disk would have to stay in step with the editor. A build that wrote `main.bin` would be stale the moment
you typed, and edit and continue would need to rebuild it on every save. With the bytes in the request, what the
machine runs is always what the editor shows, saved or not, and the project folder stays as clean as you left it.

Files are for the places that need them: a real calculator, or a ROM module that the emulator reads at power-on.
A C program is the other exception: `make` builds it as it does in a terminal, from saved files into the project's
`build/` folder. The debugger's own build goes into a folder of the extension, never into the project.

The build task writes them when you ask, and a ROM extension's preset names them, so its sessions do write
`main.bin` and `main.dbg.json`.

### 44 Why a key click gets lost between two steps

The calculators have no key buffer. The ROM reads the key matrix when it scans, and a key counts only if it is down
at that moment. In the emulator, a key you click is down while the mouse holds it, plus a short time of machine run
time (at least 60 ms on the PC-1403).

While the debugger holds the machine stopped, no machine time passes, but real time does. Between two single steps,
your click comes and goes before the ROM's next scan runs. So step **over** a call that waits for a key (**F10** on
`call WAIT_KEY_DISP`), then click: the machine runs until the call returns.

To follow the scan itself, hold the mouse button down on the key while you press **F11**.

### 45 Why a project keeps its files in one folder

The emulators can assemble a source themselves: drop an `.asm` on the app, or name it in a preset's `program:`. They
search the source's folder and their built-in includes, and nothing else. A project that needed another folder
would debug in VS Code and fail in the app.

Earlier SDKs had a setting `includeDirs` for more folders. It is gone: one rule
for VS Code and the app is easier to keep than a setting that works in one of them. The browser version of an
emulator has even less, the source and the built-in includes only, so a program for it is one file.

### 46 Why ROM addresses come from the include

The commented ROM sources are disassemblies that reassemble to the dumps byte for byte, so their addresses are right
by construction. The includes take their names from those sources and are checked against them by `tools/check`. An
address typed from a book or another source has no such check.

A name also carries more than its number. Hover it and you see the ROM's comment; press **F12** and you are in the
routine. On the PC-1500, `PC1500.inc` holds only the names whose addresses agree in all three ROM revisions, so a
program that uses it runs on every PC-1500. A `SHOWTEXT = 0x1D58` in your own source throws all of that away, and
nobody notices when the address is wrong for one revision.

### 47 Why a C variable can be unavailable

SDCC keeps a local variable in a register when it can. The register holds the variable for a few instructions, and
then something else. SDCC's debug information names one register per variable for the whole function, and at many
places that register has another value. The debugger doesn't show a number it can't vouch for: it reads the places
where a variable is live from SDCC's annotated assembly, and everywhere else shows `<not available here>`. In a function
further down the **Call Stack**, the registers have been used by the functions it called, so its register variables
are unavailable too.

For this reason a debug session doesn't run the program as `make` builds it. The default build, `variables`, declares
every `char`, `int` and `long` as `volatile`, which makes SDCC keep them in memory. Pointers can still be in
registers. The price is code that is larger and slower, between 2 and 18 % larger in the programs we measured. A fault
that depends on timing can look different in it.

A program that fills its memory may not fit then. The debugger compares the end of the code with the start of the
data, and takes the `shipping` build if they overlap. That build has the same code as `make`'s, byte for byte, so it's
also the one to choose for a fault that only the real program shows.

Both builds start from values that mean nothing: a local variable has the memory's old content until the program
assigns it.

## Appendices

### A Troubleshooting

If you have an exact message or a clear symptom, look it up in
[Problems and messages](#a4-problems-and-messages). If not, start here.

#### A.1 It doesn't work and I don't know why

The cause is often not the extension and nothing you did wrong today. VS Code reads several configuration files, and
an old entry in one of them can sit there for years without any effect. Once Calc-U Debugger is installed, the entry
has something to act on, and it changes what **F5** does.

Go through these steps in order. They go from harmless to drastic, and you can stop as soon as it works.

```mermaid
%% pdf: scale=0.8
flowchart TD
    A["1. Check the basics"] -- "still wrong" --> B["2. Look for old entries"]
    B -- "still wrong" --> C["3. Try a clean VS Code (A.2)"]
    C -- "works there" --> D["Your configuration is the cause:<br/>reset it (A.3)"]
    C -- "fails there too" --> E["The extension or the emulator:<br/>report it"]
```

**1. Check the basics.** None of this changes a file.

1. The emulator is running, and its **Settings… ▸ Debugger** page says *Listening on 127.0.0.1:32168*.
2. The folder is trusted: there is no **Restricted Mode** at the bottom left
   ([Open a folder and trust it](#52-open-a-folder-and-trust-it)).
3. The Extensions view lists **Calc-U Debugger**, and it isn't disabled. On Windows, look in a window that is
   connected to WSL.
4. The `.asm` file is open, and the cursor is in it. The Status Bar says **cuasm** at the right.
5. Run **Developer: Reload Window** from the Command Palette and try again.

**2. Look for old entries.** Open each place, and look for the entries in the table:

- `.vscode/launch.json` in the folder you opened. The Explorer shows it if there is one.
- `.vscode/settings.json` in the same folder.
- Your user settings: run **Preferences: Open User Settings (JSON)**.
- The Extensions view: type `@installed calc-u` in its search field.

| Entry | What it does now |
|---|---|
| any configuration in `launch.json` | **F5** starts it, and no longer goes by the source's `.machine` |
| a configuration of type `c1403`, or of type `c1600` without `"sdkVersion"` | it no longer works: VS Code offers to delete it |
| a `"launch"` block in `settings.json` | the same as a `launch.json`, in every folder that has none. The Status Bar shows its name with *(user settings)* |
| `"c1600.port"` | VS Code connects to this port, whatever the app uses |
| `"c1600.liveApply": "manual"` | valid up to 0.9.5. It now works as `onSave`: edits go into the running machine when you save |
| any `"c1403.…"`, `"c1600.includeDirs"` | nothing: the setting is gone. VS Code shows it in grey |
| `"files.associations"` with `*.asm` | a source without `.cpu` and `.machine` opens in another language, without colors and checks |
| *Calc-U-1403 Debugger* or *Calc-U-1600 Debugger* | these old extensions clash with Calc-U Debugger: uninstall them |

To remove an entry, put `//` in front of its lines and save. To get it back, take the `//` away again.

For an old launch configuration you don't have to look: the extension finds it in all these places and asks whether to
delete it. Entries of other debuggers stay.

#### A.2 Try a clean VS Code

A clean VS Code beside your own shows whether your configuration is the cause. Nothing in your own VS Code changes.

**With a new profile.** A profile has its own settings and its own extensions. This works on every system.

1. Choose **File ▸ New Window with Profile ▸ New Profile…**. The page **Profiles** opens.
2. Type the name `Calc-U test`. Leave **Copy from** on **None**, and click **Create**.
3. Close the page, and choose **File ▸ New Window with Profile ▸ Calc-U test**. A new window opens. Its Extensions
   view says **Installed 0**. On Windows, connect it to WSL with **WSL: Connect to WSL** from the Command Palette;
   install the **WSL** extension in this profile first.
4. Install the `.vsix` in this window ([The extension](#13-the-extension), route A).
5. Open a **new, empty folder** and trust it. Don't take an old project: its `.vscode` folder would come along.
6. Make a project and press **F5**, as in steps 3 and 4 of the
   [tutorial](#3-tutorial-hello-world-on-the-pc-1403h).

To remove the profile later, run **Preferences: Open Profiles (UI)**, hold the mouse over *Calc-U test*, click the
button with three dots and delete it.

**With folders of its own.** On macOS and Linux you can also start VS Code with a separate place for all its data.
Put in the version of your `.vsix`:

```sh
mkdir -p ~/calcu-clean/projects
code --user-data-dir ~/calcu-clean/data --extensions-dir ~/calcu-clean/extensions \
     --install-extension ~/Downloads/calcu-debug-1.1.0.vsix
code --user-data-dir ~/calcu-clean/data --extensions-dir ~/calcu-clean/extensions \
     ~/calcu-clean/projects
```

On macOS, if the terminal doesn't know `code`, use
`"/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code"` in its place. VS Code starts as if new, with
the sign-in page ([VS Code](#12-vs-code)). `~/calcu-clean` holds only this test: its settings, the extension and the
projects you made in it. Delete the folder when you are done.

**What the result means.**

- **It works there:** an entry in your own configuration is the cause. Look through the table in
  [A.1](#a1-it-doesnt-work-and-i-dont-know-why) again, or reset the settings ([A.3](#a3-reset-the-settings)). You can
  also keep working in the clean profile.
- **It fails there too:** your configuration is not the cause, so a reset doesn't help. Look at
  [Problems and messages](#a4-problems-and-messages), then
  [report it](https://github.com/tinue/Calc-U-SDK/issues) with the exact message and the versions of VS Code, the
  extension and the app.

#### A.3 Reset the settings

A reset puts VS Code back to its defaults. Resets 2 and 3 affect **everything you do in VS Code**, not only Calc-U
projects. Do them one at a time, and stop when **F5** works.

Nothing is deleted here: you rename the old file or folder, and VS Code makes a new one. To undo a reset, rename it
back.

Before you start:

- Save or close every file. VS Code remembers unsaved files, and brings back even an unsaved `launch.json` that you
  removed.
- If you use Settings Sync, turn it off. It can bring the old settings back, or carry the reset to your other
  computers.
- Quit VS Code: **Code ▸ Quit Visual Studio Code** on macOS, **File ▸ Exit** on Windows and Linux.

These are the folders for resets 2 and 3. With VSCodium, read `VSCodium` for `Code`. A Flatpak keeps the folder under
`~/.var/app/`.

| System | Folder |
|---|---|
| macOS | `~/Library/Application Support/Code/User` |
| Linux | `~/.config/Code/User` |
| Windows with WSL | `%APPDATA%\Code\User`, on Windows |

**Reset 1: this folder only.** In a terminal, in the folder you opened (on Windows, in WSL):

```sh
mv .vscode .vscode.bak
```

- **You lose**, for this folder only: its launch configurations, its settings, its own tasks (`tasks.json`) and its
  extension recommendations. If there is no `.vscode`, skip this reset.
- **Undo:** quit VS Code, and run `rm -r .vscode` if a new one is there; it holds only what was written since the
  reset. Then run `mv .vscode.bak .vscode`.

**Reset 2: your user settings.**

On macOS:

```sh
cd ~/Library/Application\ Support/Code/User
mv settings.json settings.json.bak
```

On Linux:

```sh
cd ~/.config/Code/User
mv settings.json settings.json.bak
```

On Windows, in PowerShell:

```powershell
cd $env:APPDATA\Code\User
Rename-Item settings.json settings.json.bak
```

- **You lose**, in all projects: every setting you ever changed, such as the color theme, the font and the settings of
  other extensions, and launch configurations kept in the user settings. Extensions, key bindings and the files of
  your projects stay.
- **Undo:** quit VS Code, delete the new `settings.json` if there is one, and rename `settings.json.bak` back to
  `settings.json`.

You don't have to choose between old and new. Open `settings.json.bak` in VS Code, and copy the lines you want to keep
into the new file, a few at a time. The one that breaks **F5** again is the cause.

In WSL, there can be a second file with settings for that Linux: `~/.vscode-server/data/Machine/settings.json`. Rename
it the same way.

**Reset 3: the whole `User` folder.** Do this only if reset 2 didn't help. The folder holds more than settings:

| In `User` | Holds |
|---|---|
| `settings.json` | your settings |
| `keybindings.json` | shortcuts you changed |
| `snippets/`, `tasks.json` | your own text snippets and tasks |
| `profiles/` | the settings of all other profiles |
| `globalStorage/` | what VS Code and the extensions remember: layout, sign-ins, data of other extensions |
| `workspaceStorage/` | per folder: breakpoints, watch expressions, the configuration you chose, chats |
| `History/` | the older versions of files you saved, which the Explorer's **Timeline** shows |

On macOS:

```sh
cd ~/Library/Application\ Support/Code
mv User User.bak
```

On Linux:

```sh
cd ~/.config/Code
mv User User.bak
```

On Windows, in PowerShell:

```powershell
cd $env:APPDATA\Code
Rename-Item User User.bak
```

- **You lose**, in all projects: everything in the table. VS Code starts as if new, with the sign-in page. The
  installed extensions and your projects' files stay, because they are elsewhere.
- **Undo:** quit VS Code, rename the new `User` to `User.new`, and rename `User.bak` back to `User`.

Keep the `.bak` until you are sure that you don't need it. If **F5** still fails after reset 3, uninstall **Calc-U
Debugger** in the Extensions view, reload the window and install the `.vsix` again.

#### A.4 Problems and messages

**Installing**

| Problem | What to do |
|---|---|
| The commands don't show up, *No matching commands* | Most often the folder isn't trusted: click **Restricted Mode** at the bottom left, then **Trust** ([Open a folder and trust it](#52-open-a-folder-and-trust-it)). Otherwise the extension is disabled or missing: check the Extensions view, run **Developer: Reload Window** |
| *Restricted Mode is intended for safe code browsing* | The folder isn't trusted: click **Manage**, then **Trust** |
| **Calc-U Debugger** is grey in the Extensions view | The folder isn't trusted, or the extension is disabled: trust the folder, or click **Enable** on the extension's page |
| The extension is missing in one window, but there in another | The other window has another profile, or is connected to WSL: install the `.vsix` in this window too |
| VS Code asks you to sign in | Not needed for the debugger: choose **Continue without Signing In**, and close the **Chat** area |
| Two *Create Debug Project…* commands with the same name, or odd errors | An old *Calc-U-1403 Debugger* or *Calc-U-1600 Debugger* is installed: uninstall it, reload the window |
| `code: command not found` | The terminal doesn't know VS Code: see [The extension](#13-the-extension), route B, step 2. Route A doesn't need it |
| `found no VS Code or VSCodium`, and the VS Code step is skipped | No editor command: install it ([The extension](#13-the-extension), route B), open a new terminal, run `./install.sh` again; for an editor started otherwise, set `CALCU_CODE` |
| `cuasm: no release binary for …` | No binary for this system (e.g. an Intel Mac): install Rust from [rustup.rs](https://rustup.rs) and run `./install.sh` again |
| `… the download's SHA-256 is …, expected …: not installed` | Damaged download: run `./install.sh` again; if it repeats, [report it](https://github.com/tinue/Calc-U-SDK/issues) |
| `install.sh` says an app is *not found* | Fine for the debugger: it finds the app by its port, wherever it runs. For the Testkit, name it: `CALCU_APP_1600=~/Apps/Calc-U-1600.AppImage` |

**Starting a session**

| Problem | What to do |
|---|---|
| `connect ECONNREFUSED 127.0.0.1:32168` | No debug server: start the app and switch it on ([Switch on the emulator's debug server](#10-switch-on-the-emulators-debug-server)). Check that the app and `c1600.port` have the same port |
| The same message on Windows, with the app's server on | WSL doesn't reach Windows on `127.0.0.1`: switch on mirrored networking ([VS Code](#12-vs-code)) |
| `Open a folder first (File ▸ Open Folder…): the project is made in it.` | No folder is open: open one, then run the command again |
| `Open the .asm file to debug in the editor first.` | Another file or view is active: click into the `.asm` file, then press **F5** |
| **F5** changes the volume or shows the desktop | macOS took the key: hold **fn**, or use the buttons ([Use the function keys on a Mac](#57-use-the-function-keys-on-a-mac)) |
| **F5** asks **Select debugger** | Another extension debugs this kind of file too: choose *Calc-U-1600*. If it offers other debuggers only, open the `.asm` in the editor first, and check that the folder is trusted |
| **F5** starts the wrong program, the wrong model or another debugger | There is a `launch.json` in the folder, or a `"launch"` block in your user settings: remove it, or start *Debug current file* by name ([What a launch configuration is](#8-what-a-launch-configuration-is)) |
| `… was made by an older Calc-U SDK and no longer works. Delete, …?` | Old launch configuration: choose **Delete**, then make the project again; your `.asm` files stay |
| `… this extension needs 1.0. Update the app …` | Old app: install the current one from [calc-u.org](https://calc-u.org) |
| `… this extension needs 1.0. Update the Calc-U SDK.` | Old extension: install the current one ([Update](#23-update-or-uninstall)) |
| `Build: main.asm: 1 error; see the Problems view` | The source doesn't assemble: fix the errors the Problems view lists |
| `<file> is for the PC-1262; Calc-U-1600 debugs it on …` | The app doesn't have that model: check `.machine` ([Machines](#25-machines)) |
| After a change to `.machine`, the program runs on the old model and fails | The session keeps its machine: press **Shift+F5**, then **F5** ([Choose the machine](#12-choose-the-machine-a-program-runs-on)) |
| `Calc-U-1600 already has a debugger attached.` | Another session holds the app: stop it with **Shift+F5**, or **Disconnect** in the app's **Settings ▸ Debugger** |

**While you debug and edit**

| Problem | What to do |
|---|---|
| The registers don't show | Another view is open: choose **View ▸ Run** |
| You saved an edit, but the machine runs the old program | The edit was refused: the warning *Not applied: …* says why ([Edit and continue](#31-edit-and-continue)). In a ROM extension, use **Restart** |
| Breakpoints can't be set (grey dots) in an `.asm` | Another extension took `.asm` files: click the language in the status bar and choose **cuasm**, or set `"debug.allowBreakpointsEverywhere": true` |
| An `.include` isn't found | The file isn't beside the source: move it into the project's folder ([Keep a program in several files](#14-keep-a-program-in-several-files)). `c1600.includeDirs` no longer has an effect |
| A source gets no error marks at all | It names no `.cpu` or `.machine`: add them ([Machines](#25-machines)) |
| A C variable shows `<not available here>` | It's in a register that has another value at this line: step on, or see [Why a C variable can be unavailable](#47-why-a-c-variable-can-be-unavailable) |
| An edit of a `.c` file has no effect | C programs have no edit and continue: press **Restart** |
| SDCC's keywords (`__at`, `__naked`) have red marks in a C source | Microsoft's C/C++ extension doesn't know them: copy `.vscode/c_cpp_properties.json` and `.vscode/sdcc-keywords.h` from a new C project |
| A key click on the calculator does nothing while stepping | The ROM didn't scan: step over the call that reads the key, then click ([Why a key click gets lost](#44-why-a-key-click-gets-lost-between-two-steps)) |
| Stepping into the ROM shows a short file named like `C00E.asm` | No ROM source covers that code: the extension disassembled it on the spot ([ROM sources](#37-rom-sources)) |

### B Words used in this manual

| Word | Meaning |
|---|---|
| app, emulator | Calc-U-1600, the desktop program that emulates the calculator |
| clean start | the bundled preset that sets up a plain machine for **Debug current file** |
| Command Palette | the search field for all commands of VS Code: **View ▸ Command Palette…** |
| debug server | the part of the app that VS Code talks to, on 127.0.0.1, port 32168 |
| Debug Console | the view below the editor that shows what the debugger reports and takes expressions |
| Debug current file | the configuration F5 uses without a `launch.json`: the `.asm` in the editor, on a model it names |
| edit and continue | an edit that goes into the running machine in place, without a restart |
| editor | the middle of the VS Code window, where the open files are |
| Explorer | the view at the left that lists the files of the open folder |
| extension | Calc-U Debugger, the SDK's VS Code extension |
| far call | on the PC-1403 and PC-1600, a call that switches the ROM bank before it jumps |
| include | a file such as `PC1403.inc` that a program reads with `.include`: the ROM's routines and RAM by name |
| launch configuration | an entry in `.vscode/launch.json` that says what F5 starts and how |
| preset | a file that describes a machine: the model, its modules, its memory, and what to load at start |
| Problems | the view below the editor that lists the errors and warnings of your sources |
| profile | a set of VS Code settings and extensions with a name; you can have several |
| project preset | a preset of the project's own, in `.calcu/` or beside the source, that replaces the clean start |
| Restricted Mode | the state of VS Code in a folder you haven't trusted: Calc-U Debugger and all debugging are off |
| ROM extension | code in a ROM module on the 60-pin bus, which the calculator's ROM calls |
| ROM source | the commented disassembly of a ROM, which VS Code shows when you step into the ROM |
| Run and Debug | the view at the left with the registers, the call stack and the breakpoints |
| SDCC | a C compiler for small processors, among them the Z80 |
| session | the time from **F5** to **Shift+F5**, during which VS Code is attached to the app |
| user settings | the `settings.json` that holds for every folder you open |
| `.vsix` | the file an extension comes in, when it isn't from the Marketplace |
| workspace | the folder that is open in VS Code |
| workspace settings | the `.vscode/settings.json` of the open folder; it wins over the user settings |
