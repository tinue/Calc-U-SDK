# Changelog

## [1.4.0] - work in progress

- **Debugger, PC-1421, PC-1460, PC-1350, PC-1350J and PC-1261:** F5, the clean starts and launch configurations. It needs Calc-U-1600 1.2.0.
- **PC-1475:** its commented ROM (`machines/pc1475/disasm/`), its include `PC1475.inc`, F5 and a clean start, and the testkit's model `PC-1475` with cards up to 64 KB. It needs Calc-U-1600 1.2.0.
- **One program for every SC61860 model:** the new include `SC61860.inc` has the program start (`PROG_START`, which follows the RAM card) and the macros `clear_screen`, `show_text` and `wait_key` for each model. *Create Debug Project…* has one choice for all of them, *PC-12xx, PC-13xx or PC-14xx program*, and asks for the model; the templates per model are gone. It needs cuasm 1.5.0, also in the app and `sde` to load such a source there.
- **Debugger:** F5 assembles for the model it runs on when `.machine` names several.
- **Breaking, includes:** the same routine has the same name on each SC61860 model. `INP_KEY` is `WAIT_KEY_DISP` (PC-1401, PC-1421, PC-1261), `DISP_ON` and `DISP_OFF` are `LCD_ON` and `LCD_OFF`, `TEXT_TOP` is `BAS_START` (PC-1360, PC-1475), `PRINT_DISP` is `DISP_BUF_DRAW` (PC-1261).
- **Testkit, ROM versions:** `model` takes one on the PC-1360, PC-1350 and PC-1350J too: `PC-1360:2`, `PC-1350:0`.
- **Testkit:** the model `PC-1350J`; `listing()`, `save_basic()` and `load_basic()` work on the PC-1421, PC-1261 and PC-1460 too.

## [1.3.0] - 2026-12-24

- **PC-1350:** its commented ROMs, versions 1 and 0 (`machines/pc1350/disasm/`); its include `PC1350.inc` comes with cuasm 1.3.0.
- **Testkit, PC-1350:** runs in the harness, listings included. It needs Calc-U-1600 1.2.0.

## [1.2.0] - 2026-12-22

- **PC-1403H, PC-1403, PC-1401, PC-1402, PC-1360:** Calc-U-1600 1.1.0 runs them; Calc-U-1403 is no longer used.
- **Debugger, one debug type:** `c1600` is for every model, with one set of commands and settings, and needs Calc-U-1600
  1.1.0. **Breaking:** the type `c1403` is gone; VS Code offers to delete its launch configurations. The `c1403.*`
  settings have no effect: move their values to `c1600.*`.
- **Templates:** *PC-1401 program* (also for the PC-1402) and *PC-1360 program*.
- **Debugger:** checks sources for the PC-1460, PC-1261, PC-1260 and PC-1262 too, and finds their ROM sources.
- **Testkit:** `calcu_product = c1403` runs on Calc-U-1600 too. **Breaking:** `CALCU_APP_1403` is gone, set
  `CALCU_APP_1600`.
- **PC-1460 and PC-1261 (also for the PC-1260 and PC-1262):** their commented ROMs (`machines/pc1460/disasm/`,
  `machines/pc1261/disasm/`). Their includes, `PC1460.inc` and `PC1261.inc`, come with cuasm 1.2.0.
- **Testkit, PC-1261 and PC-1460:** both run in the harness; BASIC is typed, no listings yet. It needs Calc-U-1600 1.1.0.

## [1.1.0] - 2026-12-18

- **Debugger:** debugs C programs for the PC-1600 (SDCC, pc1600-sdk) in their C source, with a project template.
- **PC-1401/1402, PC-1421, PC-1360 (ROM versions 5 and 2):** their commented ROMs and includes (`PC1401.inc`,
  `PC1421.inc`, `PC1360.inc`); the debugger steps into their ROM source.
- **PC-1360:** the debugger and the Testkit run programs on it, the Testkit with its RAM cards (`slot_1`, `slot_2`,
  `card_file()`). The debugger plugs in the cards a source names with `.mem1` and `.mem2`. It needs Calc-U-1403 0.3.0.
- **Launch configurations (`c1403`):** `program` offers `cpu`, no longer `bank`, which the app never took.
- **Testkit:** the run's report is FAILED and names the file when a test file can't be loaded; it said PASSED.

## [1.0.0] - 2026-12-14

- **Protocol versions 1.0:** the debugger and the Testkit need debug protocol and harness protocol 1.0. **Breaking:**
  pre-releases of Calc-U-1600 1.0.0 and Calc-U-1403 0.2.0 that speak 0.9 are refused: install the current ones.

## [0.9.8] - 2026-12-13

- **Testkit:** `listing()` uses the harness's common `list-basic`. **Breaking:** pre-releases of Calc-U-1600 1.0.0 and
  Calc-U-1403 0.2.0 without that command refuse it: install the current ones. In your own tests,
  `send("c1600 list-basic")` and `send("c1403 list-basic")` become `send("list-basic")`.
- **PC-1403 ROM sources:** comments corrected in the internal ROM and all four banks; `LDX_LCD_AA` (129D) is now
  `LDX_NUMTEXT`. Every jump target has a name (local labels, `.next_row`) instead of `Lxxxx`, and every banked routine
  that is called through the internal ROM has its interface described.
- **PC-1600 ROM sources:** jump targets inside a routine have names (local labels, `.next_row`) instead of `Lxxxx`, in
  all Z-80 images, new and old; shorter titles, also in the PC-1500 and CE-158 sources.
- **PC-1500, CE-150, CE-158 and PC-1600 ROM sources:** the PC-1500, CE-150 and CE-158 sources are commented throughout and
  reviewed against the code, the LH5803 source with them; many names corrected. The PC-1600's LCD ports follow Sharp's
  numbering, and names that two banks shared are now distinct.

## [0.9.7] - 2026-12-12

- **Protocol versions:** the debugger and the Testkit check the version of the protocol they speak with the app (both
  0.9), not only the app's release. One that does not fit ends the debug session, or fails the test, and the message
  says whether to update the app or the SDK. **Breaking:** pre-releases of Calc-U-1600 1.0.0 and Calc-U-1403 0.2.0
  from before 2026-12-12 name no protocol version and are refused: install the current ones.

## [0.9.6] - 2026-12-12

- **Restart assembles again:** *Restart* (`Cmd+Shift+F5`) runs the source as the editor shows it, from a clean
  machine; it ran the program of the session's start. **Breaking:** *Build & Load* (`Cmd+Alt+L`), which loaded that
  old program too, is gone.
- **Debug ROM Reset** replaces *Reset & Stop* and *All Reset & Stop*: a cold boot, stopped at the ROM's first
  instruction. It starts a session when there is none.
- **Breaking:** *Apply Edits* and the value `manual` of `c1403.liveApply` and `c1600.liveApply` are gone; edits go in
  on saving or while typing.
- **A new `launch.json` works as it is:** it debugs the source in the editor, on the model its `.machine` names. The
  *project* entries of *Add Configuration…* are gone; a project preset beside the source needs no configuration.
- **VSCodium and Flatpak:** `install.sh` installs the extension into VSCodium and the Flatpaks of both editors too;
  `CALCU_CODE` names another editor command.
- **Old launch configurations go where they are:** *Delete* also removes one from the user settings or the
  `.code-workspace` file; it said *Deleted*, left it there and wrote an empty `launch.json`.
- **A leftover `liveApply: "manual"`** works as `onSave`; it stopped every edit without a message.
- **In a folder that isn't trusted,** the extension's page says why the extension is off.
- **The Debugger manual assumes no knowledge of VS Code:** a tutorial that explains every step, a part on VS Code, and
  what to do when old settings get in the way. Its sections from 4 on have new numbers.

## [0.9.5] - 2026-12-11

- **Testkit from git:** `uv add "calcu-testkit @ git+https://github.com/tinue/Calc-U-SDK#subdirectory=python"`, as
  the Testkit manual's Quick start has it, works: the repository is SHA-1, which uv can fetch.

## [0.9.4] - 2026-12-11

- **Testkit with an AppImage:** `$roms`, `$examples`, `$floppies`, `$c1600` and `$c1403` name the files inside the
  AppImage, which the Testkit mounts while the tests run; no `CALCU_PATH_*` needed.

## [0.9.3] - 2026-12-11

- **Debug current file plugs in the source's memory module:** the PC-1500 and PC-1500A clean-start presets no longer
  bring a CE-163F; the module the source names with `.mem` (`.mem1`/`.mem2` on the PC-1600) is plugged in before the
  machine starts, also on top of a project preset of your own. A PC-1500 source at `&0112` needs `.mem ce163f`.
- **Debug current file without `.entry`:** a source without `.entry` (one started with `CALL &7C01,X`) is loaded
  only; the debug console shows its `.usage` lines for you to start it, and cuasm 0.9.2's `.breakpoint START` stops
  there once. `.breakpoint` is highlighted as a directive.
- **Debug current file offers the source's machines:** F5 lists only the machines its `.machine` names (cuasm 0.9.2
  names each model: `.machine pc1500a`, `.machine pc1500, pc1500a`), and starts at once when one is left; a source
  for a machine without a debug target says so. New targets with their clean-start presets: PC-1500, PC-1403, PC-1401 and PC-1402
  (`.pc1500` project presets now go with the PC-1500, no longer the PC-1500A). The templates name their model (`pc1403h`, `pc1500a`).
- **Breaking:** the settings `c1403.includeDirs` and `c1600.includeDirs` are gone. A project keeps all its files in
  one folder, beside its sources, as the emulators need when an `.asm` is dropped on them; the SDK's includes are
  still found without a setting. Move includes from such folders into the project.
- **The documentation is three manuals:** `docs/debugger/manual.md`, `docs/testkit/manual.md` and
  `docs/agents/manual.md`; the README directs to them. The old pages in `docs/` are gone, and the Testkit's example
  projects moved to `docs/testkit/`.
- The documentation says that a session keeps its machine: after a change to `.machine`, disconnect before starting
  again.
- The documentation says that Windows is supported through WSL only, and that the emulators cannot assemble a
  source on a network path (WSL's `\\wsl.localhost\…` included).

## [0.9.2] - 2026-12-09
- **The includes come with cuasm:** cuasm (from 0.9.1) builds the machines' include files in, so a program needs no
  `-I` for them. `machines/*/include/` is the pinned cuasm's copy: the cuasm pin writes it, `tools/check` compares it.

## [0.9.1] - 2026-12-09

- New user documentation in `docs/`: installation, debugging, new projects, reference; the README links to it.

## [0.9.0] - 2026-12-08

- `install.sh` pins cuasm 0.9.0 (binary and WebAssembly build): `.entry` under `.machine pc1403` is accepted as the
  program's start address for tools (`sde put` shows "To start it, type CALL &XXXX"); the tape does not change.
- The extension highlights cuasm's `.usage` (how to start the program; `sde put` prints it).
- The program templates (PC-1403H, PC-1500A, PC-1600) show HELLO, WORLD! with the ROM's display routine until a key
  is pressed, and declare `.entry` and `.usage`.
- **Breaking:** the SDK's tools and extension assemble with cuasm only. A project written for the old assemblers
  (sc61, sdas, zasm) is no longer built: convert its sources with
  `cuasm convert --from sc61|sdas|zasm X.asm -o X-cuasm.asm`.
- `install.sh` builds cuasm only (no zasm, sdaslh5801, sdld, makebin; no C compiler or `make` needed); the old
  assemblers' binaries an earlier `install.sh` left in `toolchain/bin` are not used: delete them. Neither
  `install.sh` nor the extension asks any longer about the Calc-U-1403/1600 Debugger extensions;
  `install.sh --yes` is gone.
- The extension: every `.asm` file has the `cuasm` language, by its extension; "Debug current file" takes `.asm`
  files only. `"assembler"` in a launch configuration or task is `cuasm` only; the settings `c1600.zasmPath`,
  `c1600.sdccBinPath` and `calcu.sdkPath` and the zasm/sdas problem matchers are gone. `source` is gone from a
  launch configuration's `program` and `listings` and from `c1403.romListings` / `c1600.romListings` (cuasm's debug
  info names its sources).
- `tools/check` finds the ROM repositories through `--dumps`, `$CALCU_ROM_DUMPS`, beside the SDK or in
  `../../sharp/*/`, and says once which it did not find.
- The launch configuration format is 0.9.0 (`"sdkVersion": "0.9.0"`): an older configuration is offered for
  deleting.

## [0.5.0] - 2026-12-08
- `install.sh` pins cuasm 0.7.0 (binary and WebAssembly build), which adds the disassembler (`cuasm disasm`),
  the undocumented Z80 instructions (`.cpu z80u`), the undocumented LH5801 `vej 0xF8` … `vej 0xFE`, and the
  library's request/answer API that the extension's WebAssembly build and Calc-U's emulators share.
- The `cuasm` language goes only to a `.asm` that names a cuasm `.cpu` or `.machine` (or a file an assembly reads):
  a Markdown file with `.cpu z80` at the start of a line in a code block no longer gets it.
- The ROM sources carry cuasm's debug info: `machines/*/disasm/**/X.dbg.json` beside each `X.asm` (what
  `cuasm --debug X.asm` writes: the address of every source line and symbol).

## [0.4.0] - 2026-12-08

- `install.sh` pins cuasm 0.4.0 (binary and WebAssembly build), which adds the Z80.
- The PC-1600's Z80: the assembler is cuasm instead of zasm. The ROM sources (NEW, OLD, CE-1600P) and
  `PC1600*.inc` are in its syntax (`.cpu z80`, `NAME = 0x…`); a banked routine is a constant with its bank
  (`B3RDSK = 0x4008 @ 3`), called with `farcall NAME`, the include's one far-call macro (was a macro per routine).
  `tools/check` assembles them with cuasm. `cuasm convert --from zasm` converts a source.
- The PC-1600 templates are cuasm sources, byte-identical to before: `pc1600-program` has `.machine pc1600` and
  `.entry` and writes `main.pc1600.bin` for a real PC-1600; the bus ROM's preset reads `.dbg.json`. Projects get no
  copy of `PC1600.inc`: the extension searches the SDK's include folders.
- Calc-U-1600 assembles Z80 sources with cuasm in WebAssembly too: check while typing, navigation (also into the
  PC-1600 ROM sources), edit and continue. *Debug current file on PC-1600* assembles with cuasm;
  `"assembler": "zasm"` still builds an older project.

## [0.3.0] - 2026-12-07

- `install.sh` pins cuasm 0.3.0 (binary and WebAssembly build), which adds the LH5801 and LH5803.
- PC-1500 and the PC-1600's LH5803: the assembler is cuasm instead of sdaslh5801. The ROM sources (A01, A03, A04,
  CE-150, CE-158, the LH5803 NEW and OLD) and their includes are in its syntax (`.cpu lh5801`/`lh5803`, `NAME = 0x…`,
  `lo()`/`hi()`, `$`); `tools/check` assembles them with cuasm. `cuasm convert --from sdas` converts a source.
- The PC-1500 templates are cuasm sources, byte-identical to before: `pc1500a-program` has `.machine pc1500` and
  `.entry` and writes `main.ce158.bin` for a real PC-1500; the debugger reads `.dbg.json`. Projects get no copy of
  `PC1500.inc`: the extension searches the SDK's include folders and the new `c1600.includeDirs`.
- Calc-U-1600 gets what Calc-U-1403 has for cuasm: the assembler in WebAssembly, the check while typing
  (`c1600.checkWhileTyping`), go to definition, references and hover, edit and continue (`c1600.liveApply`,
  `c1600.movedLabels`, *Apply Edits*). *Debug current file on PC-1500A* assembles with cuasm; `"assembler": "sdas"`
  still builds an older project.
- Each product's cuasm checker takes only its own sources (SC61860 for Calc-U-1403; LH5801/LH5803 for Calc-U-1600).

## [0.2.0] - 2026-12-07

- `install.sh` pins cuasm 0.2.0 (binary and WebAssembly build).
- PC-1403: the extension assembles with cuasm itself, in WebAssembly inside the `.vsix`: it builds what the editors
  show, saved or not, and checks cuasm sources while typing (`c1403.checkWhileTyping`), errors and warnings in the
  Problems view, also in includes. The `cuasm` program is no longer called; `c1403.cuasmPath` and `$CALCU_CUASM` are
  gone. `install.sh` downloads the WebAssembly build from cuasm's release and checks its SHA-256; `tools/check` checks
  that it writes what the `cuasm` program writes.
- *Create Debug Project…* asks for the project's name and makes that folder with `main.asm`; no launch configuration
  (F5 debugs the open source), no preset for a program (the bundled one), a ROM extension's preset in `.calcu/`.
  *Create Debug Project Here…* is gone. PC-1403 projects get no copy of `PC1403.inc`: the extension searches the SDK's
  include folder and the new `c1403.includeDirs`.
- cuasm sources: go to definition (Cmd-click, F12), find all references and hover (value, bank, where defined) on
  labels, constants and macros across the program's files, `PC1403.inc` included; `.include` lines are links. A ROM
  routine or variable of `PC1403.inc` goes on to its place in the commented ROM source.
- A `cuasm` language: highlighting (directives, mnemonics, numbers, labels, strings; the grammar is generated from
  cuasm itself by `tools/cuasm-grammar.js`), comment toggling and breakpoints without
  `debug.allowBreakpointsEverywhere`. A file gets it when it names a cuasm `.cpu`/`.machine` or a cuasm assembly
  reads it (`.asm` stays shared with zasm and sdas until those machines switch to cuasm).
- PC-1403, edit and continue: F5 sends a cuasm program to the emulator in memory and writes no files (the build task
  still writes `.bin`, `.dbg.json` and `.tap`); a saved edit goes into the running machine in place, the PC moving with
  its line, refused when the PC's line is deleted or changed, a warning when labels moved. Settings `c1403.liveApply`
  (`onSave`, `onEdit`, `manual`) and `c1403.movedLabels` (`apply`, `refuse`), command *Apply Edits*; Build & Load
  sends the program in memory too. The README says how to change registers and memory while stopped.
- The extension's README lists known limitations: a keyboard scan cannot be single stepped.

- Test kit: an installed app too old for `--serve` (Calc-U-1600 before 1.0.0, Calc-U-1403 before 0.2.0) is passed
  over where its version can be read (macOS), and after one machine's probe times out the run's next machines on that
  harness fail at once: no more windows that never answer, each waited for 30 s.

## [0.1.0] - 2026-12-07

- The commented ROMs: PC-1403H; PC-1500/1500A A01, A03, A04, CE-150, CE-158; PC-1600 NEW and OLD (Z80 and LH5803),
  CE-1600P. Before, in PC-1403-ROM, PC-1500-ROM and PC-1600-ROM.
- Include files with the ROMs' routines, system RAM and I/O for cuasm, sdaslh5801 and zasm.
- One VS Code extension, Calc-U Debugger, replaces Calc-U-1403 Debugger and Calc-U-1600 Debugger and offers to
  uninstall them: it brings the commented ROMs as ROM sources, *Create Debug Project…* copies the machine's include,
  Step Into (Verbose) for both products, the assemblers from `install.sh`, a warning when the app is too old.
- The Python test kit as a package, `calcu-testkit`, which runs the released apps (`--serve`), with a PC-1403 part.
- `install.sh` does the whole setup: it reports the Calc-U apps (never installs one; warns when one is older than the
  extension needs), builds cuasm, zasm and sdaslh5801/sdld/makebin, offers to uninstall the older extensions and
  installs the debugger extension.
- PC-1403: the assembler is cuasm (Calc-U-Asm) instead of sc61: the ROM sources, `PC1403.inc` and the template are
  in its syntax (`.include "PC1403.inc"`, lower-case mnemonics, `0x` numbers); `install.sh` builds it with cargo or
  downloads its checked release binary; the template writes `main.tap` for `CLOAD M` beside `main.bin`, and the
  debugger reads `main.dbg.json`. sc61 is gone; `cuasm convert --from sc61` converts a source.
- Launch configurations carry `"sdkVersion"`; one an older SDK made is offered for deleting, to be made again with
  *Create Debug Project…*.
- PC-1403: far-call labels are no longer cut to 16 characters. Renamed in `PC1403.inc`: `FAR_LCD_CURSOR` →
  `FAR_LCD_DRAW_CURSOR` (the routine's own name, `LCD_DRAW_CURSOR`, is unchanged).
