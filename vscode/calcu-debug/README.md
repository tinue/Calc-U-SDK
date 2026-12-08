# Calc-U Debugger for VS Code

Debugs machine code on the Calc-U emulators:
- **Calc-U-1403:** SC61860 on the PC-1403H, PC-1403, PC-1401 and PC-1402 (debug type `c1403`)
- **Calc-U-1600:** LH5801 on the PC-1500 / 1500A; Z80 (SC7852) and LH5803 on the PC-1600 (debug type `c1600`)

It is part of [Calc-U-SDK](https://github.com/tinue/Calc-U-SDK) and replaces the two extensions Calc-U-1403 Debugger
and Calc-U-1600 Debugger: they claim the same debug types, so the extension (and `install.sh`) offers to uninstall
them. A launch configuration it wrote carries `"sdkVersion"`; one without it, or of an older format, was made by an
older SDK (e.g. it builds with sc61): the extension offers to delete it and to create the project again.

The debug adapter runs inside the emulator, as a DAP server on 127.0.0.1 (the app's Settings ▸ Debugger). This
extension connects to it and provides:
- **The ROMs' commented sources.** The extension brings the SDK's annotated, byte-identical ROM disassemblies (the
  PC-1403H, PC-1500/1500A A01/A03/A04, CE-150, CE-158, PC-1600 NEW and OLD, CE-1600P) and adds them to every session's
  `romSources`: stepping into the ROM shows the commented source of the ROM the machine runs, found by its MD5. A
  step into ROM code that no listing or ROM source covers (e.g. the PC-1401's) shows a disassembly made on the fly.
- **Configurations** that work in any folder, without a `launch.json`: *Debug current file on PC-1403H (cuasm)*, *on
  PC-1600 (cuasm)*, *on PC-1500A (cuasm)*, and *Reset and stop*.
- **Builds** with cuasm (SC61860, LH5801/LH5803, Z80); zasm and sdaslh5801 for Z80 and LH5801 projects made before cuasm. No `tasks.json` is needed. cuasm runs
  inside the extension, in WebAssembly (the `.vsix` brings it): it assembles what the editors show, saved or not, and
  **checks cuasm sources while typing**, with each error and warning in the Problems view, also in an included file.
  zasm and sdaslh5801 come from the SDK's `install.sh` and report through problem matchers. With `.machine pc1500`
  the build also writes `<name>.ce158.bin`, the CE-158 file for a real PC-1500, with `.machine pc1600`
  `<name>.pc1600.bin`, the file for a real PC-1600.
- **Edit and continue** (cuasm: PC-1403, PC-1500, PC-1600): F5 sends the program to the emulator in memory, so a debug session writes
  no files. With the session running, a saved edit goes into the machine at once, in place: RAM, registers and the
  stack stay. Stopped, the PC moves with its line (an instruction added above it moves it on), and an edit that
  deletes or changes the line under the PC is refused, the old code staying. When an edit moves labels, the Debug
  Console says from which one on: return addresses on the stack and addresses the program kept in RAM still point to
  the old places (`<type>.movedLabels: refuse` refuses such an edit). `<type>.liveApply` chooses when edits go in: on
  save (default), shortly after each edit that assembles, or only with *Apply Edits*. *Build & Load* starts the
  program again from a clean machine.
- **Registers and memory while stopped:** in the Variables view, *Set Value* on a register (or a double-click)
  changes it; a register holding an address has a binary icon that opens the Hex Editor at that address, where
  memory can be changed (writable memory only). The Debug Console evaluates expressions (`[a]` a byte, `w[a]` a
  word, `#[a]` the PC-1403's internal RAM).
- **Stepping:** on the PC-1403, *Step Into* goes through the switching between ROM banks: into a far call, it stops in
  the routine called, and *Step Out* of that routine stops right after the far call. *Step Into (Verbose)* (the
  toolbar's ⇩ in a circle, `Shift+Alt+F11`) stops in the switching too. On the PC-1600 it is *Step Into* for now.
- **Commands:** *Build & Load* (`Cmd+Alt+L` / `Ctrl+Alt+L`), *Apply Edits*, *Reset & Stop*, *All Reset & Stop* and *Create Debug
  Project…*. Each exists for both products (Calc-U-1403: …, Calc-U-1600: …).
- **Navigation** in cuasm sources: go to definition (Cmd-click, F12), find all references and hover (value, bank,
  where it is defined) on labels, local labels, constants, macros and their parameters, across the program's files
  and its includes; the file of an `.include` is a link. A name of an SDK include (`PC1403.inc`, `PC1500.inc`, `PC1600.inc`, …) that is a ROM routine or variable
  goes on to its place in the commented ROM source (a banked routine: the routine in its bank, not the far-call
  slot); the hover shows both places.
- **The `cuasm` language:** highlighting, comment toggling (`Cmd+/`) and breakpoints for cuasm sources. A file
  gets it when it is a `.asm` that names a cuasm `.cpu` or `.machine`, or when an assembly reads it (an include); other `.asm` files
  (zasm, sdas) keep theirs. The grammar is generated from cuasm (`tools/cuasm-grammar.js`).
- **Includes:** cuasm finds `PC1403.inc` in the SDK's `machines/pc1403/include/` (Calc-U-1403), `PC1500.inc`,
  `PC1600.inc` and the others in `machines/pc1500/include/` and `machines/pc1600/include/` (Calc-U-1600), after the source's own
  folder and the folders of `c1403.includeDirs` / `c1600.includeDirs`. Each product checks only its own cuasm
  sources: `.cpu sc61860`/`.machine pc1403` for Calc-U-1403, `.cpu z80`/`lh5801`/`lh5803`, `.machine pc1500`/`pc1600` for
  Calc-U-1600.

*Create Debug Project…* asks for the project's name and makes that folder with `main.asm` from the SDK's templates
and a `.gitignore`; a ROM extension also gets its machine in `.calcu/debug.<model>` (the ROM plugged in, and what to
load); no include is copied (cuasm finds the SDK's). No launch configuration: with `main.asm` open, F5 is
*Debug current file*, which assembles the program, sets up the machine (the project's `.calcu/` preset, else the
bundled one), loads the code and stops at its first line.

## Known limitations

- **A keyboard scan cannot be single stepped.** The machines have no key buffer: the ROM reads the key matrix, and a
  key clicked on the calculator is down only while the mouse holds it, plus at least 60 ms (PC-1403) of running time.
  While the debugger has the machine stopped, that time passes in real time, so between two single steps the key is
  up again before the ROM's next scan runs. Step over the call that waits for a key (F10 on `call WAIT_KEY_DISP`),
  then click the key: the machine runs until the call returns. To follow the scan itself, hold the mouse button on
  the key while pressing F11.

## Install

`./install.sh` in the SDK's folder installs it, after building the assemblers; to install it again alone:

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
| `calcu.sdkPath` | the SDK folder the `.vsix` was packaged from; its `toolchain/bin` holds zasm and the sdcc tools |
| `c1403.port` | `32140`, as in the app's Settings ▸ Debugger |
| `c1403.liveApply` | `onSave`: an edit goes into the running session's machine when saved; `onEdit`: shortly after each edit that assembles; `manual`: only with *Apply Edits* |
| `c1403.movedLabels` | `apply`: an edit that moves labels goes in with a warning; `refuse`: it is refused |
| `c1403.checkWhileTyping` | `true`: a cuasm source is checked shortly after each edit (an include: the main sources that read it) |
| `c1403.romListings` | listings added to every session: a path, or `{path, source, bank}` (`bank` 08–0B: the PC-1403's ROM bank at 4000–7FFF) |
| `c1403.romSymbols` | symbol tables added to every session: a path, or `{path, bank}` |
| `c1403.romSources` | more folders with ROM sources, beside the SDK's |
| `c1600.port` | `32168`, as in the app's Settings ▸ Debugger |
| `c1600.liveApply`, `c1600.movedLabels`, `c1600.checkWhileTyping` | as for `c1403.*`, for Z80 and LH5801/LH5803 cuasm sources |
| `c1600.includeDirs` | more folders for cuasm's `.include`, before the SDK's `PC1600.inc`, `PC1500.inc` and LH5803 includes |
| `c1600.zasmPath` | (`"assembler": "zasm"` only) the SDK's `toolchain/bin/zasm`, else `$CALCU_ZASM`, else `zasm` on the PATH |
| `c1600.sdccBinPath` | (`"assembler": "sdas"` only) the SDK's `toolchain/bin`, else `$CALCU_SDCC_BIN`, else the PATH |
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
| `build` | `{assembler: cuasm \| zasm \| sdas, file, inMemory}`: assembled before the session and on Build & Load; `inMemory` (cuasm; *Debug current file* sets it): the program goes to the emulator in memory, nothing is written |
| `buildTask` | a task to run instead of `build`, e.g. a Makefile target |
| `port` | the server port, if it isn't the product's `port` setting |

A debug session writes nothing. The build task (*Run Build Task*, `cuasm: build current file`) writes what
`cuasm --debug X.asm` writes (`X.bin`, `X.dbg.json`, the program's listing, and with `.machine pc1403` `X.tap`, for
a real PC-1403), nothing on an error; so does a session whose preset's `debug:` block names the files to load (a ROM
extension). A source is checked while typing when it names a `.cpu` or `.machine`
cuasm has, or when a checked source includes it.

If breakpoints can't be set in `.asm` files, set `"debug.allowBreakpointsEverywhere": true`, or install a language
extension for the assembly language.
