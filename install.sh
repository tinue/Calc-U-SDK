#!/bin/sh
# Sets up Calc-U-SDK on this computer. Re-run after pulling the SDK.
#
# 1. Reports the Calc-U apps (Calc-U-1403, Calc-U-1600) it finds, with their
#    versions; it never downloads or installs one (https://calc-u.org). They
#    are needed to debug, not to assemble. An installed app older than the
#    extension's minVersion (extension.js) gets a warning, never more: the app
#    debugged with may be a newer build started from elsewhere.
# 2. Builds the assemblers into toolchain/bin (git-ignored), from pinned
#    upstream versions, and copies each tool's licence to toolchain/licenses/:
#
#    cuasm       Calc-U-Asm, the SDK's assembler (SC61860, LH5801/LH5803 and
#                Z80), github.com/tinue/Calc-U-Asm (GPL-3.0): built
#                with cargo from the pinned commit; without cargo, that
#                commit's release binary, checked against its pinned SHA-256
#    cuasm-wasm  the same cuasm in WebAssembly, which the VS Code extension
#                assembles with (toolchain/wasm, packed into the .vsix):
#                always the pinned release's cuasm-wasm.tar.gz, checked
#                against its pinned SHA-256, never built here. For work on
#                cuasm and the extension together, CUASM_WASM_DIR names a
#                local build instead (Calc-U-Asm's tools/build-wasm.sh:
#                target/cuasm-wasm); never for a release
#    zasm        Z80 (PC-1600) projects made before cuasm,
#                github.com/Megatokio/zasm (BSD-2-Clause)
#    sdaslh5801, sdld, makebin
#                LH5801/LH5803 (PC-1500, PC-1600's LH5803) projects made
#                before cuasm, from
#                github.com/pchambre/sdcc-pc1500, only those parts (sdas and
#                sdld GPL-3.0, makebin zlib)
#
#    zasm and the sdcc tools only build projects made before cuasm took the
#    Z80 and the LH5801 over; a later release drops both. An sc61 an earlier
#    install.sh built is removed.
# 3. VS Code: offers to uninstall the extensions the SDK's replaced
#    (Calc-U-1403 Debugger, Calc-U-1600 Debugger: the same debug types), then
#    installs the SDK's (tools/install_vscode_extension.sh). Needs the `code`
#    command; without it this step is skipped with a hint.
#
# Usage: ./install.sh [--force] [--tools-only] [--yes]
#   --force       rebuild the tools that are already built
#   --tools-only  only step 2 (release.yaml's checks use it)
#   --yes         answer yes to every question
# Needs: sh, curl, git, python3, a C and a C++ compiler (cc, c++), make, zlib
# (for zasm); cargo (Rust) for cuasm, or else macOS arm64 or Linux
# x86_64/aarch64. macOS and Linux. On Windows use WSL.
set -eu

CUASM_REPO=https://github.com/tinue/Calc-U-Asm
CUASM_COMMIT=0fc719361545d9fe98d010c0a9c05c41258ac8acb9ad830be756645fd9f882eb
CUASM_RELEASE=v0.4.0-pre                                          # its binaries, built from CUASM_COMMIT
CUASM_SHA256_macos_arm64=bf04478a7e05540277617ed73c004c5aa64d0082bbc7db372ec2fbd721436780
CUASM_SHA256_linux_x86_64=2ba88ab06ade6dd3d967c4ec2252fccbb1f043c65b9a84d31b5da362e67e936d
CUASM_SHA256_linux_aarch64=bbdaec9933d5c5828b11cf12b7d3046a54b0b7c13823878338c0b666627435d7
CUASM_WASM_SHA256=15e1fc6f8e94441a703ec22144e756d7d851364d04da71032e2c7b0da3f23184   # cuasm-wasm.tar.gz of CUASM_RELEASE
ZASM_REPO=https://github.com/Megatokio/zasm
ZASM_COMMIT=3580ebbc67f6da0c6cb60b2dde6c4f452c28ca7e         # 4.5.0-3
SDCC_REPO=https://github.com/pchambre/sdcc-pc1500
SDCC_COMMIT=97e04bc28789fe46409c344fd02554de9c259b16         # lh5801-pc1500, 2026-11-20

here=$(cd "$(dirname "$0")" && pwd)
tc="$here/toolchain"
force=no tools_only=no yes=no
for arg in "$@"; do
    case "$arg" in
        --force) force=yes ;;
        --tools-only) tools_only=yes ;;
        --yes) yes=yes ;;
        *) echo "install.sh: unknown option $arg (--force, --tools-only, --yes)" >&2; exit 1 ;;
    esac
done
mkdir -p "$tc/bin" "$tc/licenses"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

need() { command -v "$1" >/dev/null 2>&1 || { echo "install.sh: $1 is needed" >&2; exit 1; }; }
need curl; need git; need python3; need cc; need c++; need make

# ask <question>: yes with --yes; else the answer on the terminal (default no).
ask() {
    [ "$yes" = yes ] && return 0
    [ -t 0 ] || return 1
    printf '%s [y/N] ' "$1"
    read -r answer || return 1
    case "$answer" in y | Y | yes | Yes) return 0 ;; *) return 1 ;; esac
}

# ── The Calc-U apps (reported, never installed) ───────────────────────────
# Where calcu_testkit's harness.py looks: $CALCU_APP_<n>, then the installed app.
app_report() {
    app=$1 var=$2
    eval "given=\${$var:-}"
    found=""
    if [ -n "$given" ]; then
        [ -e "$given" ] && found=$given
    elif [ "$(uname -s)" = Darwin ]; then
        for d in /Applications "$HOME/Applications"; do
            [ -d "$d/$app.app" ] && { found="$d/$app.app"; break; }
        done
    else
        found=$(command -v "$app" 2>/dev/null || true)
        if [ -z "$found" ]; then
            for f in $(echo "$PATH" | tr ':' ' ') "$HOME/Applications"; do
                for g in "$f/$app"*.AppImage "$f/$app"*.appimage; do
                    [ -f "$g" ] && { found=$g; break 2; }
                done
            done
        fi
    fi
    if [ -z "$found" ]; then
        echo "$app: not found; get it from https://calc-u.org (needed to debug, not to assemble)"
    elif [ -f "$found/Contents/Info.plist" ]; then
        version=$(defaults read "$found/Contents/Info" CFBundleShortVersionString 2>/dev/null || echo '?')
        echo "$app: $version, $found"
        # The oldest app the extension works with: its minVersion (extension.js).
        min=$(awk -v t="title: '$app'" 'index($0, t) { on = 1 } on && /minVersion:/ { gsub(/[^0-9.]/, ""); print; exit }' \
            "$here/vscode/calcu-debug/extension.js")
        if [ -n "$min" ] && [ "$version" != '?' ] && [ "$version" != "$min" ] &&
            [ "$(printf '%s\n%s\n' "$version" "$min" | sort -V | head -1)" = "$version" ]; then
            echo "  Warning: this installed copy is older than $min, the oldest the debugger extension works with."
            echo "  Only a warning: what counts is the app you debug with. A newer build you start yourself is fine;"
            echo "  the extension checks the running app's version at each debug session."
        fi
    else
        echo "$app: $found"
    fi
}
if [ "$tools_only" = no ]; then
    app_report Calc-U-1403 CALCU_APP_1403
    app_report Calc-U-1600 CALCU_APP_1600
fi

sha256() {
    if command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | cut -d' ' -f1; else sha256sum "$1" | cut -d' ' -f1; fi
}

# done_already <stamp> <pin>: the tool was built from this pin before.
done_already() {
    [ "$force" = no ] && [ -f "$tc/$1.pin" ] && [ "$(cat "$tc/$1.pin")" = "$2" ]
}

# A sparse clone of <repo> at <commit> with only <paths>, in $work/<dir>.
fetch() {
    dir=$1 repo=$2 commit=$3; shift 3
    git clone -q --filter=blob:none --no-checkout "$repo" "$work/$dir"
    if [ $# -gt 0 ]; then
        git -C "$work/$dir" sparse-checkout set --no-cone "$@"
    fi
    git -C "$work/$dir" checkout -q "$commit"
}

# A commit's short form.
short() { printf '%.7s' "$1"; }

# Downloads the cuasm release's asset into $work/<name>/ and unpacks it there; exits when its SHA-256 is
# not the pinned one.
download() {
    name=$1 asset=$2 want=$3
    mkdir -p "$work/$name"
    curl -fsSL -o "$work/$name/$asset" "$CUASM_REPO/releases/download/$CUASM_RELEASE/$asset"
    got=$(sha256 "$work/$name/$asset")
    if [ "$got" != "$want" ]; then
        echo "$name: the download's SHA-256 is $got, expected $want: not installed" >&2
        exit 1
    fi
    (cd "$work/$name" && tar xzf "$asset")
}

# ── cuasm ─────────────────────────────────────────────────────────────────
if done_already cuasm "$CUASM_COMMIT"; then
    echo "cuasm: built ($(short "$CUASM_COMMIT"))"
elif command -v cargo >/dev/null 2>&1; then
    echo "cuasm: building from $CUASM_REPO with cargo"
    fetch cuasm "$CUASM_REPO" "$CUASM_COMMIT"
    (cd "$work/cuasm" && cargo build -q --release --locked --bin cuasm) || exit 1
    cp "$work/cuasm/target/release/cuasm" "$tc/bin/cuasm"
    cp "$work/cuasm/LICENSE" "$tc/licenses/cuasm.txt"
    echo "$CUASM_COMMIT" > "$tc/cuasm.pin"
    echo "cuasm: built"
else
    case "$(uname -s)-$(uname -m)" in
        Darwin-arm64) plat=macos-arm64 want=$CUASM_SHA256_macos_arm64 ;;
        Linux-x86_64) plat=linux-x86_64 want=$CUASM_SHA256_linux_x86_64 ;;
        Linux-aarch64 | Linux-arm64) plat=linux-aarch64 want=$CUASM_SHA256_linux_aarch64 ;;
        *) echo "cuasm: no release binary for $(uname -s) $(uname -m): install Rust (cargo) and run again" >&2; exit 1 ;;
    esac
    echo "cuasm: downloading the $CUASM_RELEASE binary for $plat (no cargo found)"
    download cuasm "cuasm-$plat.tar.gz" "$want"
    cp "$work/cuasm/cuasm-$plat/cuasm" "$tc/bin/cuasm"
    cp "$work/cuasm/cuasm-$plat/LICENSE" "$tc/licenses/cuasm.txt"
    echo "$CUASM_COMMIT" > "$tc/cuasm.pin"
    echo "cuasm: installed"
fi

# ── cuasm-wasm (the extension's assembler) ────────────────────────────────
# toolchain/wasm holds cuasm_wasm.js, cuasm_wasm_bg.wasm, LICENSE and version.json.
wasm_install() {
    rm -rf "$tc/wasm" && mkdir -p "$tc/wasm"
    for f in cuasm_wasm.js cuasm_wasm_bg.wasm LICENSE version.json; do
        cp "$1/$f" "$tc/wasm/$f" || { echo "cuasm-wasm: $1 has no $f" >&2; rm -rf "$tc/wasm"; exit 1; }
    done
}
if [ -n "${CUASM_WASM_DIR:-}" ]; then
    wasm_install "$CUASM_WASM_DIR"
    echo "local:$CUASM_WASM_DIR" > "$tc/cuasm-wasm.pin"
    echo "cuasm-wasm: copied from $CUASM_WASM_DIR (CUASM_WASM_DIR: a local build, not for a release)"
elif [ -z "$CUASM_WASM_SHA256" ]; then
    echo "cuasm-wasm: no cuasm release has it yet; the extension cannot be packaged without it. Build it in" >&2
    echo "  Calc-U-Asm (tools/build-wasm.sh) and run: CUASM_WASM_DIR=<Calc-U-Asm>/target/cuasm-wasm ./install.sh" >&2
    [ -d "$tc/wasm" ] || exit 1
    echo "  Kept the one in toolchain/wasm ($(cat "$tc/cuasm-wasm.pin" 2>/dev/null))." >&2
elif done_already cuasm-wasm "$CUASM_RELEASE $CUASM_WASM_SHA256" && [ -f "$tc/wasm/cuasm_wasm_bg.wasm" ]; then
    echo "cuasm-wasm: installed ($CUASM_RELEASE)"
else
    echo "cuasm-wasm: downloading the $CUASM_RELEASE build"
    download cuasm-wasm cuasm-wasm.tar.gz "$CUASM_WASM_SHA256"
    wasm_install "$work/cuasm-wasm/cuasm-wasm"
    echo "$CUASM_RELEASE $CUASM_WASM_SHA256" > "$tc/cuasm-wasm.pin"
    echo "cuasm-wasm: installed"
fi

# ── sc61, no longer part of the SDK ───────────────────────────────────────
if [ -e "$tc/bin/sc61" ] || [ -e "$tc/sc61.pin" ]; then
    rm -f "$tc/bin/sc61" "$tc/sc61.pin" "$tc/licenses/sc61.txt"
    echo "sc61: removed (cuasm replaces it)"
fi

# ── zasm ──────────────────────────────────────────────────────────────────
if done_already zasm "$ZASM_COMMIT"; then
    echo "zasm: built ($(short "$ZASM_COMMIT"))"
else
    echo "zasm: building from $ZASM_REPO"
    fetch zasm "$ZASM_REPO" "$ZASM_COMMIT"
    git -C "$work/zasm" submodule -q update --init --depth 1 Libraries 2>/dev/null ||
        git -C "$work/zasm" submodule -q update --init Libraries
    make -C "$work/zasm" -s CC=cc CXX=c++ LINK=c++ zasm >"$work/zasm.log" 2>&1 || { cat "$work/zasm.log" >&2; exit 1; }
    cp "$work/zasm/zasm" "$tc/bin/zasm"
    cp "$work/zasm/LICENSE" "$tc/licenses/zasm.txt"
    echo "$ZASM_COMMIT" > "$tc/zasm.pin"
    echo "zasm: built"
fi

# ── sdaslh5801, sdld, makebin ─────────────────────────────────────────────
if done_already sdcc "$SDCC_COMMIT"; then
    echo "sdaslh5801, sdld, makebin: built ($(short "$SDCC_COMMIT"))"
else
    echo "sdaslh5801, sdld, makebin: building from $SDCC_REPO"
    fetch sdcc "$SDCC_REPO" "$SDCC_COMMIT" /sdcc/sdas/asxxsrc/ /sdcc/sdas/aslh5801/ /sdcc/sdas/linksrc/ \
        /sdcc/sdas/gpl3.txt /sdcc/support/makebin/ /sdcc/support/util/
    s="$work/sdcc/sdcc"
    # SDCC's configure writes sdccconf.h; the assembler and linker need only this of it.
    printf '#define DIR_SEPARATOR_CHAR %s\n#define DIR_SEPARATOR_STRING "/"\n' "'/'" > "$s/sdccconf.h"
    as=""
    for f in asdbg asdata asexpr aslex aslist asmain asout assubr assym asmcro sdas strcmpi; do as="$as $s/sdas/asxxsrc/$f.c"; done
    # shellcheck disable=SC2086
    cc -O2 -w -DSDCDB -DNOICE -DINDEXLIB -I"$s/sdas/asxxsrc" -I"$s/support/util" -I"$s/sdas/aslh5801" \
        -o "$tc/bin/sdaslh5801" "$s"/sdas/aslh5801/m5801*.c $as "$s/support/util/dbuf.c" "$s/support/util/dbuf_string.c" -lm
    lk=""
    for f in lk_readnl lkaomf51 lkar lkarea lkdata lkelf lkeval lkhead lklex lklib lklibr lklist lkmain lkmem \
             lknoice lkout lkrel lkrloc lkrloc3 lkrloc4 lksdcclib lksym sdld lksdcdb lkbank; do
        lk="$lk $s/sdas/linksrc/$f.c"
    done
    # shellcheck disable=SC2086
    cc -O2 -w -DINDEXLIB -DUNIX -I"$s/sdas/linksrc" -I"$s/sdas/asxxsrc" -I"$s/support/util" \
        -o "$tc/bin/sdld" $lk "$s/sdas/asxxsrc/strcmpi.c" "$s/support/util/dbuf.c" "$s/support/util/dbuf_string.c" -lm
    cc -O2 -w -o "$tc/bin/makebin" "$s/support/makebin/makebin.c"
    cp "$s/sdas/gpl3.txt" "$tc/licenses/sdaslh5801-sdld.txt"
    sed -n '/^\/\*/,/\*\//p' "$s/support/makebin/makebin.c" | head -40 > "$tc/licenses/makebin.txt"
    echo "$SDCC_COMMIT" > "$tc/sdcc.pin"
    echo "sdaslh5801, sdld, makebin: built"
fi

echo "Tools: $tc/bin, $tc/wasm"
ls "$tc/bin"
[ "$tools_only" = yes ] && exit 0

# ── VS Code ───────────────────────────────────────────────────────────────
if ! command -v code >/dev/null 2>&1; then
    echo "VS Code: the code command is not on the PATH, so the extension is not installed."
    if [ "$(uname -s)" = Darwin ]; then
        echo "  In VS Code: Command Palette ▸ Shell Command: Install 'code' command in PATH; then run ./install.sh again."
    else
        echo "  Install VS Code (it brings the code command), then run ./install.sh again."
    fi
    exit 0
fi
installed=$(code --list-extensions 2>/dev/null || true)
for old in calcu1403.calcu1403-debug calcu1600.calcu1600-debug; do
    if echo "$installed" | grep -qix "$old"; then
        echo "VS Code: $old is an extension the SDK's replaces, and it is in its way (the same debug types)."
        if ask "  Uninstall $old?"; then
            code --uninstall-extension "$old"
        else
            echo "  Kept: uninstall it before debugging (Extensions ▸ $old ▸ Uninstall)."
        fi
    fi
done
"$here/tools/install_vscode_extension.sh"
echo "VS Code: done; reload any open VS Code window (Developer: Reload Window)."
