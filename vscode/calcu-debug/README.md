# Calc-U Debugger

Debug machine code for Sharp pocket computers in VS Code, on the Calc-U emulators: breakpoints, single steps,
registers and memory, edits that go into the running machine, and a step into the ROM's commented source.

| Machine | CPU | Emulator |
|---|---|---|
| PC-1403H, PC-1403, PC-1401, PC-1402 | SC61860 | Calc-U-1403 |
| PC-1500, PC-1500A | LH5801 | Calc-U-1600 |
| PC-1600 | Z80 (SC7852) and LH5803 | Calc-U-1600 |

The extension is part of [Calc-U-SDK](https://github.com/tinue/Calc-U-SDK). It brings the assembler Calc-U-Asm,
the include files, the commented ROM sources and the project templates.

## Quick start

1. Install Calc-U-1403 or Calc-U-1600 from [calc-u.org](https://calc-u.org), start it, open **Settings… ▸
   Debugger** and turn **Debug server (DAP)** on.
2. Open a folder in VS Code and run **Calc-U-1600: Create Debug Project…** (or **Calc-U-1403: …**) from the Command
   Palette. Choose a program and type a name.
3. With `main.asm` in the editor, press **F5**. VS Code stops at the program's first line.

## Documentation

The [Calc-U Debugger Manual](https://github.com/tinue/Calc-U-SDK/blob/main/docs/debugger/manual.md) covers the
installation, a tutorial, the tasks, and every
[setting](https://github.com/tinue/Calc-U-SDK/blob/main/docs/debugger/manual.md#27-settings), command and
[launch configuration key](https://github.com/tinue/Calc-U-SDK/blob/main/docs/debugger/manual.md#28-launch-configurations).
