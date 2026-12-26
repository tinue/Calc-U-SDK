# Calc-U Agent Instructions Manual

<!-- version -->

Calc-U Agent Instructions are a file of rules, `AGENTS.md`, for AI coding agents that write machine code for the
Sharp PC-1403, PC-1500 and PC-1600 with Calc-U-SDK. With them, an agent takes every ROM routine and RAM address from
the SDK's include files instead of from memory, looks routines up in the commented ROM sources, and builds, runs and
tests with the SDK's tools.

`AGENTS.md` is in the top folder of [Calc-U-SDK](https://github.com/tinue/Calc-U-SDK). The rules point to the other
parts of the SDK, which have their own manuals:

- [Calc-U Debugger](https://github.com/tinue/Calc-U-SDK/blob/main/docs/debugger/manual.md): the include files, the
  ROM sources and debugging in VS Code.
- [Calc-U Testkit](https://github.com/tinue/Calc-U-SDK/blob/main/docs/testkit/manual.md): tests from pytest.

## Contents

- Part I: Getting started.
  [1 Install](#1-install) ·
  [2 Quick start](#2-quick-start) ·
  [3 Tutorial: check that the agent follows the rules](#3-tutorial-check-that-the-agent-follows-the-rules)
- Part II: How-to guides.
  [4 Give the rules to Claude Code](#4-give-the-rules-to-claude-code) ·
  [5 Give the rules to an agent that reads AGENTS.md](#5-give-the-rules-to-an-agent-that-reads-agentsmd) ·
  [6 Let the agent build and test](#6-let-the-agent-build-and-test) ·
  [7 Handle a name the include lacks](#7-handle-a-name-the-include-lacks)
- Part III: Reference.
  [8 The rules](#8-the-rules) ·
  [9 What the agent needs on disk](#9-what-the-agent-needs-on-disk)
- Part IV: Explanation.
  [10 Why an agent needs these rules](#10-why-an-agent-needs-these-rules)
- Appendices.
  [A Troubleshooting](#a-troubleshooting) ·
  [B Words used in this manual](#b-words-used-in-this-manual)

---

## Part I: Getting started

### 1 Install

The rules refer to the SDK's folders (`machines/<machine>/include/`, `machines/<machine>/disasm/`), so the agent
needs the SDK's files on disk. Get them one of two ways:

- **Clone the SDK:** `git clone https://github.com/tinue/Calc-U-SDK.git ~/Calc-U-SDK`, then run `./install.sh` in
  it. This also gives the agent `cuasm` in `toolchain/bin/`.
- **Download the release's zip:** `Calc-U-SDK-<version>.zip` from the latest
  [release](https://github.com/tinue/Calc-U-SDK/releases/latest), unpacked to `~/Calc-U-SDK`.

Then point your agent at `~/Calc-U-SDK/AGENTS.md`: [Give the rules to Claude
Code](#4-give-the-rules-to-claude-code), or [to an agent that reads
AGENTS.md](#5-give-the-rules-to-an-agent-that-reads-agentsmd).

Check that the file is in place:

```sh
head -4 ~/Calc-U-SDK/AGENTS.md
```

```text
# Writing machine code with Calc-U-SDK

For agents (and people) who write programs for the PC-1403/1401/1421/1460/1475/1350/1360/1261,
PC-1500/1500A or PC-1600.
```

### 2 Quick start

1. **Get the SDK:** `git clone https://github.com/tinue/Calc-U-SDK.git ~/Calc-U-SDK`.
2. **Make a project folder** and open it in your agent.
3. **Point the agent at the rules.** For Claude Code, write a `CLAUDE.md` in the project folder:

   ```markdown
   Calc-U-SDK is in ~/Calc-U-SDK.
   @~/Calc-U-SDK/AGENTS.md
   ```

4. **Ask for a program**, for example: *Write a PC-1403H program at &8030 that shows HELLO on the display.*
5. **Look at the source.** It starts with `.cpu sc61860`, `.machine pc1403h` and `.include "PC1403.inc"` or
   `.include "SC61860.inc"`, and calls the ROM by names such as `PROMPT_LCD` or through the macros of `SC61860.inc`,
   with no ROM address as a number.

### 3 Tutorial: check that the agent follows the rules

In this tutorial you have an agent write a small program, and you check it against the rules: the header lines, the
names from the include, a routine's documented interface. You need the SDK cloned to `~/Calc-U-SDK` with
`./install.sh` run, Claude Code (or another agent, see [5](#5-give-the-rules-to-an-agent-that-reads-agentsmd)), and
the project folder of the [Quick start](#2-quick-start).

#### Step 1: Ask for a program

Ask the agent: *Write `hello.asm`, a PC-1403H program at &8030 that shows HELLO and waits for a key. Use `PC1403.inc`.*

The agent writes `hello.asm` in the project folder.

#### Step 2: Check the header

Open `hello.asm`. Its first lines name the CPU, the machine and the include:

```asm
          .cpu     sc61860
          .machine pc1403h
          .include "PC1403.inc"
```

If they are missing, the agent hasn't read the rules: see [Troubleshooting](#a-troubleshooting).

#### Step 3: Check the names

Search the file for `0x1` and `= 0x`. A routine's address, such as `0x1D58`, must not appear; the program calls
`PROMPT_LCD` and `WAIT_KEY_DISP` by name. Confirm that each name exists in the include:

```sh
grep -E "^(PROMPT_LCD|WAIT_KEY_DISP) " ~/Calc-U-SDK/machines/pc1403/include/PC1403.inc
```

```text
PROMPT_LCD       = 0x1D58   ; FAR_PROMPT_LCD -> B09:457A (V09_02)
WAIT_KEY_DISP    = 0x1494   ; Waits for a key with the display on
```

#### Step 4: Assemble it

```sh
~/Calc-U-SDK/toolchain/bin/cuasm hello.asm
```

Calc-U-Asm writes `hello.bin` and prints nothing. An error names the line and the cause. This one is a name the
agent made up:

```text
hello.asm:40:16: error: undefined symbol `PROMPT_LDC`
```

Tell the agent the error. The rules tell it to look the name up instead of guessing.

#### Step 5: Run it

Open the folder in VS Code with the Calc-U Debugger, and press **F5** on `hello.asm`. The calculator shows HELLO.
The [Calc-U Debugger Manual](https://github.com/tinue/Calc-U-SDK/blob/main/docs/debugger/manual.md#2-quick-start)
explains the setup.

#### Next steps

- To have the agent assemble and test by itself, see [Let the agent build and test](#6-let-the-agent-build-and-test).
- To see every rule, see [The rules](#8-the-rules).

## Part II: How-to guides

### 4 Give the rules to Claude Code

Claude Code reads `CLAUDE.md` in the project folder, and a line `@<path>` in it imports another file.

1. In your project folder, write `CLAUDE.md`, or add to the one you have:

   ```markdown
   Calc-U-SDK is in ~/Calc-U-SDK.
   @~/Calc-U-SDK/AGENTS.md
   ```

2. Start a new Claude Code session in the folder. `/memory` lists the files it has loaded, `AGENTS.md` among them.

The first line tells the agent where the SDK is, because the rules name its folders relative to the SDK.

Don't run your own work inside the SDK's folder: its `CLAUDE.md` holds the rules for working on the SDK itself, not
for writing programs with it.

### 5 Give the rules to an agent that reads AGENTS.md

Codex, Cursor, GitHub Copilot and other agents read `AGENTS.md` from the project folder. They don't follow imports.

1. Copy the rules into your project folder:

   ```sh
   cp ~/Calc-U-SDK/AGENTS.md .
   ```

2. Add a line at the top of the copy that says where the SDK is: `Calc-U-SDK is in ~/Calc-U-SDK.`
3. Start a new session of the agent in the folder.

After you update the SDK, copy the file again. If your project has an `AGENTS.md` of its own, put the SDK's rules
into it under a heading of their own.

### 6 Let the agent build and test

The rules tell the agent which tools to use. To let it run them, put them where it finds them:

- **Assembler:** add `~/Calc-U-SDK/toolchain/bin` to the `PATH`, or tell the agent the full path of `cuasm`.
- **Loadable files:** install [Sharp-Data-Exchange](https://github.com/tinue/Sharp-Data-Exchange) for `sde`, which
  makes the file a calculator loads.
- **Tests:** install the emulator and uv, and set up a test project as in the
  [Calc-U Testkit Manual](https://github.com/tinue/Calc-U-SDK/blob/main/docs/testkit/manual.md#2-quick-start). The
  agent can then write tests and run `uv run pytest`.

Then ask for the build and the test in the same request: *Assemble it, and write a test that checks the display.*

### 7 Handle a name the include lacks

When a program needs a ROM routine that the include doesn't name, the rules tell the agent to look it up in the ROM
source and to say that the include lacks it, not to invent a name or an address.

1. Ask the agent which routine it needs and where it found it in `machines/<machine>/disasm/`.
2. Check the routine's header in the ROM source: *Entry parameters*, *Modified registers*.
3. [Report the missing name](https://github.com/tinue/Calc-U-SDK/issues), so the include gets it under the ROM
   source's name.

## Part III: Reference

### 8 The rules

`AGENTS.md` has three sections. Each rule below is in the file in the same order.

**ROM and RAM names come from the include, never from your program**

| Rule | Detail |
|---|---|
| Names from the include | every ROM routine, system RAM address and I/O port comes from `machines/<machine>/include/` |
| PC-1403H, PC-1403 | `.include "PC1403.inc"`; it also names the CPU's internal RAM: `lp XREG`, not `lp 0x10` |
| PC-1401/1402, PC-1421, PC-1460, PC-1475 | `PC1401.inc`, `PC1421.inc`, `PC1460.inc`, `PC1475.inc` |
| Several SC61860 models, or a RAM card | `SC61860.inc`: it includes the model's own file and adds `PROG_START`, `TEXT_COLS` and the macros `clear_screen`, `show_text` and `wait_key`; one model per assembly |
| PC-1350, PC-1360, PC-1261/1260/1262 | `PC1350.inc` (ROM version 1) or `PC1350-V0.inc` (version 0), never both; `PC1360.inc` (both ROM versions), `PC1261.inc` |
| PC-1500, PC-1500A | `.cpu lh5801`; `PC1500.inc` (names shared by the ROMs A01, A03, A04) or one revision's file, never both; `CE150.inc`, `CE158.inc` |
| PC-1600 | `PC1600.inc` (shared by the NEW and OLD ROM) or `PC1600-NEW.inc` / `-OLD.inc` for the Z80; `PC1600-LH5803*.inc` for the LH5803 |
| Other assemblers | a source of another assembler is converted first: `cuasm convert --from sc61\|sdas\|tasm\|zasm X.asm -o Y.asm` |
| No addresses of your own | no `SHOWTEXT = 0x1D58`; a missing name is looked up and reported, not invented |
| No copy of the include | Calc-U-Asm has the includes built in; a copy beside the source wins |
| One folder | a project keeps all its files in one folder |

**Look routines up in the disassembly**

| Rule | Detail |
|---|---|
| Where | `machines/<machine>/disasm/` holds the commented ROMs; search by name or address |
| Interface | a routine's header gives *Entry parameters*, *Modified registers*, *Error conditions*; the program keeps to it |
| Quirks | lines marked `***` are known ROM bugs and quirks |
| PC-1403 banks | banks 08 to 0B at 4000-7FFF; a banked routine is called only through its name in `PC1403.inc` |
| PC-1360, PC-1475 banks | banks 0 to 7 at 4000-7FFF, the same way through `PC1360.inc` or `PC1475.inc` |
| PC-1600 banks | a routine in another bank is called with `farcall NAME`, never `call` |
| Addresses | taken from the disassembly, which reassembles byte for byte to the dumps |

**Build, run and test**

| Rule | Detail |
|---|---|
| `.machine` | names each model the program runs on; the emulators refuse it on any other |
| `.mem`, `.mem1`, `.mem2` | the memory module a slot needs |
| Assembler | `cuasm --debug X.asm` writes `X.bin` and `X.dbg.json`; `sde convert` or `sde put` makes the loadable file |
| `.entry`, `.usage`, `.breakpoint` | the run address; how BASIC starts a program called with arguments; where the debugger stops once |
| Run and test | the VS Code extension debugs; `calcu-testkit` tests from pytest |
| Machine facts | from the hardware references PC-1403-Ref and PC-1600-Ref, never invented |

### 9 What the agent needs on disk

| What | Where | For |
|---|---|---|
| `AGENTS.md` | the SDK's top folder | the rules |
| Include files | `machines/<machine>/include/` | the names |
| ROM sources | `machines/<machine>/disasm/` | looking routines up |
| `cuasm` | `toolchain/bin/` after `./install.sh`, or on the `PATH` | assembling |
| `sde` | on the `PATH` | loadable files, real calculators |
| The Testkit | `python/` | tests |

## Part IV: Explanation

### 10 Why an agent needs these rules

An agent has read about these machines, and it writes `call 0x1D58` with confidence. The number may be right for
one ROM revision, wrong for another, or wrong everywhere. Nothing in the source shows which, and the program fails on
the calculator, not in the editor.

The SDK has a better source than memory. Its ROM sources reassemble byte for byte to the ROM dumps, and the include
files are checked against them. A name from the include is right by construction, and Calc-U-Asm stops at a name
that doesn't exist. So the rules turn the agent's guess into a lookup: if the name is in the include, use it; if it
isn't, read the ROM source and say so.

The same reasoning covers the rest. The routine headers say which registers a call destroys, which an agent can't
know from a name. The bank rules prevent a plain `call` into a bank that isn't switched in, a bug that only shows
when the program runs. And `.machine` makes the emulators refuse a program on the wrong model, instead of letting it
crash there.

## Appendices

### A Troubleshooting

| Problem | What to do |
|---|---|
| The source has addresses such as `call 0x1D58` or `SHOWTEXT = 0x1D58` | The agent doesn't have the rules: check that it loaded `AGENTS.md` (`/memory` in Claude Code) |
| `error: undefined symbol` and a name | A made-up name: ask the agent to look it up in `machines/<machine>/disasm/` |
| The agent can't find `PC1403.inc` or the `disasm/` folder | It doesn't know where the SDK is: add the line `Calc-U-SDK is in ~/Calc-U-SDK.` |
| The agent calls a banked PC-1600 routine with `call` | Use `farcall NAME`: point the agent at the PC-1600 rule in [The rules](#8-the-rules) |
| The agent copies `PC1403.inc` into the project | Not needed: Calc-U-Asm has the includes built in; delete the copy |
| The agent's `cuasm` command isn't found | Put `~/Calc-U-SDK/toolchain/bin` on the `PATH` ([Let the agent build and test](#6-let-the-agent-build-and-test)) |

### B Words used in this manual

| Word | Meaning |
|---|---|
| agent | an AI coding assistant that reads and writes files in your project, such as Claude Code or Codex |
| include | a file such as `PC1403.inc` that a program reads with `.include`: the ROM's routines and RAM by name |
| ROM source | the commented disassembly of a ROM, in `machines/<machine>/disasm/` |
