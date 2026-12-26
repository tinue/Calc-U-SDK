# Calc-U-SDK

Calc-U-SDK is a developer kit for machine code on Sharp pocket computers. You write the program in VS Code, debug it
in the [Calc-U](https://calc-u.org) emulators, test it from pytest, and let an AI coding agent help with the SDK's
rules.

| Machine | CPU | Emulator |
|---|---|---|
| PC-1403H, PC-1403, PC-1401, PC-1402, PC-1421, PC-1460, PC-1360, PC-1475, PC-1350, PC-1350J, PC-1261 | SC61860 | Calc-U-1600 |
| PC-1500, PC-1500A | LH5801 | Calc-U-1600 |
| PC-1600 | Z80 (SC7852) and LH5803 | Calc-U-1600 |

## Products

### Calc-U Debugger

A VS Code extension that runs your program on an emulated calculator, with breakpoints, single steps, registers and
memory, edits that go into the running machine, and a step into the ROM's commented source. It brings the shared
parts of the SDK: the assembler, the include files that name the ROM's routines, the commented ROM sources and the
project templates.

[Calc-U Debugger Manual](docs/debugger/manual.md)

### Calc-U Testkit

A pytest plugin, `calcu-testkit`, that runs your tests on emulated machines without a window: keys, BASIC lines,
modules and media in, the display, memory, paper and listings out.

[Calc-U Testkit Manual](docs/testkit/manual.md)

### Calc-U Agent Instructions

`AGENTS.md`, the rules an AI coding agent follows when it writes programs with the SDK: ROM names from the include
files, routines looked up in the commented ROMs, the SDK's tools to build and test.

[Calc-U Agent Instructions Manual](docs/agents/manual.md)

## Installing

The Calc-U Debugger installs from a `.vsix` file of the
[latest release](https://github.com/tinue/Calc-U-SDK/releases/latest), and needs nothing else from the SDK. For
the command-line assembler, the Testkit's examples and the ROM sources to search, clone the SDK and run its
installer:

```sh
git clone https://github.com/tinue/Calc-U-SDK.git
cd Calc-U-SDK
./install.sh
```

Each manual's *Install* section has the details. Calc-U-SDK is not Sharp's: Sharp and the model names are trademarks
of Sharp Corporation, which has nothing to do with this project.

## License

Copyright (C) 2026 Martin Erzberger.

- **Programs** (`tools/`, `install.sh`, `vscode/`, `python/`, the templates) are free software under the
  [GNU General Public License, version 3](LICENSE-GPL).
- **Documents** (the Markdown files) are licensed under
  [Creative Commons Attribution-ShareAlike 4.0 International](LICENSE-CC-BY-SA).
- **The disassemblies and includes** are of Sharp Corporation's firmware; they are here for preservation, emulation
  and writing programs for the machines, as in the ROM repositories. Their comments are ours.
- Calc-U-Asm keeps its own licence (`toolchain/licenses/` once `install.sh` has run); see [NOTICE](NOTICE).
