# Writing machine code with Calc-U-SDK

For agents (and people) who write programs for the PC-1403/1401, PC-1500/1500A or PC-1600.

## ROM and RAM names come from the include, never from your program

- Every ROM routine, system RAM address and I/O port a program uses is in `machines/<machine>/include/`:
  - PC-1403H / PC-1403 (cuasm): `PC1403.inc`, used as `.include "PC1403.inc"`. It also names the CPU's internal RAM
    (`I`, `J`, `A`, `B`, `XL` … `N`, `XREG` … `WREG`, `IA`, `IB`, `FO`, `C`): write `lp XREG`, not `lp 0x10`. The
    syntax is Calc-U-Asm's `docs/syntax.md` (github.com/tinue/Calc-U-Asm); `cuasm convert --from sc61 X.asm` converts
    an sc61 source.
  - PC-1500 / PC-1500A (cuasm, `.cpu lh5801`): `.include "PC1500.inc"` (names the same in A01, A03 and A04) or one of
    `PC1500-A01.inc`, `-A03.inc`, `-A04.inc`, never both kinds; `CE150.inc`, `CE158.inc` for the peripherals.
    `cuasm convert --from sdas X.asm` (or `--from tasm`) converts a source of the old assemblers.
  - PC-1600: `PC1600*.inc` for the Z80 (zasm, `#include`) and `PC1600-LH5803*.inc` for the LH5803 (cuasm,
    `.cpu lh5803`).
- Don't define a ROM or RAM address in a program (`SHOWTEXT = 0x1D58`, `RAM_END_H .equ 0x7864`). If the name you
  need is not in the include, look it up in `disasm/` and say that the include lacks it; don't invent a name.
- A cuasm project has no copy of its include: the extension searches the SDK's `machines/<machine>/include/` (and
  the folders of the `c1403.includeDirs` / `c1600.includeDirs` setting); in a terminal,
  `cuasm -I <SDK>/machines/<machine>/include`. A copy beside the source wins. PC-1600 Z80 projects (zasm) get a copy
  of their include until the Z80 switches to cuasm.

## Look routines up in the disassembly

- `machines/<machine>/disasm/` holds the commented ROMs. Search them by name or address. A routine's header gives its
  interface: `Entry parameters`, `Modified registers`, `Error conditions`. Read it before you call a routine, and
  keep to it: the registers it changes are lost.
- Lines marked `***` are known ROM bugs and quirks.
- PC-1403: the banks 08-0B are at 4000-7FFF, one at a time. Call a banked routine only through its name in
  `PC1403.inc`, which is the internal-ROM slot or stub that switches the bank; its comment gives the bank address.
  The far-call contract is in the include's header (J is set by the stub, a Z result is lost, at most 7 nested).
  `(contract not documented)` means its registers are not worked out yet: read the code.
- PC-1600: a routine in another bank is reached through the ROM's far-call mechanism; use the include's macro for it,
  not a plain `call`.
- Don't take an address from memory or another source when the disassembly has it: the disassemblies reassemble
  byte-identical to the dumps, so their addresses are right.

## Build, run and test

- Assemblers: `toolchain/bin/` after `./install.sh` (cuasm, zasm; sdaslh5801, sdld, makebin for older
  LH5801 projects). `cuasm --debug X.asm` writes `X.bin`, the debugger's `X.dbg.json` and, with `.machine pc1403`, the
  tape image `X.tap`, with `.machine pc1500` the CE-158 file `X.ce158.bin` (start address from `.entry`). The extension
  assembles with the same cuasm in WebAssembly (`toolchain/wasm`), which writes the same files.
- Run and debug in Calc-U with the VS Code extension (`vscode/calcu-debug`); test from pytest with `calcu-testkit`
  (`python/`, guide in `docs/testing/`).
- Machine facts (memory maps, I/O, timing) come from the hardware references PC-1403-Ref and PC-1600-Ref; don't
  invent them.
