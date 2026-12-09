# Calc-U-SDK documentation

Calc-U-SDK lets you write machine code for the Sharp PC-1403H/PC-1403, PC-1500/PC-1500A and PC-1600 in VS Code
and debug it in the Calc-U emulators. This page gets you from nothing to a program stopped at its first line; the
pages below explain each step in full.

| Page | What it covers |
|---|---|
| [Installation](installation.md) | what to install, in which order; updating; removing older extensions |
| [Debugging a program](debugging.md) | the emulator's debug server, F5, stepping, breakpoints, registers and memory, edit and continue, the ROM's source |
| [Starting a new project](new-project.md) | *Create Debug Project…*, the templates, the include files, finding ROM routines, running the program on a real machine |
| [Testing from Python](testing/README.md) | pytest tests that drive the emulator without a window |
| [Reference](reference.md) | what is in the SDK, cuasm on the command line, the extension's settings, checking the SDK |

## Quick start

1. **Install the emulator.** Download Calc-U-1403 (PC-1403H) or Calc-U-1600 (PC-1500A, PC-1600) for your system
   from [calc-u.org](https://calc-u.org), and install it. The ROMs are inside it.
2. **Install VS Code** from [code.visualstudio.com](https://code.visualstudio.com).
3. **Install the extension.** From the latest
   [Calc-U-SDK release](https://github.com/tinue/Calc-U-SDK/releases/latest), download `calcu-debug-<version>.vsix`.
   In VS Code: Extensions view ▸ **⋯** ▸ **Install from VSIX…**, choose the file. If you have the old
   *Calc-U-1403 Debugger* or *Calc-U-1600 Debugger* extension, uninstall it.
4. **Switch on the emulator's debug server.** Start the app, open **Settings… ▸ Debugger** and turn **Debug server
   (DAP)** on.
5. **Make a project.** In VS Code, open an empty folder (**File ▸ Open Folder…**), press `Cmd+Shift+P`
   (`Ctrl+Shift+P`), run **Calc-U-1403: Create Debug Project…** (or **Calc-U-1600: …**), choose a program and give it
   a name.
6. **Debug it.** Open `main.asm` in the new folder and press **F5**. The program is assembled and loaded into the
   emulator, and VS Code stops at its first line. Step with **F10** and **F11**; **F5** runs on. The calculator shows
   HELLO, WORLD! until you press a key on it.

Something not working? Each page ends with the problems people run into; start with
[Installation ▸ Troubleshooting](installation.md#troubleshooting) and
[Debugging ▸ Troubleshooting](debugging.md#troubleshooting).

## Words used in these pages

| Word | Meaning |
|---|---|
| **app**, **emulator** | Calc-U-1403 or Calc-U-1600, the desktop program that emulates the calculator |
| **extension** | *Calc-U Debugger*, the SDK's VS Code extension |
| **cuasm** | the assembler. The extension has it built in; the command-line version comes with `install.sh` |
| **include** | a file such as `PC1403.inc` that your program reads with `.include`: the ROM's routines and RAM by name |
| **ROM source** | the commented disassembly of a ROM, which VS Code shows when you step into the ROM |
| **preset** | a file that describes a machine: the model, modules, memory, what to load. The app's help explains presets |
| **debug server** | the part of the app VS Code talks to, on 127.0.0.1 (port 32140 for Calc-U-1403, 32168 for Calc-U-1600) |
