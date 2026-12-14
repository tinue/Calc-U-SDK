# To do

Open items of the SDK. The disassemblies and includes are fixed in the ROM-Dev repositories and exported again
(CLAUDE.md); the apps' items are Calc-U's, cuasm's are in Calc-U-Asm's TODO.md.

## PC-1600 (PC-1600-ROM-Dev)

- **OLD `TIMESTOK`:** NEW has it at 37EC (`PC1600-NEW.inc`); its address in the OLD ROM is not identified.

## PC-1500 (PC-1600-ROM-Dev)

- **Long comments** in the generated sources and includes are not wrapped: some lines run past 200 characters
  (`PC-1500-A03.asm`, `PC1500.inc`).

## ROM repositories

- **`disasm/` in PC-1403-ROM, PC-1500-ROM and PC-1600-ROM** holds the same sources as `machines/*/disasm/` here.
  Whether the ROM repositories keep their copy is to be decided.

## The extension

- **The `.vsix` packs `machines/*/disasm`** with its `.dbg.json` files: 27 files, about 11 MB of the package's 31 MB
  unpacked (6.5 MB packed). Without them the ROM sources still place their lines, by the addresses in their
  comments, but without tables and texts; whether to slim the package is open.

## Calc-U apps and the test kit

- **Untested:** `--serve` on Windows (stdio), and the test kit's search for an installed app on Windows (coded
  only; tested on macOS, and on Linux with the AppImages on Ubuntu 26.04 arm64).
- **Calc-U-59 has no `--serve`.**
- **The apps bundle only the examples `examples/bundle.yaml` lists**, so the kit's `$examples` holds those alone.
