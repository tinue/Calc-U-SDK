# Getting started

## 1. Install

- A Calc-U app: Calc-U-1403 (PC-1403H, PC-1403, PC-1401, PC-1402) or Calc-U-1600 (PC-1500, PC-1500A, PC-1600), from
  https://calc-u.org. Nothing else of Calc-U is needed.
- VS Code, `python3`, `git`, `curl`, `make` and a C/C++ compiler (macOS: `xcode-select --install`; Debian/Ubuntu:
  `sudo apt install build-essential zlib1g-dev git curl python3`). Windows: use WSL.

```sh
git clone https://github.com/tinue/Calc-U-SDK.git && cd Calc-U-SDK
./install.sh       # the apps found, the assemblers (toolchain/bin), the debugger extension
tools/check        # optional: everything assembles
```

`install.sh` reports the Calc-U apps it finds, but never installs one. It offers to uninstall the older extensions
*Calc-U-1403 Debugger* and *Calc-U-1600 Debugger*, which the new one replaces. VS Code's `code` command must be on the
PATH (macOS: Command Palette ▸ *Shell Command: Install 'code' command in PATH*). A launch configuration made by an older
SDK is offered for deleting when you open its folder; *Create Debug Project…* makes it again.

## 2. Switch on the app's debugger

In the app: Settings ▸ Debugger ▸ on. It listens on 127.0.0.1, port 32140 (Calc-U-1403) or 32168 (Calc-U-1600).

## 3. A first program

In VS Code, open an empty folder and run *Calc-U-1403: Create Debug Project…* (or *Calc-U-1600: …*) from the command
palette. Pick a target and a name. It writes:

| File | What |
|---|---|
| `main.asm` | the program, using the ROM's names |
| `PC1403.inc` (or `PC1500.inc` …) | the include with the ROM's routines, system RAM and I/O |
| `debug.pc1403h` (or `.pc1500a`, `.pc1600`) | the project preset: the machine, and a `debug:` block saying what to load |
| `.gitignore`, `.vscode/launch.json` | the build outputs; the launch configuration |

Press F5: the extension assembles `main.asm`, the app sets up the machine, loads the code and stops at its first
line. Step with F10/F11; a step into a ROM call opens the ROM's commented source. *Build & Load* (`Cmd+Alt+L` /
`Ctrl+Alt+L`) reloads after an edit without ending the session.

## 4. Find ROM routines

Search `machines/<machine>/disasm/` by name or address; each routine's header gives its interface. Use the names of
the include, never your own `EQU` for a ROM address (see [AGENTS.md](../AGENTS.md)).

## 5. Test from Python

`python/` holds `calcu-testkit`, which drives the app from pytest without a window. See [testing/](testing/).
