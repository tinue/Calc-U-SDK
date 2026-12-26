# Manual tests

What to try by hand in the prereleases before their final releases, with these versions:

| Product | Version |
|---|---|
| cuasm (Calc-U-Asm) | v1.1.0 |
| sde (Sharp-Data-Exchange) | v1.1.0 |
| Calc-U-SDK | v1.1.0-pre, the VS Code extension `calcu-debug-1.1.0.vsix` |
| Calc-U-1600 | v1.1.0-pre |
| Calc-U-59 | v3.2.0-pre |

Paths: `Calc-U/` is a checkout of Calc-U, `PC-1403-ROM/` and `PC-1600-ROM-Dev/` checkouts of those repositories,
`SDK/` this one. Work on copies in a scratch folder where a step writes files beside a source.

## cuasm

- [ ] **F5 offers the source's machines.** Setup: four sources in one folder, no `launch.json`: `.cpu lh5803` /
  `.machine pc1600`; `.cpu lh5801` / `.machine pc1500, pc1500a`; `.cpu lh5801` / `.machine pc1500` / `.mem ce163f` at `&0112`;
  `.cpu sc61860` / `.machine pc1262`. Steps: F5 on each. Expected: the first starts on the PC-1600 without asking;
  the second asks PC-1500A or PC-1500; the third starts on the PC-1500 (with a CE-163F, its `.mem`) without asking; the fourth
  shows "… is for the PC-1262; Calc-U-1600 debugs it on the PC-1403H, …" with every model, and starts
  nothing. A source without `.machine` offers every machine with its `.cpu`.
- [ ] **F5 plugs in the source's `.mem`.** Setup: a copy of Calc-U's
  `products/calc-u-1600/examples/pc1500/machine-code/memtest.asm` (`.machine pc1500a`, `.mem ce155`). Steps: F5; then change
  the line to `.mem ce163f` and F5 again. Expected: the Debug Console says "Clean start: preset …, with the source's
  .mem ce155" and the app's slot 1 holds a CE-155; the test stops at `.breakpoint ENTRY` and, continued, passes. The
  second run has a CE-163F in slot 1. `.mem ce1600m` (a PC-1600 module) refuses the start with the reason.
- [ ] **F5 plugs in the PC-1360's RAM card.** Setup: a source with `.machine pc1360`, `.mem1 card8k`, `.org 0xE030` and
  `.entry`. Steps: F5. Expected: the Debug Console says "with the source's .mem1 card8k"; the program stops at its entry;
  after it has ended, a BASIC line typed in PRO mode is kept.
- [ ] **The new clean starts.** F5 on a `.machine pc1401` program at `&3800` (`pc1402` at `&2000`, `pc1403` at
  `&E030`, `pc1360`, `pc1460` and `pc1475` at `&8030`, `pc1421` at `&3800`, `pc1350` at `&6030`, `pc1261` at `&4080`): it loads, stops at its entry, and a BASIC line typed afterwards lands behind the free area.
- [ ] **The PC-1350J.** Setup: *Create Debug Project…* ▸ *PC-12xx, PC-13xx or PC-14xx program* ▸ *PC-1350J*. Steps: F5; then a launch configuration with
  `"currentFile": "pc1350j"`. Expected: F5 starts on the PC-1350 without asking, the configuration on the PC-1350J; both
  stop at `START`.
- [ ] **`.entry` under `.machine pc1403`.** Setup: a copy of `PC-1403-ROM/dumper/romcopy.asm` (`.machine pc1403`,
  `.entry START`). Steps: `cuasm romcopy.asm`; comment out the `.entry` line, `cuasm romcopy.asm -o noentry.bin`;
  `cmp romcopy.bin noentry.bin`. Expected: both assemble without an error; the two files are identical.
- [ ] **Converter.** Setup: `old.asm` in zasm syntax without `.cpu` (`.org 0xC100`, `ld a,5`, `ret`). Steps:
  `cuasm old.asm`; `cuasm convert --from zasm old.asm -o new.asm`; `cuasm new.asm`. Expected: the first ends with
  "no cpu: start the source with `.cpu NAME` or pass --cpu" and writes nothing; `new.asm` starts with `.cpu z80`
  and assembles to `new.bin`.
- [ ] **Tape name too long.** Setup: a copy of `PC-1403-ROM-Dev/hwtests/timer-flags/timerflags.asm`. Steps:
  `sde convert timerflags.asm`, then `sde convert --name TFLAGS timerflags.asm`. Expected: the first warns "the tape
  name is `TIMERFL`: a PC-1403 tape name has at most 7 characters"; the second gives no warning.

## sde

- [ ] **`sde convert X.asm` for each machine.** Setup: copies of `romcopy.asm`,
  `Calc-U/products/calc-u-1600/examples/pc1500/machine-code/memtest.asm` and
  `PC-1600-ROM-Dev/disasm/programs/CALCULAT/CALCULAT.asm`. Steps: `sde convert` each. Expected:
  `romcopy.ce140f.bin` (92 bytes), `memtest.ce158.bin`, `CALCULAT.pc1600.bin`, each a header and then the bytes of the `.bin`
  that `cuasm` writes for the source.
- [ ] **An `.asm` that does not assemble.** Steps: `sde convert new.asm` (the converted source above: `.cpu`, no
  `.machine`); `sde put` of a source with an unknown instruction. Expected: "the source has no `.machine`, so there
  is no loadable file to write"; cuasm's message with the line; nothing written or sent.
- [ ] **CALL hint from `.entry` (PC-1403).** Steps: `sde put romcopy.asm --dry-run`. Expected: "romcopy.asm:
  assembled by cuasm 1.1.0 → romcopy.tap (98 bytes, not written)", the hints (Connect: the audio output to the
  CE-126P's tape input; Type: `CLOAD M`), then "To start it, type CALL &8406"; nothing played.
- [ ] **`.usage` lines.** Setup: a copy of `Calc-U/products/calc-u-1600/examples/pc1500/machine-code/memtest.asm` with
  `.usage  "X=[number of passes]: CALL &{ENTRY},X"` after `.machine pc1500`. Steps: `sde put memtest.asm -d pc1500emul
  --dry-run`; `cuasm memtest.asm`; `cuasm --list memtest.asm` (the listing); in romcopy.asm add a `.usage` line and
  `sde put romcopy.asm --dry-run`; repeat the first with `--no-hints`. Expected: "… loaded at &40C5", then "To start
  it:" and `X=[number of passes]: CALL &40C5,X`; cuasm prints nothing and `memtest.bin` is byte-identical to one
  built without `.usage`; the listing shows the line; on the PC-1403 the `.usage` line replaces "To start it, type
  CALL &8406"; with `--no-hints` no `.usage` line.
- [ ] **`--run-address` (PC-1403).** Setup: `PC-1403-ROM/dumper/romcopy.bin` (headerless). Steps:
  `sde put romcopy.bin -d pc1403 --start-address 8400 --run-address 8406 --dry-run`; `sde put romcopy.tap --dry-run`.
  Expected: the first ends with "To start it, type CALL &8406"; the second has no CALL line.
- [ ] **A tape to a real PC-1403.** Setup: PC-1403H with CE-126P, audio cable. Steps: `sde put romcopy.asm`, press
  Enter when `CLOAD M` waits on the PC-1403, then `CALL &8406`. Expected: the tape loads; the program runs.
- [ ] **Put hints (PC-1600, PC-1500).** Steps: `sde put Calc-U/products/calc-u-1600/examples/pc1600/basic/hanoi.bas -d pc1600
  --dry-run`; the same with `-d pc1500emul`. Expected: PC-1600: Connect (USB/UART cable), Set up (`SETCOM`, `INIT`,
  `OUTSTAT`, `RCVSTAT`), Type: `LOAD "COM1:"`; PC-1500: Calc-U-1600 with the CE-158, `SETDEV CI,CO`, Type: `CLOAD`.
  Without `--dry-run` a `put` waits for Enter ("Press Enter here when it is waiting").
- [ ] **Get hints.** Setup: Calc-U-1600 running a PC-1600 with a BASIC program. Steps: `sde get -d pc1600emul
  out.bas`. Expected: the setup names `SNDSTAT "COM1:",28,0`; Type: `SAVE "COM1:"` (with `SAVE "COM1:",A` and `BSAVE`);
  after `SAVE "COM1:"` on the PC-1600, `out.bas` holds the program.
- [ ] **`--no-hints` and the old `yes`.** Steps: `sde put hanoi.bas -d pc1600emul --no-hints`; put `yes = true` into
  `~/.sderc` and run `sde put hanoi.bas -d pc1600emul`; `sde config`. Expected: no hints, no waiting; `yes` is read
  as `hints = false`, with a warning; `sde config` does not ask about `yes`; `-y` is refused ("-y/--yes is gone: --no-hints sends at once …").
- [ ] **`.asm` on a disk image.** Setup: a copy of Calc-U's
  `library/media/floppies/formatted.floppy.yaml`. Steps: `sde convert CALCULAT.asm -d pc1600
  <disk>.floppy.yaml:0:`; the same with `put`; `sde put --raw CALCULAT.asm -d pc1600emul --dry-run`. Expected: the disk
  gets the source as text; `put` is refused and names the `sde convert` line; `--raw` sends the text ("Sending raw bytes
  unmodified"), not assembled.

## Calc-U-SDK and its extension

- [ ] **Fresh install from the `.vsix`.** Setup: a new VS Code profile, no SDK checkout. Steps: *Extensions ▸ … ▸
  Install from VSIX…* with `calcu-debug-1.1.0.vsix` from the SDK's v1.1.0-pre release; reload. Expected: Calc-U
  Debugger 1.1.0 installed; the Command Palette has *Calc-U-1600: Create Debug Project…* once; no question about the older Calc-U-1403/1600 Debugger extensions.
- [ ] **`install.sh` in a fresh clone.** Steps: clone the SDK at v1.1.0-pre, `./install.sh`; `./install.sh --yes`;
  `tools/check`. Expected: builds (or downloads) cuasm 1.1.0 into `toolchain/bin` and nothing else, no C compiler or
  `make` needed, no question about other extensions; `--yes`: "unknown option --yes (--force, --tools-only)";
  `tools/check` names the ROM repositories it did not find once and has 0 failures.
- [ ] **Each template, F5.** Setup: Calc-U-1600 with Settings… ▸ Debugger ▸ Debug server (DAP) on.
  Steps: in an empty folder, *Create Debug Project…* for each target, open its `main.asm`, F5. Expected:
  - *PC-12xx, PC-13xx or PC-14xx program* for each model of its second list, *PC-1500A program*, *PC-1600 program*: stops at `START` / `ENTRY` / `start`; Continue shows HELLO, WORLD! until a
    key is pressed on the calculator, then BASIC. The source has `.entry` and `.usage "CALL &{…}"`, not red.
  - *PC-1600 ROM extension*: with a breakpoint in `MODRESET`, F5 powers on and stops there.
  - *PC-1500 ROM extension*: the machine types `RENUM 100,,10`; MODE, `LIST` shows the lines from 100 in steps of 10,
    `RUN` shows 3, 2, 1, DONE.
  - F5 writes `main.bin` and `main.dbg.json` for the two ROM extensions, and no file for the programs.
- [ ] **One source, several SC61860 models.** Setup: a project for the PC-1360. Steps: F5, stop; `.machine pc1401`, F5,
  stop; `.machine pc1403, pc1403h`, F5 for each choice; edit the text and save during the session; Restart. Expected:
  loaded at &8030, &3800, &E030 and &8030; the edit goes in and Restart keeps the chosen model; no error mark in the
  Problems view with two models named.
- [ ] **Diagnostics while typing.** Steps: in a template's `main.asm` type an unknown instruction; save nothing.
  Expected: the error in the Problems view, with its line; it goes when the line is fixed. An error in an included
  file of your own shows in that file.
- [ ] **Go to definition and hover.** Steps: in a PC-1403H project, add `.include "PC1403.inc"` to a source that calls
  `PROMPT_LCD` (not beside `SC61860.inc`), Cmd-click (F12) `PROMPT_LCD`; hover it; Cmd-click the file name of the
  include. Expected: the definition in the SDK's `PC1403.inc`, then on to the routine
  in the commented ROM source; the hover shows its value and both places; the include opens. Find All References on a
  label of `main.asm` lists its uses.
- [ ] **Build task.** Steps: *Run Build Task* ▸ `cuasm: build current file` on the PC-1403H template. Expected:
  `main.bin` and `main.dbg.json` beside the source, and no loadable file; the same with the PC-1600 and PC-1500A
  templates.
- [ ] **An old-syntax project.** Setup: a folder with `.vscode/launch.json` holding a `c1600` configuration without
  `"sdkVersion"` and a zasm-syntax `main.asm` without `.cpu`. Steps: open the folder; F5 *Calc-U-1600: Debug current
  file on PC-1600 (cuasm)*; then `cuasm convert --from zasm main.asm -o main-cuasm.asm`, add `.machine pc1600`, F5 on
  it. Expected: a warning that the configuration "was made by an older Calc-U SDK and no longer works", with
  *Delete* (then *Calc-U-1600: Create Debug Project…*) and *Later*; F5 on the old source fails with cuasm's "no cpu"
  errors; the converted source runs.
- [ ] **An old PC-14xx configuration.** Setup: a folder with `.vscode/launch.json` holding a configuration of type
  `c1403`, with `"sdkVersion": "0.9.0"`. Steps: open the folder; *Delete*. Expected: the same warning; the entry is
  gone, others in the file stay; then the offer to create the project again.
- [ ] **ROM sources from `.dbg.json` (stepping into the ROM).** Steps: PC-1403H project, F11 on `show_text`;
  Step Out; PC-1600 template, F11 into a ROM call. Expected: the editor opens the SDK's ROM source (e.g.
  `PC1600-P0-B0.asm`) on the line the CPU stands on; the Call Stack names the ROM routine; on the PC-1403 Step
  Into goes through the bank switching and Step Out stops after the far call; *Step Into (Verbose)*
  (`Shift+Alt+F11`) stops in the switching.
- [ ] **Disassembly in cuasm syntax.** Steps: while stopped, right-click a frame ▸ **Open Disassembly View** on each
  machine. Expected: the instructions as cuasm writes them (`lidp 0x3C00`, `ptc 2, 0xE0F0`; `sjp 0xE33D`;
  `ld a, (ix + 0x05)`), lower case, `0x` numbers; code no listing or ROM source covers (e.g. the PC-1401's ROM) opens
  as a disassembly named by its address (`C00E.asm`).
- [ ] **Edit and continue.** Steps: F5 a template, stop at its first line; add an instruction above the stopped line
  and save; change a line below; delete the stopped line and save; add a label above another label. Expected: the edit goes in without a restart; the PC
  moves with its line; deleting or changing the stopped line is refused, the old code stays; moved labels give a note
  in the Debug Console (refused with `movedLabels: refuse`).
- [ ] **Restart builds again.** Steps: F5 a template; change its text, *Restart* (`Cmd+Shift+F5`); break a line,
  *Restart*; mend it, *Restart*; the same with the PC-1600 ROM extension. Expected: each restart runs the source as
  the editor shows it, from a clean machine; with the error, "Build: main.asm: 1 error; …", and the session goes on.
- [ ] **An app without a protocol version.** Setup: the Calc-U-1600 1.0.0 prerelease of 2026-12-08. Steps: F5 a
  PC-1600 template; run a Testkit test with `CALCU_APP_1600` set to that app. Expected: "Calc-U-1600 1.0.0 names no
  debug protocol version; this extension needs 1.0. Update the app (https://calc-u.org)." and the session ends; the
  test fails with "… names no harness protocol version; the test kit needs 1.0: update Calc-U".
- [ ] **Debug ROM Reset.** Steps: the command without a session, then in one, from both command groups. Expected: both stop at the
  ROM's first instruction, in the ROM source; without a session, one starts on the model the app shows.
- [ ] **A new launch.json.** Steps: with a PC-1500A source in the editor and no `launch.json`, *Run ▸ Add
  Configuration…* ▸ *Calc-U-1600*; F5 on the source. Expected: one configuration, *Debug current file on PC-1500A*; it
  runs as it is.
- [ ] **Debug Console `asm`.** Steps (PC-1403H template, stopped): `asm 0x8030 lia 5; rtn`; `asm 0x8030` alone, then
  `lia 7`, `loop: jrnzm loop`, `.`; `asm undo`; `asm undo all`; `asm 0x0100 lia 5`. PC-1600 template:
  `asm 0xC100 ld a, 5; ret`; `asm 0xC100 cpu=z80u sll a`; `asm 0x0100 nop`. Expected: each instruction with its
  address and bytes (`8030  02 05  lia 0x05`); the block takes a line at a time until `.`, a line that fails is
  reported and the earlier ones stay; `undo` writes the old bytes back ("Undone: …"); ROM: "0100 can't be written
  (ROM, or no memory there); nothing written."; a listing line written over shows as disassembly.
- [ ] **Registers and banks (Calc-U-1600).** Steps: stopped on the PC-1600 and the PC-1500A, look at Variables ▸
  Registers; a project preset with `debug: { listings: [{ path: …, cpu: z80, bank: 3 }] }`; one with `source:` in
  `program`. Expected: AF, PC, IFF1 / A, X, PU and the flags C, Z, PV; `bank: 3` refused (3a or 3b); `source`
  refused.
- [ ] **A C program.** Setup: SDCC, a checkout of pc1600-sdk, Calc-U-1600 with the debug server on. Steps: *Create
  Debug Project…* ▸ **PC-1600 program in C**, name the checkout; F5 in `main.c`; step; change the text, *Restart*; write
  `key = nope;`, *Restart*. Expected: stops in `main`; `key` shows under Locals; the new text shows; "Undefined
  identifier 'nope'" in the Problems view, and the session goes on.
- [ ] **C programs of pc1600-sdk.** Steps: F5 in `projects/fbrowse/main.c`, choose FB; again, choose FBD, with a preset
  `FBD.pc1600` that has a CE-161 in slot 1. Expected: for FB the message that the `variables` build does not fit, and the
  session runs; FBD stops in `main`; `git status` in pc1600-sdk shows no change.
- [ ] **SDCC 4.2.0.** Setup: Ubuntu 24.04's `sdcc`. Steps: `tools/c-debugging/emulator-test.js <pc1600-sdk> <calcu>`.
  Expected: 0 failures, or only register variables that are not available.
- [ ] **Microsoft's C/C++ extension.** Steps: install it, open the C project's `main.c`. Expected: no red marks.

## Calc-U-1600: the PC-14xx and the PC-1360

- [ ] **Load Program… of each kind.** Setup: PC-1403H; copies of `Calc-U/products/calc-u-1600/examples/pc1403/printer/calendar.bas`,
  `romcopy.tap` (from `sde convert romcopy.asm`, then `sde convert -f tap romcopy.ce140f.bin romcopy.tap`), `romcopy.bin`, `romcopy.tap` renamed `romhdr.bin`, `romcopy.asm`. Steps:
  File ▸ Load Program… each. Expected: the `.bas` loads (`LIST` in PRO mode shows it);
  `.tap` and `romhdr.bin` load at &8400 without asking; `romcopy.bin` asks the address ("hex, e.g. &E030"); `8400`
  loads it; `romcopy.asm` is assembled and loads as its `.ce140f.bin`. Machine Code Loaded names the range (&8400–&844B), the
  advice to keep BASIC off the code and `CALL &8400` ("assumes the entry point is its first byte").
- [ ] **A preset is refused.** Steps: Load Program… `examples/pc1403/printer/calendar.pc1403`. Expected: "calendar.pc1403
  is a preset; use Load Preset… to load it."
- [ ] **An `.asm` that does not assemble, or takes a built-in include.** Steps: Load Program… a source with an unknown
  instruction; then the PC-1403H project's `main.asm` alone (it includes `SC61860.inc`; needs the app with cuasm 1.5.0). Expected: "… does not
  assemble:" with cuasm's message and line; the template assembles with the built-in include and loads at &8030.
- [ ] **Dropping files.** Steps: drop `romcopy.asm`, then `calendar.bas`, onto the window. Expected: as with Load
  Program….
- [ ] **New models.** Steps: Machine ▸ Model: PC-1401, PC-1402; load `calendar-1401.bas`; File ▸ Examples ▸ Printer.
  Expected: each with its faceplate and 16-character display; the program lists with its keywords and prints on the
  CE-126P.
- [ ] **Harness on the PC-1403H.** Steps: `Calc-U-1600.app/Contents/MacOS/Calc-U-1600 --serve`, type `model PC-1403H`,
  `about`, `wait 2s`, `pause`, `disassemble sc61860 0x0000 4`. Expected: "product: Calc-U-1600 (c1600)", "version: 1.1.0",
  "preset format: 2", "model: PC-1403H" and each ROM file with its MD5; the disassembly `wait 0xE0`, `lia 0x01`,
  `lip 0x5F`, `exam`.

## Calc-U-1600: the PC-1500 and the PC-1600

- [ ] **Load Program… on the PC-1500.** Setup: File ▸ Load Preset… `Calc-U/products/calc-u-1600/examples/pc1500/machine-code/memtest_stock.pc1500`
  (a PC-1500 without module). Steps: Load Program…
  `examples/pc1500/machine-code/memtest.asm`; `memtest.ce158.bin` (from `sde convert memtest.asm`); `memtest_stock.bin`
  (headerless). Expected: the `.asm` is assembled and loads at &40C5–&417C, the advice `NEW &417D`
  and `CALL &40C5`, typed for you; the `.ce158.bin` the same without asking; the headerless file asks its address.
- [ ] **BASIC on the PC-1600.** Setup: a PC-1600; MODE to PRO, `NEW0`. Steps: Load Program…
  `examples/pc1600/basic/hanoi.bas`; `LIST`; MODE, `RUN`. Expected: the listing loads and runs (the Towers of Hanoi).
- [ ] **Load Program… on the PC-1600.** Setup: PC-1600; File ▸ Load Preset… `examples/pc1600/machine-code/Calculat.pc1600` (makes
  S2:CC.CFG). Steps: Load Program… `PC-1600-ROM-Dev/disasm/programs/CALCULAT/CALCULAT.asm`; ENTER; `5 ENTER 7
  ENTER +`; MODE. Then Load Program… `examples/pc1600/machine-code/CALCULAT.BIN` (PC-1600 header) and `cuasm --raw
  CALCULAT.asm -o calc-raw.bin` (headerless). Expected: the `.asm` loads at &D000 with `CALL &D003` typed; CalCula
  shows 12; MODE goes back to BASIC; the `.BIN` loads the same without asking; the headerless file asks for a Z-80
  address in MODE 0 (an LH5803 address in MODE 1).
- [ ] **A preset is refused; a bad `.asm`.** Steps: Load Program… `memtest_stock.pc1500`; a source without
  `.machine`. Expected: "… is a preset; use Load Preset… to load it."; the source is refused with cuasm's message.
- [ ] **Dropping an `.asm`.** Steps: drop `memtest.asm` onto the window (PC-1500). Expected: as Load Program….
- [ ] **Programs folder migration.** Setup: quit the app; in `Calc-U-1600.ini` (macOS: `~/Library/Application
  Support/Calc-U-1600/`) set `[folders] basic-programs = fixed:<folder A>` and `machine-code = <folder B>`, no
  `programs`. Steps: start the app; open Settings… ▸ Folders; File ▸ Load Program…. Expected: the file has
  `programs = fixed:<folder A>` and no `basic-programs` or `machine-code`; Settings shows Programs folder as folder A;
  Load Program… opens there.
- [ ] **Debugger in the app.** The Calc-U-SDK tests above for the PC-1600 and PC-1500A templates, with
  Calc-U-1600 (port 32168).
- [ ] **Harness without a checkout.** Steps: `Calc-U-1600.app/Contents/MacOS/Calc-U-1600 --serve`, type `about`.
  Expected: "product: Calc-U-1600 (c1600)", "version: 1.1.0", the model and its ROM files with their MD5s.

## Calc-U-59

- [ ] **`about` in the harness.** Setup: Calc-U at the Calc-U-59 prerelease's tag, the harness `calcu` built
  (`docs/Building.md`). Steps: in `products/calc-u-59`, `calcu --product c59 about`. Expected: "product: Calc-U-59
  (c59)", "version: 3.2.0", "preset format: 2", "model: TI-59", then each ROM file (TMC0582.txt, TMC0583.txt,
  TMC0571B.txt, the constant ROMs, the module's `ML.rom.yaml @slot-1`) with its MD5.
- [ ] **The app runs as before.** Steps: start Calc-U-59, a few keys, a startup preset. Expected: as in 3.1.0.
