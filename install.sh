#!/bin/sh
# Sets up Calc-U-SDK on this computer. Re-run after pulling the SDK.
#
# 1. Reports the Calc-U apps (Calc-U-1403, Calc-U-1600) it finds, with their
#    versions; it never downloads or installs one (https://calc-u.org). They
#    are needed to debug, not to assemble. An installed app older than the
#    extension's minVersion (extension.js) gets a warning, never more: the app
#    debugged with may be a newer build started from elsewhere.
# 2. Builds the assembler into toolchain/bin (git-ignored), from its pinned
#    upstream version, and copies its licence to toolchain/licenses/:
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
#
#    For work on cuasm and the SDK together, CUASM_DIR names a Calc-U-Asm
#    checkout whose target/release/cuasm is copied instead of the pinned
#    build (ReleaseIt's `release train --local` sets both). Its
#    pin file says `local:`, so the next run without it builds the pinned
#    commit again.
#
# 3. VS Code: installs the SDK's extension into VS Code or VSCodium
#    (tools/install_vscode_extension.sh): through the code or codium command,
#    their Flatpak, or $CALCU_CODE; without one this step is skipped with a
#    hint.
#
# Usage: ./install.sh [--force] [--tools-only]
#   --force       rebuild the tools that are already built
#   --tools-only  only step 2 (release.yaml's checks use it)
# Needs: sh, curl, git, python3; cargo (Rust) for cuasm, or else macOS arm64
# or Linux x86_64/aarch64. macOS and Linux. On Windows use WSL.
set -eu

CUASM_REPO=https://github.com/tinue/Calc-U-Asm
CUASM_COMMIT=38ac205b3e1f5a8ba447628570fd528888f70a7a
CUASM_RELEASE=v1.1.0                                              # its version; a label, nothing is fetched by it
# Its binaries, built from CUASM_COMMIT: each asset's ID on GitHub, which stays when a pre-release is released, and
# its SHA-256. tools/pin-cuasm.sh writes all of these.
CUASM_ASSET_macos_arm64=901600181
CUASM_ASSET_linux_x86_64=901600182
CUASM_ASSET_linux_aarch64=901600186
CUASM_WASM_ASSET=901600296
CUASM_SHA256_macos_arm64=b0d13e371074c186b036edeef8da40f2bf0e0cf82b4b5c39af7b9c5b7983f3d6
CUASM_SHA256_linux_x86_64=0cd10b742402bb1033764b2f402dd64bdd7634d2cb7a3b7c4a034451cad776b5
CUASM_SHA256_linux_aarch64=7260d552345def70a34bd619123b19d2492435d5d9d578f17ab8bed9c1ef9108
CUASM_WASM_SHA256=ef7ef021846c15aab77f0a81a90d874ade851b61a8e355aa31b8e8f211d6c3f8   # cuasm-wasm.tar.gz

here=$(cd "$(dirname "$0")" && pwd)
tc="$here/toolchain"
force=no tools_only=no
for arg in "$@"; do
    case "$arg" in
        --force) force=yes ;;
        --tools-only) tools_only=yes ;;
        *) echo "install.sh: unknown option $arg (--force, --tools-only)" >&2; exit 1 ;;
    esac
done
mkdir -p "$tc/bin" "$tc/licenses"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

need() { command -v "$1" >/dev/null 2>&1 || { echo "install.sh: $1 is needed" >&2; exit 1; }; }
need curl; need git; need python3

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
        echo "$app: not found; get it from https://calc-u.org (needed to debug, not to assemble)."
        echo "  Installed elsewhere? $var names it, e.g. $var=~/Apps/$app.AppImage (the Testkit reads it too)."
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

# A commit's short form.
short() { printf '%.7s' "$1"; }

# Downloads the cuasm asset with this ID into $work/<name>/ and unpacks it there; exits when its SHA-256 is
# not the pinned one. Needs no login (GitHub allows 60 such requests an hour).
download() {
    name=$1 asset=$2 id=$3 want=$4
    mkdir -p "$work/$name"
    curl -fsSL -H 'Accept: application/octet-stream' -o "$work/$name/$asset" \
        "https://api.github.com/repos/${CUASM_REPO#https://github.com/}/releases/assets/$id" ||
        { echo "$name: $asset of cuasm $CUASM_RELEASE could not be downloaded" >&2; exit 1; }
    got=$(sha256 "$work/$name/$asset")
    if [ "$got" != "$want" ]; then
        echo "$name: the download's SHA-256 is $got, expected $want: not installed" >&2
        exit 1
    fi
    (cd "$work/$name" && tar xzf "$asset")
}

# ── cuasm ─────────────────────────────────────────────────────────────────
if [ -n "${CUASM_DIR:-}" ]; then
    [ -x "$CUASM_DIR/target/release/cuasm" ] ||
        { echo "cuasm: $CUASM_DIR has no target/release/cuasm (cargo build --release there)" >&2; exit 1; }
    cp "$CUASM_DIR/target/release/cuasm" "$tc/bin/cuasm"
    cp "$CUASM_DIR/LICENSE" "$tc/licenses/cuasm.txt"
    echo "local:$CUASM_DIR" > "$tc/cuasm.pin"
    echo "cuasm: copied from $CUASM_DIR (CUASM_DIR: a local build, not for a release)"
elif done_already cuasm "$CUASM_COMMIT"; then
    echo "cuasm: built ($(short "$CUASM_COMMIT"))"
elif command -v cargo >/dev/null 2>&1; then
    echo "cuasm: building from $CUASM_REPO with cargo"
    git clone -q --filter=blob:none --no-checkout "$CUASM_REPO" "$work/cuasm"
    git -C "$work/cuasm" checkout -q "$CUASM_COMMIT"
    (cd "$work/cuasm" && cargo build -q --release --locked --bin cuasm) || exit 1
    cp "$work/cuasm/target/release/cuasm" "$tc/bin/cuasm"
    cp "$work/cuasm/LICENSE" "$tc/licenses/cuasm.txt"
    echo "$CUASM_COMMIT" > "$tc/cuasm.pin"
    echo "cuasm: built"
else
    case "$(uname -s)-$(uname -m)" in
        Darwin-arm64) plat=macos-arm64 id=$CUASM_ASSET_macos_arm64 want=$CUASM_SHA256_macos_arm64 ;;
        Linux-x86_64) plat=linux-x86_64 id=$CUASM_ASSET_linux_x86_64 want=$CUASM_SHA256_linux_x86_64 ;;
        Linux-aarch64 | Linux-arm64) plat=linux-aarch64 id=$CUASM_ASSET_linux_aarch64 want=$CUASM_SHA256_linux_aarch64 ;;
        *) echo "cuasm: no release binary for $(uname -s) $(uname -m): install Rust (cargo) and run again" >&2; exit 1 ;;
    esac
    echo "cuasm: downloading the $CUASM_RELEASE binary for $plat (no cargo found)"
    download cuasm "cuasm-$plat.tar.gz" "$id" "$want"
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
    download cuasm-wasm cuasm-wasm.tar.gz "$CUASM_WASM_ASSET" "$CUASM_WASM_SHA256"
    wasm_install "$work/cuasm-wasm/cuasm-wasm"
    echo "$CUASM_RELEASE $CUASM_WASM_SHA256" > "$tc/cuasm-wasm.pin"
    echo "cuasm-wasm: installed"
fi

echo "Tools: $tc/bin, $tc/wasm"
ls "$tc/bin"
[ "$tools_only" = yes ] && exit 0

# ── VS Code ───────────────────────────────────────────────────────────────
rc=0
"$here/tools/install_vscode_extension.sh" || rc=$?
if [ "$rc" = 2 ]; then
    echo "VS Code: the extension is not installed."
    if [ "$(uname -s)" = Darwin ]; then
        echo "  In VS Code: Command Palette ▸ Shell Command: Install 'code' command in PATH; then run ./install.sh again."
    else
        echo "  Install VS Code or VSCodium, then run ./install.sh again; for an editor started otherwise:"
        echo "  CALCU_CODE=\"flatpak run com.vscodium.codium\" ./install.sh"
    fi
    exit 0
fi
[ "$rc" = 0 ] || exit "$rc"
echo "VS Code: done; reload any open editor window (Developer: Reload Window)."
