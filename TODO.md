# To do

Open items of the SDK. The disassemblies and includes are fixed in the ROM-Dev repositories and exported again
(CLAUDE.md); the apps' items are Calc-U's, cuasm's are in Calc-U-Asm's TODO.md.

## PC-1600 (PC-1600-ROM-Dev)

- **Same names in B3 and B6:** LCDRDY, LCDPAGE, LCDBUSY, LCDFREE, COMPUTC, T_BON, T_BONOFF, T_BOUT, T_BUZON, T_SOUT,
  T_SWAIT name different routines in the two banks. They are left out of `PC1600*.inc` (listed in its header); rename
  one of each pair, then they can go in.
- **CE-1600P banks B4 and B5** are not in the includes.
- **OLD `TIMESTOK`:** NEW has it at 37EC (`PC1600-NEW.inc`); its address in the OLD ROM is not identified.

## PC-1500 (PC-1600-ROM-Dev)

- **CE-158 `TRACE`** at 788E against the system ROM's `TRACE_PARAM`: which name is right, and whether both belong in
  the includes (`CE158.inc` leaves `TRACE` out, under "Not here").
- **No LH5810 I/O names** in the PC-1500 `.ann`, so `PC1500*.inc` has no LH5810 ports (its I/O section has the
  CE-150's registers only; `CE158.inc` has F00B–F00F from the CE-158's source).
- **Long comments** in the generated sources and includes are not wrapped: some lines run past 200 characters
  (`PC-1500-A03.asm`, `PC1500.inc`).

## ROM repositories

- **`disasm/` in PC-1403-ROM, PC-1500-ROM and PC-1600-ROM** holds the same sources as `machines/*/disasm/` here.
  Whether the ROM repositories keep their copy is to be decided.

## Documentation

- **README** lists "PC-1401, PC-1402 to follow" for the SC61860 row; Calc-U-1403 0.2.0 runs both. Whether the SDK
  supports them (templates, includes) is to be settled before the row changes.

## The extension

- **The `.vsix` packs `machines/*/disasm`** with its `.dbg.json` files: 27 files, about 10 MB of the package's 28 MB
  unpacked (5.8 MB packed). Without them the ROM sources still place their lines, by the addresses in their
  comments, but without tables and texts; whether to slim the package is open.

## Calc-U apps and the test kit

- **Protocol versions to 1.0** for the release of Calc-U-1600 1.0.0: `DAP_VERSION` (`vscode/calcu-debug/calcuDebug.js`)
  and `HARNESS_VERSION` (`python/calcu_testkit/harness.py`), with the same two in Calc-U (its TODO.md). 0.9 and 1.0
  refuse each other: the apps and the SDK go out together.
- **Untested:** `--serve` on Windows (stdio), and the test kit's search for an installed app on Windows (coded
  only; tested on macOS, and on Linux with the AppImages on Ubuntu 26.04 arm64).
- **Calc-U-59 has no `--serve`.**
- **The apps bundle only the examples `examples/bundle.yaml` lists**, so the kit's `$examples` holds those alone.
