# Changelog

## [0.1.0] - work in progress

- The commented ROMs: PC-1403H; PC-1500/1500A A01, A03, A04, CE-150, CE-158; PC-1600 NEW and OLD (Z80 and LH5803),
  CE-1600P. Before, in PC-1403-ROM, PC-1500-ROM and PC-1600-ROM.
- Include files with the ROMs' routines, system RAM and I/O for sc61, sdaslh5801 and zasm.
- One VS Code extension, Calc-U Debugger, replaces Calc-U-1403 Debugger and Calc-U-1600 Debugger (uninstall them):
  it brings the commented ROMs as ROM sources, *Create Debug Project…* copies the machine's include, Step Into
  (Verbose) for both products, the assemblers from `install.sh`, a warning when the app is too old.
- The Python test kit as a package, `calcu-testkit`, which runs the released apps (`--serve`), with a PC-1403 part.
- `install.sh` builds sc61, zasm and sdaslh5801/sdld/makebin.
