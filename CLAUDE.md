# Calc-U-SDK

The developer kit for machine code on the machines the Calc-U emulators run: the commented ROMs, include files, the
VS Code debugger extension, project templates, the Python test kit and the toolchain installer. See README.md for the
layout; AGENTS.md for the rules a program written with the SDK follows (read it before writing any machine code).

Siblings: `../Calc-U` (the emulators; the DAP server, the harness and the apps' `--serve` the SDK talks to) and
`../Calc-U-Site`. The ROM work happens in the private ROM-Dev repositories
(`~/Development/sharp/PC-1403/PC-1403-ROM-Dev`, `~/Development/sharp/PC-1600/PC-1600-ROM-Dev`); the dumps are in the
public PC-1403-ROM, PC-1500-ROM and PC-1600-ROM.

## Rules

- **`machines/*/disasm/` and `machines/*/include/` are generated, never edited here.** They come from the ROM-Dev
  repositories' builders. The sources are copied in by their export scripts (PC-1403-ROM-Dev
  `disasm/tools/export-asm.py`; PC-1600-ROM-Dev `tools/export-asm-pc1500.py`, `tools/export-asm-pc1600.py`), which
  check each source's MD5 against its dump. The includes go from there into Calc-U-Asm, which builds them into
  cuasm; `machines/*/include/` is the pinned cuasm's copy, written by the cuasm pin's `update` (`cuasm include
  --export machines`) and compared by `tools/check`. A wrong name or comment is fixed in the `.ann` there and
  exported again.
- **An include is never written by hand.** A name a program needs and the include lacks is added in the ROM-Dev
  builder.
- **The SC61860 models share one template**, `machines/sc61860/templates/sc61860-program`: `{{machine}}` is the model
  asked for at creation. What differs between them (start address, display routines) is in `SC61860.inc`, which
  ROM-Dev's `disasm/tools/sharedinc.py` holds; a new model gets an entry there, not a template.
- **Templates use the include's names** and define no ROM or RAM address of their own. A template change keeps its
  assembled bytes unless the change is meant to alter them.
- **The extension has one debug type, `c1600`,** for every model of Calc-U-1600 (port 32168), with the settings
  `c1600.*`. Its models and project choices are in `vscode/calcu-debug/models.json`; `tools/check` compares them with
  the presets, includes, listings and templates. The type `c1403` is gone: `outdated.js` offers to delete its
  configurations. The test kit's `calcu_product = c1403` stays: it picks the Python machine class.
  Pre-release, there is no backward compatibility: a launch configuration carries `"sdkVersion"` (the format's,
  `CONFIG_VERSION` in `outdated.js`, raised only when the format changes), and an older one is offered for deleting,
  never converted. Calc-U's `docs/DAP.md` is the binding specification of the protocol; a change to what the
  extension sends or expects updates it there first.
- **The SDK has no pin on the emulators; the protocols have versions.** `DAP_VERSION` (`calcuDebug.js`) and
  `HARNESS_VERSION` (`python/calcu_testkit/harness.py`) are what the SDK needs of the app. When they are raised is in
  Calc-U's `docs/DAP.md` and `docs/formats/harness.md` ("Protocol version"): both are 1.0.
  An SDK that needs a new version is released after the app that has it.
- **`tools/check` passes before every commit** (`./install.sh --tools-only` first). It reassembles every ROM source,
  assembles every template with its includes and checks every include's names against the sources. It compares
  each source with its dump when it finds the ROM repositories (here: `../../sharp/PC-1403/PC-1403-ROM`,
  `../../sharp/PC-1600/PC-1500-ROM`, `../../sharp/PC-1600/PC-1600-ROM`); all 66 dumps are compared.
  Its part `bundle` fails when an include, or a ROM source an include names, is missing; packaging the `.vsix` and the
  release zip checks the same (`tools/sdk_inventory.py`).
- **cuasm is built, never committed.** `install.sh` pins it (commit and SHA-256); `toolchain/` is git-ignored. A
  new pin is checked with `tools/check`. The extension's cuasm-wasm (`toolchain/wasm`, packed into
  the `.vsix`) is only downloaded, from the same cuasm release as the binary, never built here; `CUASM_WASM_DIR`
  (a local Calc-U-Asm build) is for development, never for a release.
- Working language English. One branch per release: work goes on `dev-X.Y.Z`, never on `main`.
  The `release` tool squash-merges it to `main` on release and cuts the next `dev-` branch (`release --next`).
  Short feature branches are optional, to keep parallel features apart, and merge back into the `dev-` branch.
  `CHANGELOG.md` gets one terse line per user-visible change, under the work-in-progress version.
- The SDK's versions and tags are its own (`v0.1.0`, the extension's `package.json` version; the test kit's follows
  it). Releases are cut with ReleaseIt's `release` (`release.yaml`): its checks (`install.sh`, `tools/check`) run on
  the Mac, which also builds the assets, a zip without binaries plus the `.vsix` (`tools/release.py`). **No GitHub
  workflow**, none on push or on a tag: none is added. Running `release` is the user's decision.
