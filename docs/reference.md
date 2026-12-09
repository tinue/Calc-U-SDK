# Reference

## What is in the SDK

```
install.sh                      the setup: reports the apps, puts cuasm into toolchain/, installs the extension
toolchain/                      made by install.sh, not in git: bin/cuasm, wasm/ (the extension's cuasm), licenses/
machines/pc1403/                PC-1403H, SC61860
  disasm/pc1403h/               the commented ROM: internal ROM and banks 08-0B
  include/PC1403.inc
  templates/pc1403h-program/
machines/pc1500/                PC-1500, PC-1500A, LH5801
  disasm/{a01,a03,a04,ce150,ce158}/
  include/                      PC1500.inc, PC1500-A01/A03/A04.inc, CE150.inc, CE158.inc
  templates/                    pc1500a-program, pc1500-bus-rom
machines/pc1600/                PC-1600, Z80 and LH5803
  disasm/{new,old,ce1600p}/
  include/                      PC1600.inc, PC1600-NEW/OLD.inc, PC1600-LH5803*.inc
  templates/                    pc1600-program, pc1600-bus-rom
vscode/calcu-debug/             the VS Code extension, Calc-U Debugger
python/                         the test kit, calcu-testkit
docs/                           this documentation
tools/                          check, install_vscode_extension.sh and the SDK's own build tools
```

The release's `.vsix` carries `machines/` (the commented ROMs, includes and templates) and the WebAssembly cuasm, so
the extension needs nothing else from the SDK.

**The commented ROMs** (`machines/*/disasm/`) are annotated disassemblies. Each reassembles byte-identical to its ROM
dump and names that dump and its MD5 in its first lines; the debugger picks the source of the ROM a machine runs by
that MD5. They and the includes are generated from the ROM work and exported here: a wrong name or comment is
[reported](https://github.com/tinue/Calc-U-SDK/issues), not edited in the SDK.

## cuasm on the command line

The extension doesn't need it; you do to build from a terminal, a script or a Makefile. `./install.sh` puts it into
`toolchain/bin/cuasm` ([Installation, route B](installation.md#route-b-clone-the-sdk)).

```sh
cuasm --debug -I <SDK>/machines/pc1403/include main.asm     # main.bin, main.dbg.json, main.tap
cuasm --debug -I <SDK>/machines/pc1500/include main.asm     # main.bin, main.dbg.json, main.ce158.bin
cuasm --debug -I <SDK>/machines/pc1600/include main.asm     # main.bin, main.dbg.json, main.pc1600.bin
cuasm --list main.asm                                       # also main.lst, the listing
cuasm convert --from sc61|sdas|tasm|zasm their.asm -o mine.asm   # a source of another assembler, in cuasm's syntax
cuasm disasm --cpu z80 --org 0xC0C5 prog.bin -o prog.asm    # a binary, as a source that reassembles to it
cuasm --help                                                # everything
```

`-I` is needed for the SDK's includes (the extension adds it by itself). The syntax is in cuasm's
[syntax guide](https://github.com/tinue/Calc-U-Asm/blob/main/docs/syntax.md).

## The extension's settings

VS Code ▸ **Settings** (`Cmd+,` / `Ctrl+,`) ▸ search for `c1403` or `c1600`. Each setting exists for both apps.

| Setting | Default | What it does |
|---|---|---|
| `c1403.port`, `c1600.port` | `32140`, `32168` | the app's debug server port, as in its Settings ▸ Debugger |
| `….liveApply` | `onSave` | when an edit goes into the running machine: `onSave`, `onEdit` (after each change that assembles), `manual` (*Apply Edits*) |
| `….movedLabels` | `apply` | an edit that moves labels: `apply` with a warning, or `refuse` |
| `….checkWhileTyping` | `true` | check a source for errors while you type |
| `….includeDirs` | none | more folders for `.include`, searched before the SDK's |
| `….romSources` | none | more folders with ROM sources, beside the SDK's |
| `….romListings`, `….romSymbols` | none | debug info or symbol tables of ROM code you assembled yourself, loaded into every session |

The extension's [README](../vscode/calcu-debug/README.md) describes every setting and launch configuration key in
detail.

## Launch configurations

You don't need one: F5 debugs the `.asm` in the editor. For a fixed setup (a particular preset, a program built by
a Makefile, a ROM extension), **Run ▸ Add Configuration…** offers the Calc-U ones. A configuration the extension writes
carries `"sdkVersion"`; one from an older SDK format is offered for deleting when you open its folder, never
converted. The keys are in the extension's [README](../vscode/calcu-debug/README.md#configuration-keys).

## Checking the SDK

From a clone, after `./install.sh`:

```sh
tools/check
```

reassembles every ROM source, assembles every template with its includes, and checks every include's names against
the ROM sources. With the ROM dumps at hand it also compares each reassembled ROM with its dump. It looks for the
dump repositories ([PC-1403-ROM](https://github.com/tinue/PC-1403-ROM),
[PC-1500-ROM](https://github.com/tinue/PC-1500-ROM), [PC-1600-ROM](https://github.com/tinue/PC-1600-ROM)) in this
order:

1. the folders given with `tools/check --dumps DIR …`;
2. the folders in `$CALCU_ROM_DUMPS`, separated by `:`;
3. beside the SDK: clone them into the same folder as `Calc-U-SDK`;
4. in `../../sharp/*/` from the SDK.

It says which repositories it did not find. The easiest setup is step 3:

```sh
cd ~/Development                     # the folder that holds Calc-U-SDK
git clone https://github.com/tinue/PC-1403-ROM.git
git clone https://github.com/tinue/PC-1500-ROM.git
git clone https://github.com/tinue/PC-1600-ROM.git
```

## Uninstalling

- **The extension:** Extensions view ▸ *Calc-U Debugger* ▸ **Uninstall**, or `code --uninstall-extension
  calcu.calcu-debug`.
- **The SDK:** delete its folder; `toolchain/` inside it holds everything `install.sh` made.
- **The apps:** as any app on your system. Their settings are in `~/Library/Application Support/<App>/` (macOS) or
  `%APPDATA%\<App>\` (Windows).
