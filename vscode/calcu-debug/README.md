# Calc-U Debugger for VS Code

Debugs machine code on the Calc-U emulators:
- **Calc-U-1403:** SC61860 on the PC-1403H, PC-1403, PC-1401 and PC-1402 (debug type `c1403`)
- **Calc-U-1600:** LH5801 on the PC-1500 / 1500A; Z80 (SC7852) and LH5803 on the PC-1600 (debug type `c1600`)

It is part of [Calc-U-SDK](https://github.com/tinue/Calc-U-SDK) and replaces the two extensions Calc-U-1403 Debugger
and Calc-U-1600 Debugger: uninstall those first (they claim the same debug types). Its debug types, ports and settings
are theirs, so existing `launch.json` files keep working.

The debug adapter runs inside the emulator, as a DAP server on 127.0.0.1 (the app's Settings ▸ Debugger). This
extension connects to it and provides:
- **The ROMs' commented sources.** The extension brings the SDK's annotated, byte-identical ROM disassemblies (the
  PC-1403H, PC-1500/1500A A01/A03/A04, CE-150, CE-158, PC-1600 NEW and OLD, CE-1600P) and adds them to every session's
  `romSources`: stepping into the ROM shows the commented source of the ROM the machine runs, found by its MD5. A
  step into ROM code that no listing or ROM source covers (e.g. the PC-1401's) shows a disassembly made on the fly.
- **Configurations** that work in any folder, without a `launch.json`: *Debug current file on PC-1403H (cuasm)*, *on
  PC-1600 (zasm)*, *on PC-1500A (sdas)*, and *Reset and stop*.
- **Builds** with cuasm (SC61860), zasm (Z80) and sdaslh5801 (LH5801/LH5803), with problem matchers, and with sc61
  for PC-1403 projects made before cuasm. No `tasks.json` is needed. The assemblers come from the SDK's
  `install.sh`.
- **Stepping:** on the PC-1403, *Step Into* goes through the switching between ROM banks: into a far call, it stops in
  the routine called, and *Step Out* of that routine stops right after the far call. *Step Into (Verbose)* (the
  toolbar's ⇩ in a circle, `Shift+Alt+F11`) stops in the switching too. On the PC-1600 it is *Step Into* for now.
- **Commands:** *Build & Load* (`Cmd+Alt+L` / `Ctrl+Alt+L`), *Reset & Stop*, *All Reset & Stop* and *Create Debug
  Project…*; *Create Debug Project Here…* in the Explorer's context menu of a folder. Each exists for both products
  (Calc-U-1403: …, Calc-U-1600: …).

*Create Debug Project…* writes a starting point from the SDK's templates: the source, the project preset
(`debug.<model>`, the machine plus a `debug:` block), a `.gitignore`, the machine's include file with the ROM's names
(e.g. `PC1403.inc`), and a launch configuration. F5 assembles the program, sets up the machine, loads the code and
stops at its first line.

## Install

From the SDK's folder, after `./install.sh` built the assemblers:

```sh
tools/install_vscode_extension.sh
```

The script packages the extension as a `.vsix` that names this SDK folder (for its `toolchain/bin`), and installs it
with `code --install-extension`. Reload the VS Code window afterwards, and re-run the script whenever the SDK
changes. A `.vsix` from an SDK release installs with *Extensions ▸ … ▸ Install from VSIX…*; set `calcu.sdkPath` to
the SDK folder where `install.sh` ran. Don't copy or symlink this folder into `~/.vscode/extensions`: current VS Code
never loads such extensions.

## Settings

| Setting | Default |
|---|---|
| `calcu.sdkPath` | the SDK folder the `.vsix` was packaged from; its `toolchain/bin` holds the assemblers |
| `c1403.port` | `32140`, as in the app's Settings ▸ Debugger |
| `c1403.cuasmPath` | the SDK's `toolchain/bin/cuasm`, else `$CALCU_CUASM`, else `cuasm` on the PATH |
| `c1403.sc61Path` | the SDK's `toolchain/bin/sc61`, else `$CALCU_SC61`, else `sc61` on the PATH |
| `c1403.romListings` | listings added to every session: a path, or `{path, source, bank}` (`bank` 08–0B: the PC-1403's ROM bank at 4000–7FFF) |
| `c1403.romSymbols` | symbol tables added to every session: a path, or `{path, bank}` |
| `c1403.romSources` | more folders with ROM sources, beside the SDK's |
| `c1600.port` | `32168`, as in the app's Settings ▸ Debugger |
| `c1600.zasmPath` | the SDK's `toolchain/bin/zasm`, else `$CALCU_ZASM`, else `zasm` on the PATH |
| `c1600.sdccBinPath` | the SDK's `toolchain/bin`, else `$CALCU_SDCC_BIN`, else the PATH |
| `c1600.romListings` | listings added to every session: a path, or `{path, source, cpu, bank, me, pu, pv}` |
| `c1600.romSymbols` | `.SYMBOLS:` tables added to every session: a path, or `{path, cpu, bank, me, pu, pv}` |
| `c1600.romSources` | more folders with ROM sources, beside the SDK's |

On the PC-1600, `bank` is the Z80's page bank, `0` to `7`; page B's (4000–7FFF) bank 3 is one ROM chip with two
halves, `"3a"` (P1-B3) and `"3b"` (the hidden P1-B3B), and a plain `3` there is refused.

## Configuration keys

On top of the app's attach keys (`preset`, `model`, `reset`, `stopOnEntry`, `program`, `listings`, `symbols`,
`romSources`, `project`, `command`, `boot`; see the app's help, chapter Debugger), the extension understands:

| Key | Meaning |
|---|---|
| `currentFile` | `pc1403h`, `pc1600` or `pc1500a`: debug the `.asm` in the editor |
| `build` | `{assembler: cuasm \| sc61 \| zasm \| sdas, file}`: assembled before the session and on Build & Load |
| `buildTask` | a task to run instead of `build`, e.g. a Makefile target |
| `port` | the server port, if it isn't the product's `port` setting |

cuasm (`cuasm --debug`, run without a shell) reports every error, each at its file and line, also in an included
file; the program's listing is its `X.dbg.json`. sc61 stops at the first error; the Problems view shows it at its
line, an error in an `INCLUDE`d file at the `INCLUDE` line.

If breakpoints can't be set in `.asm` files, set `"debug.allowBreakpointsEverywhere": true`, or install a language
extension for the assembly language.
