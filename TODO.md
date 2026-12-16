# To do

Open items of the SDK. The disassemblies and includes are fixed in the ROM-Dev repositories and exported again
(CLAUDE.md); the apps' items are Calc-U's, cuasm's are in Calc-U-Asm's TODO.md.

## PC-1600 (PC-1600-ROM-Dev)

- **OLD `TIMESTOK`:** NEW has it at 37EC (`PC1600-NEW.inc`); its address in the OLD ROM is not identified.

## PC-1500 (PC-1600-ROM-Dev)

- **Long comments** in the generated sources and includes are not wrapped: some lines run past 200 characters
  (`PC-1500-A03.asm`, `PC1500.inc`).

## The extension

- **The `.vsix` packs `machines/*/disasm`** with its `.dbg.json` files: 47 sources, about 47 MB unpacked; the
  package's size is to be measured. Without them the ROM sources still place their lines, by the addresses in their
  comments, but without tables and texts; whether to slim the package is open.

## Calc-U apps and the test kit

- **Untested:** `--serve` on Windows (stdio), and the test kit's search for an installed app on Windows (coded
  only; tested on macOS, and on Linux with the AppImages on Ubuntu 26.04 arm64).
- **Calc-U-59 has no `--serve`.**
- **The apps bundle only the examples `examples/bundle.yaml` lists**, so the kit's `$examples` holds those alone.

## Pins

- **Pin cuasm by commit** (ReleaseIt `read.commit`): with it `release train run --pre` can tell whether the pin
  on a re-cut Calc-U-Asm `-pre` is still current. Without it, every `--pre` run re-runs the pin's `update` on this
  Mac (only slower, no extra CI). install.sh already records the commit: add
  `commit: '(?m)^CUASM_COMMIT=(\S+)'` to the cuasm pin's `read` in release.yaml. Then `release pins` also flags a
  moved `-pre` as `MOVED`.
