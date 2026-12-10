# Installation

Install in this order: the emulator, VS Code, then the SDK's extension. The extension talks to the emulator, and
installs into VS Code, so both come first.

| Step | What | Needed for |
|---|---|---|
| [1](#1-the-emulator) | Calc-U-1403 and/or Calc-U-1600 | running and debugging programs |
| [2](#2-vs-code) | VS Code 1.90 or later | writing and debugging programs |
| [3](#3-the-sdk) | the extension, from a release download or a clone of the SDK | everything else |
| [4](#4-the-rom-sources-and-dumps) | nothing, usually: the ROMs and their sources are already there | — |
| [5](#5-check-the-installation) | a quick check | — |

## 1. The emulator

| You write for | Install | At least version |
|---|---|---|
| PC-1403H, PC-1403 | **Calc-U-1403** | 0.2.0 |
| PC-1500, PC-1500A, PC-1600 | **Calc-U-1600** | 1.0.0 |

Download the app from [calc-u.org](https://calc-u.org) (the same files are on the
[Calc-U releases page](https://github.com/tinue/Calc-U/releases)). Take the desktop app: the browser version has no
debug server.

| System | File | How to install |
|---|---|---|
| macOS (Apple silicon) | `Calc-U-1600-mac-aarch64.dmg` | open it and drag the app into **Applications**. It is signed and notarized |
| Windows | `Calc-U-1600-windows-x86_64.exe` (`-arm64.exe` on ARM) | run the installer |
| Linux | `Calc-U-1600-linux-x86_64.AppImage` (`-aarch64` on ARM) | `chmod +x` it and put it in `~/Applications` or a folder on your `PATH` |

(For Calc-U-1403, read `1403` for `1600`.) That is all of Calc-U you need: the app carries the calculators' ROMs.
You never download or choose a ROM file for it.

Take the app and the SDK of the same release: each carries its own copy of the machines' includes (`PC1600.inc`,
…), and a release's two copies are the same.

The Linux locations matter only for the SDK's `install.sh` and the Python test kit, which look for the app there; the
debugger finds the app over the network port, wherever it runs.

## 2. VS Code

Install [Visual Studio Code](https://code.visualstudio.com), version 1.90 or later.

If you will use `install.sh` ([route B](#route-b-clone-the-sdk) below), VS Code's `code` command must be on your
`PATH`:

- **macOS:** in VS Code, `Cmd+Shift+P` ▸ **Shell Command: Install 'code' command in PATH**.
- **Linux:** the VS Code packages put it there.
- **Windows with WSL:** install VS Code on Windows and its **WSL** extension; `code` then works inside WSL.

> **Windows is supported through WSL only.** Open your projects in VS Code from WSL (`code .` in a WSL terminal). A
> project in WSL's own file system is a network path for Windows apps (`\\wsl.localhost\…`), and the emulators
> cannot assemble a source on a network path: to drop an `.asm` on the Windows app, keep the project on a Windows
> drive (`/mnt/c/…` in WSL), or run the Linux app inside WSL.

Check it in a new terminal: `code --version`.

## 3. The SDK

There are two ways. Most people want **route A**: it is a single download and works on every system VS Code runs on.

| | Route A: release download | Route B: clone the SDK |
|---|---|---|
| You get | the extension (with cuasm, the includes, the templates and the ROM sources inside); optionally the SDK's files as a zip | all of route A, plus cuasm on the command line and the SDK's tools |
| Needs | VS Code | `git`, `curl`, `python3`, VS Code's `code` command; macOS or Linux (Windows: WSL) |
| Choose it for | writing and debugging programs | working from a terminal, the Python test kit, following the SDK's development |

### Remove older extensions first

Before Calc-U-SDK, each emulator had its own extension. They clash with the SDK's: uninstall them. In VS Code's
Extensions view (`Cmd+Shift+X` / `Ctrl+Shift+X`), search for **Calc-U** and uninstall **Calc-U-1403 Debugger** and
**Calc-U-1600 Debugger**. Or in a terminal:

```sh
code --uninstall-extension calcu1403.calcu1403-debug
code --uninstall-extension calcu1600.calcu1600-debug
```

The SDK's own extension is **Calc-U Debugger** (`calcu.calcu-debug`). An older version of it needs no uninstalling:
installing a new one replaces it. Your `c1403.*` and `c1600.*` settings stay.

### Route A: download a release

1. Open the latest [Calc-U-SDK release](https://github.com/tinue/Calc-U-SDK/releases/latest).
2. Download **`calcu-debug-<version>.vsix`**: the extension.
3. Optionally download **`Calc-U-SDK-<version>.zip`** and unpack it anywhere, e.g. `~/Calc-U-SDK`. You don't need it
   to debug: the extension carries the ROM sources, includes and templates. It gives you those files to read and
   search, the [test kit](testing/README.md) and its examples, and `install.sh`. It holds no programs: run
   `./install.sh` in it (as in route B, step 3) for cuasm on the command line.
4. Install the `.vsix` in VS Code: Extensions view ▸ the **⋯** menu at its top ▸ **Install from VSIX…** ▸ choose the
   file. Or in a terminal:

   ```sh
   code --install-extension calcu-debug-0.9.0.vsix
   ```

5. Reload VS Code: `Cmd+Shift+P` / `Ctrl+Shift+P` ▸ **Developer: Reload Window**.

**Updating:** download the new `.vsix` and install it the same way; it replaces the old one.

### Route B: clone the SDK

1. Have `git`, `curl` and `python3` (Debian/Ubuntu: `sudo apt install git curl python3`; macOS: they come with the
   Xcode command-line tools, `xcode-select --install`). On Windows, open a WSL terminal.
2. Clone the SDK where you keep your projects:

   ```sh
   git clone https://github.com/tinue/Calc-U-SDK.git
   cd Calc-U-SDK
   ```

3. Run the installer:

   ```sh
   ./install.sh
   ```

   It
   - reports the Calc-U apps it finds and their versions, and warns about one too old for the extension. It never
     installs an app;
   - puts **cuasm** into `toolchain/bin/`: built from source if Rust's `cargo` is installed, otherwise downloaded as
     a release binary (macOS on Apple silicon, Linux x86_64 and aarch64) and checked against its pinned SHA-256;
   - downloads the extension's WebAssembly cuasm into `toolchain/wasm/`, checked the same way;
   - packages the extension and installs it into VS Code with `code --install-extension`.

   Without the `code` command it skips the last step and says how to fix it; run it again afterwards.
4. Reload VS Code: **Developer: Reload Window**.
5. Optionally put cuasm on your `PATH`, e.g. in `~/.zshrc` or `~/.bashrc`:

   ```sh
   export PATH="$HOME/Calc-U-SDK/toolchain/bin:$PATH"
   ```

**Updating:** `git pull`, then `./install.sh` again, then reload VS Code. `./install.sh --force` rebuilds cuasm even
when it is up to date.

Don't copy or link `vscode/calcu-debug` into `~/.vscode/extensions`: current VS Code ignores extensions put there by
hand. Install it with `install.sh` (or `tools/install_vscode_extension.sh`, which only does that step).

## 4. The ROM sources and dumps

There is nothing to set up here unless you want more than the SDK brings:

- **The ROMs the emulator runs** are inside the app. There is no ROM folder to choose.
- **The ROMs' commented sources** are inside the extension. When you step into the ROM, the extension takes the
  source made from the ROM the machine runs (each source names its ROM's MD5, the app reports the MD5 of each ROM it
  runs) and opens it. This covers the PC-1403H, the PC-1500/1500A ROMs A01, A03 and A04, the CE-150 and CE-158, the
  PC-1600's new and old ROM and the CE-1600P.
- **Your own ROM sources**, e.g. of a ROM you are disassembling: add their folders to the setting
  `c1403.romSources` or `c1600.romSources` (VS Code ▸ **Settings**, search for *romSources*):

  ```jsonc
  "c1600.romSources": ["~/my-rom-sources"]
  ```

- **Your own includes** go into the project's folder, beside the source: the SDK's includes are always found, and
  no other folder is searched (the emulators would not find it either).
- **The ROM dumps** (the binary images in [PC-1403-ROM](https://github.com/tinue/PC-1403-ROM),
  [PC-1500-ROM](https://github.com/tinue/PC-1500-ROM) and [PC-1600-ROM](https://github.com/tinue/PC-1600-ROM)) are
  not needed to write or debug programs. Only `tools/check`, which proves that every ROM source reassembles to its
  dump, reads them; see [Reference ▸ Checking the SDK](reference.md#checking-the-sdk) for where to put them.

## 5. Check the installation

1. In VS Code, the Extensions view lists **Calc-U Debugger** as enabled, and not *Calc-U-1403 Debugger* or *Calc-U-1600
   Debugger*.
2. `Cmd+Shift+P` / `Ctrl+Shift+P`, type `Calc-U`: the commands **Calc-U-1403: Create Debug Project…** and
   **Calc-U-1600: Create Debug Project…** are there.
3. Route B: `toolchain/bin/cuasm --version` prints cuasm's version. `tools/check` assembles every ROM source and
   template; it is optional and takes a little while.

Then go on to [Debugging a program](debugging.md), or straight to [Starting a new project](new-project.md).

## Troubleshooting

| Problem | What to do |
|---|---|
| `install.sh: code is needed` / *the code command is not on the PATH* | see [VS Code](#2-vs-code); open a new terminal afterwards |
| `cuasm: no release binary for …` | your system has no cuasm release binary (e.g. an Intel Mac): install Rust from [rustup.rs](https://rustup.rs) and run `./install.sh` again |
| `… the download's SHA-256 is …, expected …: not installed` | the download was damaged or changed: run `./install.sh` again; if it repeats, report it |
| The commands don't show up after installing | reload the window (**Developer: Reload Window**); check that the extension is enabled |
| Two *Create Debug Project…* commands per product, or odd errors | an old *Calc-U-1403 Debugger* or *Calc-U-1600 Debugger* is still installed: uninstall it, reload |
| `install.sh` says the app is *older than* the version the extension needs | download the current app. If you debug with a newer build started from elsewhere, ignore the warning: the extension checks the running app at each session |
| `install.sh` says an app is *not found* | fine if you don't need it, or if it lives elsewhere (the debugger doesn't search for it). For the test kit, set `CALCU_APP_1403` / `CALCU_APP_1600` to its path |
