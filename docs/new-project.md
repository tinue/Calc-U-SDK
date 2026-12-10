# Starting a new project

*Create Debug Project…* makes a folder with a small program that assembles and runs as it is. You change it from
there. This page assumes the [installation](installation.md) is done and the emulator's debug server is on
([Debugging, step 1](debugging.md#1-start-the-emulator-and-switch-on-its-debug-server)).

## 1. Create the project

1. In VS Code, open the folder you keep your projects in (**File ▸ Open Folder…**). The project becomes a new folder
   inside it.
2. Open the Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`) and run **Calc-U-1403: Create Debug Project…** or
   **Calc-U-1600: Create Debug Project…**.
3. Choose what you are going to write:

   | App | Choice | What you get |
   |---|---|---|
   | Calc-U-1403 | **PC-1403H program** | SC61860 code at `&8030`; BASIC is moved behind it |
   | Calc-U-1600 | **PC-1600 program** | Z80 code at `C0C5H` |
   | Calc-U-1600 | **PC-1500A program** | LH5801 code at `&7C01`, the machine-code area every PC-1500A has |
   | Calc-U-1600 | **PC-1600 ROM extension** | a ROM module in page 1, bank 6 of the 60-pin bus, called by the ROM at power-on |
   | Calc-U-1600 | **PC-1500 ROM extension** | RENUM, a new BASIC command, in a ROM at `&8800` on the bus: a complete example |

4. Give the project a name, e.g. `hello`. If the workspace has several folders, VS Code first asks which one to put it
   in.

The extension makes:

```
hello/
  main.asm          the program, with a header that explains it
  .gitignore        the build outputs: *.bin, *.dbg.json, *.lst, the machine's file
  .calcu/           ROM extensions only: debug.pc1600 or debug.pc1500a, the machine with your ROM plugged in
```

There is no `launch.json` and no `tasks.json`: F5 works on the `.asm` in the editor. There is no copy of the include
either: the extension finds the SDK's.

Rename `main.asm` as you like, and add more source files beside it. A ROM extension's `.calcu/debug.*` file names
`../main.bin`: rename that too if you rename the source.

## 2. Run it

Open `main.asm` and press **F5**. The program stops at its first instruction; F5 again lets it run. The programs show
**HELLO, WORLD!** on the calculator's display until you press a key on it, then return to BASIC.

For a PC-1600 or PC-1500A program F5 asks which machine to use: choose the one you made the project for.

A **ROM extension** starts differently. F5 builds `main.bin`, plugs it into the machine described in
`.calcu/debug.*` and powers on:

- **PC-1600:** `boot: debug` in `.calcu/debug.pc1600` runs the power-on under the debugger. Set a breakpoint in
  `MODRESET` before F5, and it stops there when the ROM's module scan calls it.
- **PC-1500:** the machine gets a sample BASIC program and types `RENUM 100,,10`. Set a breakpoint on `RENUM` (or any
  line) first.

Everything in [Debugging a program](debugging.md) works here: stepping, breakpoints, registers, edits that go into
the running machine.

## 3. Write your program

### The first lines

Every source starts by naming its CPU and machine, then reads the machine's include:

```asm
          .cpu     sc61860          ; PC-1403H
          .machine pc1403h
          .include "PC1403.inc"
```

| Machine | `.cpu` | `.machine` | `.include` |
|---|---|---|---|
| PC-1403H | `sc61860` | `pc1403` | `"PC1403.inc"` |
| PC-1500A | `lh5801` | `pc1500` | `"PC1500.inc"` |
| PC-1600 | `z80` | `pc1600` | `"PC1600.inc"` |

`.entry` names where the program starts and `.usage` the line a transfer tool shows after loading it; the templates
show how. The assembler's syntax (instructions, directives, macros, expressions) is in cuasm's
[syntax guide](https://github.com/tinue/Calc-U-Asm/blob/main/docs/syntax.md).

### Names from the include, never your own addresses

The include gives every ROM routine, system RAM location and I/O port its name from the commented ROM, e.g.
`PROMPT_LCD` on the PC-1403. **Use those names; don't write ROM or RAM addresses as numbers, and don't define them
with your own `.equ`.** That way your program reads like the ROM's documentation, hovering a name shows its comment,
and `F12` takes you into the ROM's source.

Includes per machine (all in the SDK's `machines/<machine>/include/`):

| File | Holds |
|---|---|
| `PC1403.inc` | the PC-1403H: ROM routines (banked ones through their far-call slots), system RAM, the CPU's internal RAM |
| `PC1500.inc` | the PC-1500/1500A names that are the same in the ROMs A01, A03 and A04: use this one |
| `PC1500-A01.inc`, `-A03.inc`, `-A04.inc` | all names of one ROM revision, for a program that runs only on it |
| `CE150.inc`, `CE158.inc` | the printer/plotter and the RS-232/parallel interface |
| `PC1600.inc` | the PC-1600 names the new and the old ROM share: use this one. Call a banked routine with `farcall NAME` |
| `PC1600-NEW.inc`, `PC1600-OLD.inc` | all names of one ROM version |
| `PC1600-LH5803*.inc` | the PC-1600's second CPU, the LH5803 |

Take one kind per program: `PC1500.inc` or one revision's file, never both (the same for the PC-1600).

A name you need and the include lacks: look the routine up in the ROM source (below) and
[report the missing name](https://github.com/tinue/Calc-U-SDK/issues), so the include gets it under the ROM
source's name.

### Finding ROM routines

- **Hover and F12** on any name of the include.
- **Search the commented ROMs.** The ROM sources are inside the extension; to search them yourself, use the SDK's
  files ([installation route A, step 3](installation.md#route-a-download-a-release) or a clone), folder
  `machines/<machine>/disasm/`. Search by name or address (`Cmd+Shift+F` / `Ctrl+Shift+F` with the SDK open in
  VS Code). Each routine's header gives its interface: *Entry parameters*, *Modified registers*, *Error
  conditions*. Keep to it: the registers it changes are lost. Lines marked `***` are known ROM bugs and quirks.
- **Step into it.** F11 on the call shows the routine's source with the machine's real registers.
- **The machine references** [PC-1600-Ref](https://github.com/tinue/PC-1600-Ref) (PC-1500, PC-1500A, PC-1600) describe
  memory maps, CPUs, ROM routines and peripherals.

### More than one file

`.include "other.asm"` reads a file beside the source. Keep all of a project's files in its one folder, no
subfolders: the emulators assemble a dropped `.asm` (or a preset's `program: file:`) with that folder and the SDK's
built-in includes (`PC1600.inc`, …) only. In the browser version of an emulator a source has only itself and the
built-in includes: put the rest into the one file. Spell an include as its file is named, capitals included: on
macOS the disk finds `Defs.inc` for `defs.inc`, but the editor's unsaved changes and its error marks do not.
Errors in an included file show in the Problems view too, and F12 and Find All References work across files.

## 4. Build files for a real machine

The debugger never writes files for a program. To get them, run the build: **Terminal ▸ Run Build Task…**
(`Cmd+Shift+B` / `Ctrl+Shift+B`) ▸ **cuasm: build current file**. Beside the source it writes

| File | What |
|---|---|
| `main.bin` | the plain bytes |
| `main.dbg.json` | the debug info (addresses, labels, lines) |
| `main.tap` | PC-1403H: the tape image; on the machine `CLOAD M`, then `CALL &8030` |
| `main.ce158.bin` | PC-1500/1500A: the file for the CE-158 interface |
| `main.pc1600.bin` | PC-1600: the file for the PC-1600's serial port |

To send them to a real calculator, use [Sharp-Data-Exchange](https://github.com/tinue/Sharp-Data-Exchange)'s `sde`:
`sde put main.asm` sends the program in the form its `.machine` loads and prints how to start it.

cuasm on the command line writes the same files: see
[Reference ▸ cuasm on the command line](reference.md#cuasm-on-the-command-line).

## 5. Keep the project

The project folder is self-contained: put it under version control as it is (the `.gitignore` keeps the build outputs
out). It doesn't depend on where the SDK is: the extension brings the includes.

When a new SDK changes the format of launch configurations you wrote yourself, VS Code offers to delete them
when you open the folder; make them again, or rely on F5 without one. Your sources are never touched.

## Next

- [Debugging a program](debugging.md): everything the debugger does.
- [Testing from Python](testing/README.md): run the program in pytest, check the display and memory.
- [AGENTS.md](../AGENTS.md): the rules the SDK's own programs follow, worth reading before you write a larger one.
