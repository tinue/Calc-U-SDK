# Calc-U-SDK: a separate repo for PC-1403/1500/1600 machine-code development

*Plan as of 2026-12-06; postponed. Before starting, re-read the TODO files named under "State of the
work" below; they move on.*

## Context

Agents and users who write machine code for these machines define ROM and RAM addresses by hand.
For example, the PC-1403H template has `SHOWTEXT: EQU $1D58`, which the ROM calls `PROMPT_LCD`, and
the PC-1500 examples have `RAM_END_H .equ 0x7864`, which appears in three files. Yet the ROMs are
disassembled and commented, and every disassembly reassembles byte-identical:
- PC-1403H: in `PC-1403-ROM-Dev`, published in `PC-1403-ROM/disasm`.
- PC-1500 A01/A03/A04, CE-150, CE-158: in `PC-1600-ROM-Dev`, published in `PC-1500-ROM/disasm`.
- PC-1600 Z80 and LH5803 (new and old), CE-1600P: in `PC-1600-ROM-Dev`, published in
  `PC-1600-ROM/disasm`.

The pieces are spread over several places:
- One include exists, PC-1403-ROM-Dev's `PC1403.inc`, but it is not published.
- The VS Code extensions live in Calc-U and are not released.
- The Python test kit needs a built Calc-U checkout.
- The assemblers have to be found and built by hand.

**Goal:** one repo that a developer (or an agent) installs once. It holds:
- the commented ROMs
- include files
- the merged debug extension
- the project templates and examples
- the Python test kit, extended to the PC-1403/1401
- an install script for the assemblers

**Decided:**
- It is a separate repo: **Calc-U-SDK**.
- Only `disasm/` moves out of the ROM repos. The dumps and dumpers stay, and Calc-U's ROM path
  does not change.
- The two extensions move into the SDK, merged into one.
- The assemblers come through an install script, not as binaries.
- The test kit moves too. The released app runs the harness (`--serve`), so no checkout is needed.

## Repo: `~/Development/calc-u/Calc-U-SDK` (`git@github.com:tinue/Calc-U-SDK.git`)

- It lives next to `Calc-U` and `Calc-U-Site`. It is empty and private now, and goes public with its
  first release.
- Like Calc-U-Site it gets its own `CLAUDE.md`, and Calc-U's `CLAUDE.md` names it as a sibling.
- Its README says the SDK is not Sharp's.

```
Calc-U-SDK/
  README.md  CHANGELOG.md  LICENSE  NOTICE  CLAUDE.md  AGENTS.md
  install.sh                 fetches and builds the assemblers into toolchain/ (git-ignored)
  machines/
    pc1403/                  SC61860, sc61 syntax
      disasm/                exported from PC-1403-ROM-Dev (byte-identical, MD5 header):
                             the debugger's romSources and its ROM names
      include/PC1403.inc     exported from PC-1403-ROM-Dev (export-inc.py)
      templates/pc1403h-program/   examples/
    pc1500/                  LH5801, sdas syntax: disasm/{a01,a03,a04,ce150,ce158} include/ templates/
    pc1600/                  Z80 (zasm) and LH5803 (sdas): disasm/{new,old,ce1600p} include/ templates/
  vscode/calcu-debug/        the merged extension (debug types c1403 and c1600)
  python/                    the test kit, package calcu-testkit
  tools/                     package_vscode_extension.py, install_vscode_extension.sh, check
  docs/                      getting started, testing guide (moved from Calc-U-1600), includes
```

## State of the work this builds on (2026-12-06)

### Calc-U debug support (on main)

- **`romSources`** (merge `dap-rom-sources`): any `.asm` whose header names `MD5 <hash>` is bound to
  the ROM part the machine runs. Its labels become symbols, and a ROM without a source gets a
  document disassembled on the fly. The debugger therefore needs no symbol files: the SDK's
  `disasm/` is its ROM source and its symbol table.
- **Names in a bank window** come from the bank switched in now. A document made on the fly ends
  after a jump or a return (merge `dap-doc-end-and-bank-names`).
- **Steps go through the PC-1403's bank switching** (merge `dap-step-through`).
  - `DebugTarget::passThrough` marks the far calls, far jumps, entry table 1D36–1FCF, `JP 40jj`
    at FF8C and each bank's vectors and stubs as pass-through code.
  - A step that would end in that code goes on until it has left it.
  - `stepIn` with `verbose` stops in it. The 1403 extension has *Step Into (Verbose)* on the
    toolbar.
  - The ranges are written by hand in `products/calc-u-1403/core/Debug/Sc61860Debugging.cpp:339`.
    The PC-1600 has no pass-through yet.
- **Trace format 4:** PC-1600 traces, profiles, coverage and watch logs name the banks. Page B bank
  3 is split into 3a and 3b.

### ROM-Dev (only partly finished; the open items are in the TODO files)

**PC-1403-ROM-Dev `TODO.md`:** the bank-crossing pass is done. `far ADDR BB PREFIX_` lines name
the stubs, slots and far jumps after their targets, `--report` lints them, and the bank listings
use the internal ROM's names. `disasm/tools/export-inc.py` writes `disasm/rom/pc1403/PC1403.inc`:
669 names, each an internal-ROM address that can be CALLed with any bank selected. A banked routine
is reached through its entry-table slot (`JT_`) or far stub (`FAR_`), and the file's header gives
the far-call contract. Still open:
- **48 banked routines lack an interface block** and are marked `(contract not documented)`: 16 in
  B08, 32 matrix routines in B0B.
- **Whether to publish `PC1403.inc`.** The SDK settles this: it goes to
  `machines/pc1403/include/`.
- **Other banked SC61860 ROMs** (PC-1425, 1360, 1475), and the untraced stubs 4111–413D in bank 08.

**PC-1600-ROM-Dev `TODO-PC-1600.md`:**
- Rename the mechanical trampolines of P0-B0 (NEW 17, OLD 18; their names, such as
  `JPB0_6C0C`, give the wrong target) to `<TARGET>_T`.
- Derive the trampoline labels in `tools/romdis/build.py`, as the `far` lines do on the 1403.
- A lint of cross-bank references.
- **Symbols for PC-1600 programs:** the jump table 0000–0312H as `equ`s, and banked routines as a
  zasm macro (`rst 20H` / `defb bank` / `defw addr`), because a banked routine is a (bank,
  address) pair.

**PC-1600-ROM-Dev `TODO-PC-1500.md`:**
- **Publish:** copy the `.asm` files to PC-1500-ROM with an export script that checks each header's
  MD5 against the dump (like pc1600's `export-asm.py`).
- **Cleanup:** remove `upstream/` and the TASM path; the `.ann` files become the only source.
- No PC-1500 include exporter exists yet.

## Contents of the SDK

### ROM sources

The `export-asm*.py` scripts of the ROM-Dev repos export into the SDK's `machines/*/disasm/`
instead of the ROM repos' `disasm/`. Each export checks the MD5 against the dump, as `romSources`
needs.

### Include files

Each one is generated in its ROM-Dev repo, next to the builders, and exported with the sources. An
include file is never written by hand.

**PC-1403:**
- `PC1403.inc` exists and is exported as it is.
- **To add to `export-inc.py`:** the system RAM and I/O names, which the listings have but the
  include lacks (`BAS_START` FF01, `DISP_BUF`, `GA_BANK` 3C00 …), and the internal RAM 00–5F with
  the processor documentation's names. Each name in its own section.
- The 48 open interface blocks only make the marks disappear. They do not hold up the SDK.

**PC-1600 Z80:**
- As the TODO plans: the jump table as `equ`s, plus a macro per banked routine.
- Needs the trampoline renaming and derivation first, so that the names are right.
- One include per ROM version (new and old), and one with only the names whose addresses are the
  same in both.

**PC-1500 / PC-1600 LH5803:**
- A new exporter in `lh5801.py` / `lh5803.py` writes only kinds entry/sub/vector, named RAM and
  I/O, with no `Lxxxx` locals.
- For A01/A03/A04 it writes a common include with the names that are the same in all three, plus
  one include per version.
- CE-150 and CE-158 each get their own include.

**How projects use them:**
- All three assemblers can include files: sc61 has `INCLUDE` (one level), zasm `#include`, sdas
  `.include`.
- "Create Debug Project…" copies the machine's include into the new project, so the project
  stands alone.
- The templates use the include's names. On the PC-1403H that means `PROMPT_LCD`, not their own
  `SHOWTEXT`.
- An include's extension is `.inc`, so the `romSources` scan, which reads only `.asm` files, never
  takes it for a source.

### Extension (merged): `vscode/calcu-debug`

- **Source:** `products/calc-u-1403/vscode/calcu1403-debug` and
  `products/calc-u-1600/vscode/calcu1600-debug`. With the product names normalised, the two
  `extension.js` files still differ in about 120 lines, mostly the 1600's three assemblers.
- **Kept:**
  - the debug types `c1403` and `c1600`, the ports 32140 and 32168, and the `c1403.*` / `c1600.*`
    settings, so existing launch.json files keep working;
  - all templates and the bundled presets;
  - *Step Into (Verbose)* (`stepIn` with `verbose`), for both debug types. On the 1600 it behaves
    like Step Into until the 1600 has pass-through code.
- **Structure:** one table per machine (assemblers, presets, templates) and one shared code path.
- **New:**
  - The SDK's `machines/*/disasm/` is always added to `romSources`, next to the user's own
    (`withRomListings`). Stepping into the ROM shows the commented source with no setup.
  - Tool paths default to `toolchain/`, before `$CALCU_*` and PATH.
- **Docs:** Calc-U's `docs/DAP.md` stays the binding specification. Its ROM-source and pass-through
  rows name the SDK's `disasm/`.

### Without a Calc-U checkout

The extension already needs only the app, through `DebugAdapterServer(port, '127.0.0.1')`. Its
presets and templates are bundled; `bin`, `listing` and the sources are the user's own files, and
the assembler comes from a setting or PATH. Two gaps remain:

1. **Install:** it needs Calc-U's `tools/install_vscode_extension.sh`, and no `.vsix` is released.
   The SDK release will ship the `.vsix`.
2. **Versions:** the extension and the app can disagree.
   - **Proposed:** after `initialized`, the server sends a hello event
     (`<p>/hello {product, version, presetFormat}`) with the same facts as the harness's `about`
     (below). The extension warns when the app is too old.
   - **Limits that stay:** the app and VS Code run on the same computer, and the Web build has no
     DAP server.

### Python test kit: `python/` (package `calcu-testkit`)

**Today:**
- The generic part is `library/harness/python/` (`Session`, `Calcu` pipe client, `report.py`).
- The PC-1500/1600 part is `products/calc-u-1600/tools/machine/` (`calcu_pytest.py`,
  `machine.py`, `cardimage.py` and 43 tests). Its guide and example project are in
  `products/calc-u-1600/docs/testing/`.
- It runs `calcu --product c1600 --json serve` and needs a built checkout: `find_calcu()` looks in
  `build/*`, `$c1600` is a path in the tree, the report runs `git describe`, and the harness finds
  its ROMs, cards and presets in the source tree.
- It has no `pyproject.toml`.

**In the SDK:**
- `calcu_testkit/` holds the generic part and the pytest plugin. Users write
  `pytest_plugins = ["calcu_testkit"]`, with no `pythonpath`.
- The PC-1500/1600 part goes to `calcu_testkit/pc1600/` and a new 1403 part to
  `calcu_testkit/pc1403/`.
- The guide and the example project go to `docs/testing/`, and the SDK's CI runs them.

**Finding the harness (decided: the app runs it):**
- The released app gets a headless mode, `Calc-U-1600 --serve` / `Calc-U-1403 --serve`. It runs
  the harness's `serve` on the app's bundled resources.
- The kit looks for `$CALCU` first, then the installed app: the macOS
  `/Applications/<App>.app/Contents/MacOS/<App>`, the Windows install folder, an AppImage on PATH.
- `$c1600` / `$c1403` resolve to the app's bundled examples.
- The report's version and ROM MD5s come from a new harness command, `about`: product, version,
  preset format, ROM parts with their MD5s.

**Calc-U changes for this:**
- The harness takes one resource root: the tree for `calcu`, the bundle for the app.
- `qt6` links `harness`; that is allowed by the level order.
- On Windows the app is a GUI-subsystem program. Piping its stdin and stdout from Python still has
  to be checked.

**The 1403 `Machine`, on what the 1403 harness already offers:**
- `product="c1403"` and the path name `$c1403`.
- Models PC-1403H, PC-1403, PC-1401, PC-1402 (and the PC-1421 as harness-only).
- **`setup()`:** writes the model's preset (`printer: CE-126P`, `disk-drive: CE-140F`,
  `host-drive:`). It always ends in the same state: ENTER for MEMORY ALL CLEAR, then BASIC/RUN.
- **Helpers:**
  - `listing()` and `save_basic()`, through `c1403 list-basic` / `save-basic`;
  - `floppy()` / `floppy_y()`;
  - `cassette()` on the CE-126P (`tape`);
  - `power()` (`switch: power`);
  - `load()` (`load-code`);
  - the paper read back.
- **Keys:** the names of `core/Board/Sc61860Keyboard.cpp`.
- **Harness gaps:** small additions where the kit needs them. For example, the 1403 has no `call`
  command, so `load-code … run` or the loader's CALL advice stands in.

**Who else is affected:**
- spellbound: their project's `pythonpath` changes to the package, and their credit
  (`products/calc-u-1600/THIRD-PARTY-NOTICES.md:115`, `report.py`) moves to the SDK's NOTICE.
- `PC-1403-ROM-Dev/dumper/test/test_dumper_calcu.py` imports the package.

### install.sh (macOS and Linux; Windows to be decided)

The script builds pinned versions into `toolchain/bin` and copies each tool's licence to
`toolchain/licenses/`:
- **zasm:** from `github.com/Megatokio/zasm` (BSD-2).
- **sdaslh5801, sdld, makebin:** from `github.com/pchambre/sdcc-pc1500`, only those parts.
- **sc61 Rev 0.04:** by "BLUE"/Ao, from hd61700.yukimizake.net. Today it is built from a zip in the
  private PC-1403-Material (`PC-1403-ROM-Dev/disasm/tools/build-sc61.sh`). Whether it may be
  redistributed is unknown, so the script downloads it from its origin.

### AGENTS.md and skills (the reason the SDK started)

- `AGENTS.md`: take ROM and RAM names from `include/`, never define them locally, and look up
  routines and their contracts in `disasm/`.
- The `sharp` skill (`references/toolchain.md`, `pc1600-disassembly.md`, `pc1403.md`) and the
  family skills point to the SDK.

## Changes in the other repos

**PC-1403-ROM, PC-1500-ROM, PC-1600-ROM:**
- `disasm/` is removed and the README points to Calc-U-SDK, but only once the SDK is public.
- The dumps and dumpers stay.

**ROM-Dev:**
- Retarget the export scripts.
- Write the include exporters.
- Before the PC-1600 include: rename and derive the PC-1600 trampolines.

**Calc-U:**
- **Removed** (moved to the SDK):
  - `products/*/vscode/`
  - `tools/package_vscode_extension.py`, `tools/install_vscode_extension.sh`
  - `library/harness/python/`
  - `products/calc-u-1600/tools/machine/`, `products/calc-u-1600/docs/testing/`
  - the CTest entries `CalcU1600MachineDriver`, `CalcU1600TestingExamples` and
    `calcu_report_python`, and their rows in `docs/test-groups.md`
- **Added:**
  - the app's `--serve`, the harness's `about`, one resource root and the DAP hello, with tests in
    both products;
  - CTests against the sibling `../Calc-U-SDK` (`CALCU_SDK_DIR`, which defaults to that path),
    skipped when it is missing: the preset check of the templates and the bundled presets
    (`products/calc-u-1403/CMakeLists.txt:107-109`, `products/calc-u-1600/CMakeLists.txt:211-215`),
    and the kit's tests (Longer, with `CALCU=$<TARGET_FILE:calcu>`).
- **Updated:**
  - `products/*/tools/dap_scenarios.py`
  - the help chapters `07-debugger.md` and `10-preset-sections.md`
  - `docs/DAP.md`
  - `docs/formats/harness.md` §Python
  - both CHANGELOGs (extension, ROM sources and test kit from Calc-U-SDK; the 1403 gains the test
    kit)
  - `CLAUDE.md` (layout, the 1403 description, the SDK as a sibling)
  - `HANDOVER.md` and memory (external-tester-pytest, driver-brings-nothing: their paths)
- **Later:** the PC-1600's pass-through code (`SharpDebugging`) for the trampolines and `rst 20H`
  far calls, once they are named.
- **Release workflows:** they gain nothing for the extension.

**SDK releases:** their own versions and tags. The asset is a zip without binaries, plus the
`.vsix`.

## Order of work

1. Clone `tinue/Calc-U-SDK` next to Calc-U and lay out the skeleton (README, CLAUDE.md, LICENSE,
   NOTICE).
2. **PC-1403 first, since it is the furthest along:**
   - export `disasm/` and `PC1403.inc` into the SDK;
   - add RAM, I/O and internal RAM to `export-inc.py`;
   - point the template at the include.
3. Move and merge the extension, with the SDK's `disasm/` as its built-in `romSources`.
4. In Calc-U: one resource root, `about`, `--serve`, the hello event. Then move the kit into the
   package and add the 1403 `Machine`, its guide and examples.
5. Write `install.sh`.
6. PC-1500: the publish TODO (an export with an MD5 check) goes to the SDK, then the include
   exporter.
7. PC-1600: rename and derive the trampolines, then export the sources and the include (jump table
   and banked-call macro).
8. Clean up Calc-U: removals, sibling CTests, docs, CHANGELOGs, CLAUDE.md, skills, memory.
9. Add the SDK's release workflow (zip and vsix). The SDK goes public, then `disasm/` comes out of
   the ROM repos.

## Verification

- **ROM-Dev:** `sc61860.py <TARGET> --verify` (IDENTICAL, no `lint:` in `--report`), `export-inc.py
  --check`, and `regenerate-disasm-pc1500.sh` / `regenerate-disasm-pc1600.sh` IDENTICAL.
- **SDK, a `tools/check` script:**
  - reassembles every `disasm/` source against the dumps in the sibling ROM repos;
  - assembles each template with its include, using the toolchain;
  - checks that every name in an include is a label at the same address in each source it claims
    to cover.
- **Calc-U:**
  - With `romSources` set to the SDK, a DAP session reports "ROM source `<file>`" for each ROM part
    of a PC-1403H, PC-1500A and PC-1600.
  - The 1403's step-through tests (`tests/dap/dap_tests.cpp`) still pass against the SDK's sources.
  - The hello event has tests in both `dap_tests.cpp`.
  - Frequent, plus the sibling CTests.
  - `dap_scenarios.py` for 1403 and 1600, with the merged `.vsix` installed.
- **Test kit:**
  - Its tests (the 43 moved ones plus new pc1403 ones) and the examples pass once with `$CALCU`
    and once with only the installed app (`--serve`), with the same replies.
  - spellbound's suite runs with only its setup changed.
- **By hand, on a computer with only the downloaded app and the SDK:**
  - Install the `.vsix`, run "Create Debug Project…" for PC-1403H and PC-1600, and press F5.
  - Stepping into a ROM call shows the commented source.
  - On the PC-1403 a far call is stepped through to its target.

## Open points

- **Licence of the SDK.** Proposed: CC BY-SA 4.0 for the docs and GPLv3 for code and the extension,
  as in the Refs. The disassemblies keep the note they have in the ROM repos.
- **PC-1401/1402:** the disassembly is only in the private ROM-Dev (the dumps are public). Its
  `disasm/` and include follow once it is exported. The MEP module stays private.
- **Windows:** support in `install.sh`, and stdin/stdout of the GUI app under `--serve`.
- **Pass-through ranges:** the PC-1403's are written by hand in Calc-U, although they are ROM facts
  (`far` lines). The DAP could take them from the ROM sources (a marker in the export), so that
  they follow the disassembly. To be decided once the PC-1600 needs the same.
