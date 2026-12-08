# Calc-U-SDK

Everything for writing machine code for the Sharp pocket computers that the
[Calc-U](https://calc-u.org) emulators run, installed once:

| Machine family | CPU | Assembler | Emulator |
|---|---|---|---|
| PC-1403H, PC-1403 (PC-1401, PC-1402 to follow) | SC61860 | [cuasm](https://github.com/tinue/Calc-U-Asm) | Calc-U-1403 |
| PC-1500, PC-1500A | LH5801 | [cuasm](https://github.com/tinue/Calc-U-Asm) | Calc-U-1600 |
| PC-1600 | Z80 (SC7852) and LH5803 | [cuasm](https://github.com/tinue/Calc-U-Asm) | Calc-U-1600 |

- **The ROMs, commented** (`machines/*/disasm/`): annotated disassemblies of every ROM, each reassembling
  byte-identical to its dump. Every routine has a name and a header with its interface.
- **Include files** (`machines/*/include/`): the ROM's routines, the system RAM and the I/O under the names of the
  disassemblies, generated from them. Take ROM and RAM names from here instead of defining them in your program.
- **The VS Code debugger** (`vscode/calcu-debug/`): builds, breakpoints and stepping in the emulator, and
  stepping into the ROM shows its commented source.
- **Project templates** (`machines/*/templates/`), written by the debugger's *Create Debug Project…*.
- **The Python test kit** (`python/`, package `calcu-testkit`): drive the emulator from pytest.
- **`install.sh`**: builds cuasm into `toolchain/`.

Calc-U-SDK is not Sharp's: Sharp and the model names are trademarks of Sharp Corporation, which has nothing to do
with this project.

## Getting started

You need a Calc-U app (Calc-U-1403 or Calc-U-1600, from https://calc-u.org), VS Code, `python3`, `git` and `curl`.
On Windows, use WSL. With Rust's `cargo`, cuasm is built from source; without it, `install.sh` downloads its release
binary (macOS arm64, Linux x86_64 and aarch64) and checks its SHA-256. The extension's own cuasm, in WebAssembly, is
always that release's `cuasm-wasm.tar.gz`, checked the same way.

```sh
git clone https://github.com/tinue/Calc-U-SDK.git
cd Calc-U-SDK
./install.sh    # reports the Calc-U apps; builds cuasm into toolchain/bin,
                # downloads cuasm-wasm into toolchain/wasm;
                # installs the debugger extension into VS Code
```

Then, in the app, switch on Settings ▸ Debugger; in VS Code, open an empty folder and run *Calc-U-1403: Create Debug
Project…* (or *Calc-U-1600: …*), and press F5. More in [docs/getting-started.md](docs/getting-started.md).

## Layout

```
install.sh                      the apps' check, cuasm (toolchain/, git-ignored), the VS Code extension
machines/pc1403/                SC61860, cuasm syntax
  disasm/pc1403h/               the PC-1403H ROM: internal ROM and banks 08-0B
  include/PC1403.inc            .include "PC1403.inc"
  templates/                    pc1403h-program
machines/pc1500/                LH5801, cuasm syntax
  disasm/{a01,a03,a04,ce150,ce158}/
  include/                      PC1500.inc (all revisions) or PC1500-A0x.inc, CE150.inc, CE158.inc
  templates/                    pc1500a-program, pc1500-bus-rom
machines/pc1600/                Z80 and LH5803, cuasm syntax
  disasm/{new,old,ce1600p}/
  include/                      PC1600*.inc
  templates/                    pc1600-program, pc1600-bus-rom
vscode/calcu-debug/             the VS Code extension (debug types c1403, c1600)
python/                         the test kit, calcu-testkit
tools/                          check, cuasm-grammar.js, package_vscode_extension.py, install_vscode_extension.sh,
                                release.py, sync_testkit_version.py
docs/                           getting started, testing guide
```

The dumps the disassemblies were made from are in [PC-1403-ROM](https://github.com/tinue/PC-1403-ROM),
[PC-1500-ROM](https://github.com/tinue/PC-1500-ROM) and [PC-1600-ROM](https://github.com/tinue/PC-1600-ROM). Every
source names its dump and the dump's MD5 in its first lines; the debugger finds the source of the ROM a machine runs by
that MD5. The disassemblies and includes are generated elsewhere and exported here: don't edit them, report what is
wrong.

## Check

```sh
tools/check            # reassemble every ROM source, assemble every template, check every include's names
```

Where it finds the ROM repositories, the check also compares each source with its dump: in the folders of
`--dumps DIR …`, then of `$CALCU_ROM_DUMPS` (`:`-separated), then beside the SDK, then in `../../sharp/*/` from the
SDK (`calc-u/Calc-U-SDK` beside `sharp/PC-1403/PC-1403-ROM`, `sharp/PC-1600/PC-1500-ROM`, …). It names the
repositories it did not find.

## License

Copyright (C) 2026 Martin Erzberger.

- **Programs** (`tools/`, `install.sh`, `vscode/`, `python/`, the templates) are free software under the
  [GNU General Public License, version 3](LICENSE-GPL).
- **Documents** (the Markdown files) are licensed under
  [Creative Commons Attribution-ShareAlike 4.0 International](LICENSE-CC-BY-SA).
- **The disassemblies and includes** are of Sharp Corporation's firmware; they are here for preservation, emulation
  and writing programs for the machines, as in the ROM repositories. Their comments are ours.
- cuasm, which `install.sh` builds, keeps its own licence (`toolchain/licenses/`); see [NOTICE](NOTICE).
