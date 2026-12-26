# Calc-U Debugger

Debug machine code for Sharp pocket computers in VS Code, on the Calc-U emulators: breakpoints, single steps,
registers and memory, edits that go into the running machine, and a step into the ROM's commented source.

| Machine | CPU | Emulator |
|---|---|---|
| PC-1403H, PC-1403, PC-1401, PC-1402, PC-1421, PC-1460, PC-1360, PC-1475, PC-1350, PC-1350J, PC-1261 | SC61860 | Calc-U-1600 |
| PC-1500, PC-1500A | LH5801 | Calc-U-1600 |
| PC-1600 | Z80 (SC7852) and LH5803 | Calc-U-1600 |

For the PC-1600 it also [debugs C programs](https://github.com/tinue/Calc-U-SDK/blob/main/docs/debugger/manual.md#111-debug-a-c-program)
built with SDCC and pc1600-sdk, on macOS and Linux.

The extension is part of [Calc-U-SDK](https://github.com/tinue/Calc-U-SDK). It brings the assembler Calc-U-Asm,
the include files, the commented ROM sources and the project templates.

## Quick start

1. Install Calc-U-1600 from [calc-u.org](https://calc-u.org), start it, open **Settings… ▸
   Debugger** and turn **Debug server (DAP)** on.
2. Open a folder in VS Code. If it shows *Restricted Mode*, click **Manage ▸ Trust**: the extension is off until then.
   Run **Calc-U-1600: Create Debug Project…** from the Command Palette, choose a program and type a name.
3. With `main.asm` in the editor, press **F5**. VS Code stops at the program's first line.

## Documentation

The [Calc-U Debugger Manual](https://github.com/tinue/Calc-U-SDK/blob/main/docs/debugger/manual.md) covers the
installation, a tutorial that needs no knowledge of VS Code, the tasks, troubleshooting, and every
[setting](https://github.com/tinue/Calc-U-SDK/blob/main/docs/debugger/manual.md#33-settings), command and
[launch configuration key](https://github.com/tinue/Calc-U-SDK/blob/main/docs/debugger/manual.md#34-launch-configurations).
