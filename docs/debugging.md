# Debugging a program

VS Code does the editing and the debugging; the emulator runs the machine. They talk over a local network port, so
the emulator must be running, with its debug server switched on, before you press F5.

```
 VS Code + Calc-U Debugger  ──── 127.0.0.1:32140 / 32168 ────  Calc-U-1403 / Calc-U-1600
 your .asm, cuasm built in                                      the emulated machine
```

## 1. Start the emulator and switch on its debug server

1. Start **Calc-U-1403** (for the PC-1403H, PC-1403, PC-1401 and PC-1402) or **Calc-U-1600** (for the PC-1500,
   PC-1500A and PC-1600). Which model it shows
   doesn't matter: the debugger sets up the machine it needs.
2. Open the settings: **File ▸ Settings…** on Windows and Linux; on macOS **Calc-U-1600 ▸ Settings…** in the
   application menu, or `Cmd+,`.
3. Go to the **Debugger** page and turn **Debug server (DAP)** on.
4. Leave the **Port** as it is: **32140** for Calc-U-1403, **32168** for Calc-U-1600. The **Status** line says
   whether the server is listening and whether a debugger is attached.

The app remembers the setting: from now on its debug server is on whenever it runs.

**Once, without changing the settings:** start the app with `--dap <port>`; the server is on for that run only.

```sh
open -a Calc-U-1600 --args --dap 32168                 # macOS
Calc-U-1600-linux-x86_64.AppImage --dap 32168          # Linux
"C:\Program Files\Calc-U-1600\Calc-U-1600.exe" --dap 32168   # Windows (where the installer put it)
```

**Another port:** if 32140 or 32168 is taken on your computer, choose another port (1024 to 65535) in the app and set
the same one in VS Code: **Settings ▸** search *c1403.port* or *c1600.port*.

## 2. Open the program in VS Code

Open the **folder** that holds the program (**File ▸ Open Folder…**), then the `.asm` file in it. A folder, rather
than a lone file, lets VS Code keep your breakpoints and lets the extension find a project's machine settings.

Every `.asm` file gets the **cuasm** language: colours, `Cmd+/` / `Ctrl+/` to comment lines, breakpoints, and errors
in the **Problems** view while you type (`Cmd+Shift+M` / `Ctrl+Shift+M`).

A program the debugger can run says which machines it is for in its first lines, each model by name
(`.machine pc1500, pc1500a` for both); F5 offers only those, and starts at once when one is left:

| Machine | The source says | Debugged in |
|---|---|---|
| PC-1403H, PC-1403, PC-1401, PC-1402 | `.cpu sc61860` and `.machine pc1403h` (`pc1403`, `pc1401`, `pc1402`) | Calc-U-1403 |
| PC-1500A, PC-1500 | `.cpu lh5801` and `.machine pc1500a` (`pc1500`) | Calc-U-1600 |
| PC-1600 | `.cpu z80` and `.machine pc1600` | Calc-U-1600 |

It also needs an address (`.org`) in memory that BASIC leaves alone. The programs *Create Debug Project…* makes
([Starting a new project](new-project.md)) have all of that. For a program from elsewhere, see
[A program that isn't yours](#a-program-that-isnt-yours) below.

## 3. Press F5

With the `.asm` file in the editor, press **F5** (or **Run ▸ Start Debugging**). The extension

1. assembles the program, in memory: nothing is written to disk. An error stops here and shows in the Problems view;
2. connects to the app and checks its version;
3. has the app set up a clean machine: a cold start of the model, BASIC moved out of the program's way;
4. loads the program, starts it with `CALL`, and stops at its first instruction.

VS Code now shows the yellow arrow at that line, the **Debug toolbar** at the top, and the **Run and Debug** view at
the left with the registers, the call stack and your breakpoints.

**Which machine:** F5 offers the machines the source's `.machine` names, and starts at once when one is left. Of
several, it takes the one the project has settings for (a `.calcu/` folder, made by *Create Debug Project…*);
without one it asks. If VS Code first asks which debugger to use, choose *Calc-U-1403* or *Calc-U-1600*.

**The machine stays for the whole session.** A session keeps the machine it started on until you disconnect
(Shift+F5), even after the program has ended. Running the program again in that session (play in the Debug toolbar,
or Build & Load) loads it on that machine, whatever `.machine` now says. So after a change to `.machine`, stop the
session first, then press F5. For example: `memtest.asm` starts on the PC-1500 and runs to its end; without
disconnecting, you change it to `.machine pc1500a` and press play: the program loads on the PC-1500 again, and fails
there.

You can also pick the configuration in the **Run and Debug** view (`Cmd+Shift+D` / `Ctrl+Shift+D`): its list has
*Calc-U-1403: Debug current file on PC-1403H* (*… on PC-1403*, *PC-1401*, *PC-1402*), *Calc-U-1600: Debug current
file on PC-1600* (*… on PC-1500A*, *PC-1500*), and
*Reset and stop* for each app.

## 4. Step, run, stop

| Key | Does |
|---|---|
| **F5** | run on, to the next breakpoint |
| **F10** | Step Over: one line; a `call` runs to its return |
| **F11** | Step Into: one line, into a `call` |
| **Shift+F11** | Step Out: run to the return of the current routine |
| **F6** | Pause: stop wherever the machine is |
| **Shift+F5** | Stop debugging. The machine keeps running in the app |
| **Cmd+Alt+L** / **Ctrl+Alt+L** | **Build & Load**: assemble again, set up a clean machine, start the program again, without ending the session |
| **Shift+Alt+F11** | Step Into (Verbose), PC-1403 only: also stops inside the ROM's switching between banks |

**Into the ROM.** Step Into on a call of a ROM routine (`call PROMPT_LCD`) opens the ROM's **commented source** at
that routine: its header says what it does, what it expects and what it returns. Step on through it, set breakpoints
in it, or Step Out back to your program. On the PC-1403, Step Into goes straight through the far-call switching to
the routine in its bank, and Step Out comes back behind the far call.

**Keys on the calculator.** Click the calculator's keys in the app's window. A key is down only as long as you hold
it, and the ROM reads the keyboard only while the machine runs, so a key click between two single steps gets lost.
Step **over** a call that waits for a key (F10), then click the key: the machine runs until the call returns.

## 5. Breakpoints

Click left of a line number to set a breakpoint (a red dot); click again to remove it. Breakpoints work in your
sources and in the ROM sources.

Right-click a breakpoint ▸ **Edit Breakpoint…** for

- a **condition**: stop only when an expression is true, e.g. `a == 0x41`;
- a **hit count**: stop at the n-th time;
- a **log message**: write a line to the Debug Console instead of stopping, e.g. `A is {a}`.

**Data breakpoints** stop when memory is written: right-click a value in the **Variables** view ▸ **Break on Value
Change**.

## 6. Registers and memory

While the machine is stopped:

- **Variables** shows the CPU's registers and flags. Double-click a register (or right-click ▸ **Set Value**) to change
  it.
- A register that holds an address has a small **binary icon**: it opens memory at that address in a hex view, where
  you can also change bytes of RAM. The first time, VS Code offers to install Microsoft's *Hex Editor* extension, which
  it needs for this.
- The **Debug Console** (`Cmd+Shift+Y` / `Ctrl+Shift+Y`) evaluates expressions: a register (`a`, `hl`), a label of
  your program or of the ROM, `[addr]` for a byte, `w[addr]` for a word, and on the PC-1403 `#[addr]` for the CPU's
  internal RAM. Hover a label or register in the editor to see its value.
- **Watch** keeps expressions you want to see at every stop.
- **Call Stack** shows where you are, named by the labels of your program and of the ROM.

## 7. Edit and continue

You don't need to restart after a change. While a session runs:

- **Save** the file (`Cmd+S` / `Ctrl+S`): the change goes into the machine at once, in place. RAM, registers and the
  stack stay as they are.
- While the machine is stopped, the yellow arrow moves with its line. A change that deletes or rewrites the line the
  machine is stopped on is refused, and the old code stays.
- When an edit moves labels, the Debug Console says from which label on. Return addresses on the stack, and addresses
  your program stored in RAM, still point to the old places: if in doubt, **Build & Load** starts cleanly.

The setting `c1403.liveApply` / `c1600.liveApply` chooses when edits go in: `onSave` (the default), `onEdit`
(shortly after each change that assembles) or `manual` (only with the command **Apply Edits**).

## 8. Navigate the code

- **Go to definition:** `Cmd`-click (`Ctrl`-click) a label, constant or macro, or press **F12**. A ROM routine or
  variable from the include goes on to its place in the commented ROM source.
- **Find all references:** `Shift+F12`.
- **Hover** a name: its value, where it is defined, and for a ROM name both the include line and the ROM source.
- The file name in an `.include` line is a link.

## 9. More commands

In the Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`), each for *Calc-U-1403* and *Calc-U-1600*:

| Command | Does |
|---|---|
| **Build & Load** | assemble, clean machine, start again |
| **Apply Edits** | send the current edits into the running machine (for `liveApply: manual`) |
| **Reset & Stop** | the calculator's reset, then stop at its first instruction |
| **All Reset & Stop** | a cold start (memory cleared), then stop |
| **Create Debug Project…** | a new project from a template ([Starting a new project](new-project.md)) |

## A program that isn't yours

A source written for another assembler (sc61, sdas, zasm, TASM) has to be converted first; cuasm does that
([Reference ▸ cuasm on the command line](reference.md#cuasm-on-the-command-line)):

```sh
cuasm convert --from zasm their.asm -o their-cuasm.asm
```

Then add `.cpu` and `.machine` (see [step 2](#2-open-the-program-in-vs-code)) if they are missing. F5 runs it on the
machine the extension brings:

| Machine | Free for your code |
|---|---|
| PC-1403H | `&8030` to `&882F`: BASIC is moved behind it |
| PC-1403 | `&E030` to `&E82F`: BASIC is moved behind it |
| PC-1401 | `&3800` to `&3FFF`: BASIC is moved behind it |
| PC-1402 | `&2000` to `&27FF`: BASIC is moved behind it |
| PC-1500A | no memory module unless the source names one; `&7C01` up is the usual place (the template's) |
| PC-1500 | no memory module unless the source names one; `&40C5` up, or `&0112` up with `.mem ce163f` (after its bank code) |
| PC-1600 | a plain machine, no modules unless the source names them; `C0C5H` up is the usual place (the template's) |

The memory module the source names is plugged in before the machine starts: `.mem ce155` puts a CE-155 into the
PC-1500's slot, `.mem1` and `.mem2` fill the PC-1600's slots 1 and 2. Where a directive lists several modules
(`.mem ce163f, ce1638`), the first is plugged in. A preset of your own (below) gets the source's module too; it
replaces whatever the preset puts into that slot.

A program that needs something else (a printer, BASIC lines, a ROM extension) needs its own
machine description: a **preset** next to it, named like the source (`their.pc1600` beside `their.asm`) or
`.calcu/debug.pc1600`. Start from the one *Create Debug Project…* writes for a ROM extension, and see the app's help,
chapters *Presets* and *Debugger* (**Help** menu).

## Troubleshooting

| Problem | What to do |
|---|---|
| `connect ECONNREFUSED 127.0.0.1:32168` (or `:32140`) | the app is not running, or its debug server is off: [step 1](#1-start-the-emulator-and-switch-on-its-debug-server). Same port in the app and in `c1403.port` / `c1600.port`? |
| *Calc-U-1600 … is older than …, which this extension needs* | update the app |
| F5 asks for a debugger or offers *launch.json* templates | the file in the editor isn't an `.asm`, or VS Code wants a choice: pick *Calc-U-1403* / *Calc-U-1600* |
| F5 says the file has errors | see the Problems view; the session starts once it assembles |
| Breakpoints can't be set (grey dots) in an `.asm` | another extension took `.asm` files: click the language name in the status bar and choose **cuasm**, or set `"debug.allowBreakpointsEverywhere": true` |
| An `.include` is not found, or the source isn't checked at all | the source needs its `.cpu` / `.machine` lines: they tell the extension which app it belongs to, and so which SDK includes to search. Your own includes go beside the source, in the project's folder |
| *… was made by an older Calc-U SDK and no longer works. Delete, then create the project again?* | the SDK's launch configuration format changed: choose **Delete**, then make the project again with *Create Debug Project…* (your `.asm` files stay) |
| After a change to `.machine`, the program still runs on the old model, and fails | the session still uses the machine it started on: stop it (Shift+F5), then press F5: [Which machine](#3-press-f5) |
| A key click on the calculator does nothing while stepping | step over the call that reads the key (F10), then click: [Keys on the calculator](#4-step-run-stop) |
| Stepping into the ROM shows a short disassembly named like `C00E.asm` | no ROM source covers that code (e.g. on a model the SDK has no source for): the extension disassembles the routine on the spot |
