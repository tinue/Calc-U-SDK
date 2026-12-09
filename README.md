# Calc-U-SDK

Write machine code for Sharp pocket computers and debug it in the [Calc-U](https://calc-u.org) emulators, from
VS Code: breakpoints, single stepping, registers and memory, edits that go into the running machine, and a step into
the ROM that opens the ROM's commented source.

| Machine | CPU | Emulator |
|---|---|---|
| PC-1403H, PC-1403 | SC61860 | Calc-U-1403 |
| PC-1500, PC-1500A | LH5801 | Calc-U-1600 |
| PC-1600 | Z80 (SC7852) and LH5803 | Calc-U-1600 |

The SDK holds:

- **Calc-U Debugger**, the VS Code extension, with the assembler [cuasm](https://github.com/tinue/Calc-U-Asm) built
  in;
- **the ROMs, commented**: annotated disassemblies of every ROM the emulators run, each one reassembling
  byte-identical to its dump;
- **include files** that give your program the ROM's routines, system RAM and I/O by name;
- **project templates**, a small program per machine that runs as it is;
- **a Python test kit**, `calcu-testkit`, to test programs from pytest.

## Documentation

**[The SDK documentation](docs/README.md)** starts with a ten-minute quick start, then covers:

- [Installation](docs/installation.md): the emulator, VS Code, the extension, in that order
- [Debugging a program](docs/debugging.md): the emulator's debug server, F5, stepping, breakpoints, memory
- [Starting a new project](docs/new-project.md): the templates, the includes, ROM routines, real machines
- [Testing from Python](docs/testing/README.md)
- [Reference](docs/reference.md): what is in the SDK, cuasm on the command line, the extension's settings

Calc-U-SDK is not Sharp's: Sharp and the model names are trademarks of Sharp Corporation, which has nothing to do
with this project.

## License

Copyright (C) 2026 Martin Erzberger.

- **Programs** (`tools/`, `install.sh`, `vscode/`, `python/`, the templates) are free software under the
  [GNU General Public License, version 3](LICENSE-GPL).
- **Documents** (the Markdown files) are licensed under
  [Creative Commons Attribution-ShareAlike 4.0 International](LICENSE-CC-BY-SA).
- **The disassemblies and includes** are of Sharp Corporation's firmware; they are here for preservation, emulation
  and writing programs for the machines, as in the ROM repositories. Their comments are ours.
- cuasm keeps its own licence (`toolchain/licenses/` once `install.sh` has run); see [NOTICE](NOTICE).
