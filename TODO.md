# To do

Open questions left from building the SDK (2026-12-06). The disassemblies and includes are fixed in the ROM-Dev
repositories and exported again (CLAUDE.md); the apps' items are Calc-U's.

## PC-1600 (PC-1600-ROM-Dev)

- **Same names in B3 and B6:** LCDRDY, LCDPAGE, LCDBUSY, LCDFREE, COMPUTC, T_BON, T_BONOFF, T_BOUT, T_BUZON, T_SOUT,
  T_SWAIT name different routines in the two banks. They are left out of `PC1600*.inc` (listed in its header); rename
  one of each pair, then they can go in.
- **CE-1600P banks B4 and B5** are not in the includes.
- **OLD `TIMESTOK`:** NEW has it at 37EC; its address in the OLD ROM is not identified.
- **PC-1600-ROM's `disasm/`** is older than `machines/pc1600/disasm/` here (the trampolines are renamed, e.g.
  `PRINT_T` is now `K_PRINT_T`). Removing the ROM repositories' `disasm/` is still to be decided.

## PC-1500 (PC-1600-ROM-Dev)

- **CE-158 `TRACE`** at 788E against the system ROM's `TRACE_PARAM`: which name is right, and whether both belong in
  the includes.
- **No LH5810 I/O names** in the PC-1500 `.ann`, so `PC1500*.inc` has no I/O ports.
- **Long comments wrap** in the generated sources and includes.

## Calc-U apps and the test kit

- **Untested:** `--serve` on Windows (stdio) and as an AppImage, and the test kit's search for an installed app on
  Windows and Linux (coded only, tested on macOS).
- **Calc-U-59 has no `--serve`.**
- **The apps bundle only the examples `examples/bundle.yaml` lists**, so the kit's `$examples` holds those alone.
