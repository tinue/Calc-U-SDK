# Writing machine code with Calc-U-SDK

For agents (and people) who write programs for the PC-1403/1401/1421/1460/1475/1350/1360/1261,
PC-1500/1500A or PC-1600.

## ROM and RAM names come from the include, never from your program

- Every ROM routine, system RAM address and I/O port a program uses is in `machines/<machine>/include/`:
  - PC-1403H / PC-1403 (cuasm): `PC1403.inc`, used as `.include "PC1403.inc"`. It also names the CPU's internal RAM
    (`I`, `J`, `A`, `B`, `XL` … `N`, `XREG` … `WREG`, `IA`, `IB`, `FO`, `C`): write `lp XREG`, not `lp 0x10`. The
    syntax is Calc-U-Asm's `docs/syntax.md` (github.com/tinue/Calc-U-Asm).
  - PC-1401 / PC-1402: `PC1401.inc`; PC-1421: `PC1421.inc`; PC-1460: `PC1460.inc`; PC-1475: `PC1475.inc`; PC-1350 and PC-1350J: `PC1350.inc` (ROM version 1) or `PC1350-V0.inc` (version 0), never both; PC-1360 (both ROM
    versions): `PC1360.inc`; PC-1261 / PC-1260 / PC-1262: `PC1261.inc`. Each names the internal RAM as `PC1403.inc`
    does.
  - Several of these SC61860 models, or one with a RAM card: `.include "SC61860.inc"` below `.machine` and `.mem1`. It
    includes the model's own file and adds `PROG_START` (write `.org PROG_START`), `TEXT_COLS` (16 or 24) and the macros
    `clear_screen`, `show_text TEXT, LENGTH` and `wait_key`; its header says what they change. It takes one model per
    assembly (`cuasm --machine` picks one of a list) and refuses the PC-1260 and PC-1262. The start template of the
    SC61860 models (`machines/sc61860/templates/`) uses it.
  - PC-1500 / PC-1500A (cuasm, `.cpu lh5801`): `.include "PC1500.inc"` (names the same in A01, A03 and A04) or one of
    `PC1500-A01.inc`, `-A03.inc`, `-A04.inc`, never both kinds; `CE150.inc`, `CE158.inc` for the peripherals.
  - PC-1600 (cuasm): `.include "PC1600.inc"` (names the same in NEW and OLD) or `PC1600-NEW.inc` / `-OLD.inc` for
    the Z80 (`.cpu z80`), `PC1600-LH5803*.inc` for the LH5803 (`.cpu lh5803`).
- A source written for another assembler is converted to cuasm first:
  `cuasm convert --from sc61|sdas|tasm|zasm X.asm -o Y.asm`.
- Don't define a ROM or RAM address in a program (`SHOWTEXT = 0x1D58`, `RAM_END_H .equ 0x7864`). If the name you
  need is not in the include, look it up in `disasm/` and say that the include lacks it; don't invent a name.
- A cuasm project has no copy of its include: cuasm has the SDK's includes built in (`cuasm include` lists them),
  in the extension and in a terminal. A copy beside the source wins.
- A project keeps all its files in one folder: the emulators assemble a dropped `.asm` with its own folder and the
  built-in machine includes only (in the browser, with the built-in includes only).

## Look routines up in the disassembly

- `machines/<machine>/disasm/` holds the commented ROMs. Search them by name or address. A routine's header gives its
  interface: `Entry parameters`, `Modified registers`, `Error conditions`. Read it before you call a routine, and
  keep to it: the registers it changes are lost.
- Lines marked `***` are known ROM bugs and quirks.
- PC-1403: the banks 08-0B are at 4000-7FFF, one at a time. Call a banked routine only through its name in
  `PC1403.inc`, which is the internal-ROM slot or stub that switches the bank; its comment gives the bank address.
  The far-call contract is in the include's header (J is set by the stub, a Z result is lost, at most 7 nested).
  `(contract not documented)` means its registers are not worked out yet: read the code.
- PC-1475: as the PC-1360, through `PC1475.inc`; it has one ROM version.
- PC-1360: banks 0-7 (register 3400) at 4000-7FFF, called the same way through `PC1360.inc`, whose header gives the
  contract of its fixed entry table; the bank addresses in its comments are ROM version 5's, version 2's follow
  where they differ ("V2 …"). PC-1401/1402 and PC-1421: no banks; the BASIC ROM at
  8000-FFFF is always mapped.
- PC-1600: a routine in another bank is reached through the ROM's far call (`rst 0x20` / bank / address): write
  `farcall NAME`, the include's one macro, not a plain `call`. Such a name is a constant with its bank
  (`B3RDSK = 0x4008 @ 3`); `farcall` of a name without a bank is an error, and a plain `call` of a banked name calls
  the address in whatever bank is switched in.
- Don't take an address from memory or another source when the disassembly has it: the disassemblies reassemble
  byte-identical to the dumps, so their addresses are right.

## Build, run and test

- `.machine` names each model the program runs on, one or a list (`pc1260`, `pc1261`, `pc1262`, `pc1350`, `pc1360`,
  `pc1401`, `pc1402`, `pc1403`, `pc1403h`, `pc1421`, `pc1460`, `pc1475`, `pc1500`, `pc1500a`, `pc1600`:
  `.machine pc1500, pc1500a`); the emulators refuse it on any other model. `.mem`, `.mem1`, `.mem2` name the memory
  module a slot needs (`.mem ce161`; a RAM card of the PC-1350, PC-1460, PC-1360 or PC-1475: `.mem1 card8k`); `machine()` and
  `mem()` ask for both in a condition, so `.org` can follow from them.
- Assembler: `toolchain/bin/cuasm` after `./install.sh`. `cuasm --debug X.asm` writes the plain bytes `X.bin` and
  the debugger's `X.dbg.json`. cuasm writes no loadable file: `sde convert X.asm` makes the one its `.machine` loads
  (`X.ce140f.bin` for the PC-1403, the PC-1360 and the PC-1475, `X.tap` for the PC-1401, PC-1402 and PC-1421, or with `-f binary`
  `X.ce140f.bin` too, `X.ce158.bin` for the PC-1500, `X.pc1600.bin` for the
  PC-1600), `sde put X.asm` sends it (to the SC61860 machines as a tape).
  A program declares `.entry` (the run address, for every machine; only a tape of an SC61860 machine has no place for it) or, when it is CALLed with
  arguments, `.usage "…"`, the line `sde put` prints on how to start it, and `.breakpoint` a label where the
  debugger stops once.
  The extension assembles with the same cuasm in WebAssembly (`toolchain/wasm`), which writes the same files.
- Run and debug in Calc-U with the VS Code extension (`vscode/calcu-debug`); test from pytest with `calcu-testkit`
  (`python/`, manual in `docs/testkit/manual.md`).
- C programs for the PC-1600 (SDCC, pc1600-sdk, a Makefile on its `sdk/mk/pc1600.mk`): the extension builds and debugs
  them (`docs/debugger/manual.md`, "Debug a C program"). Their ROM names come from pc1600-sdk's headers, not from
  `PC1600.inc`. The debugger's `variables` build is not the shipping code: measure size and time on `make`'s.
- Machine facts (memory maps, I/O, timing) come from the hardware references PC-1403-Ref and PC-1600-Ref; don't
  invent them.
