#!/bin/sh
# Packages the SDK's VS Code debugger extension as a .vsix and installs it
# into VS Code or VSCodium:
#   tools/install_vscode_extension.sh
# Re-run after changing the extension or pulling the SDK, then reload the
# editor window.
# Current VS Code ignores extension folders copied or symlinked into
# ~/.vscode/extensions by hand ("marked as removed"), so installing through
# the editor's --install-extension is the way. Packaging needs only python3
# (see package_vscode_extension.py for why not vsce).
#
# The editor's command, the first found: $CALCU_CODE (a command line, e.g.
# "flatpak run com.vscodium.codium"), code, codium, then the Flatpaks
# com.visualstudio.code and com.vscodium.codium. Exits 2 when none is found.
# The .vsix is built in toolchain/ (git-ignored), not in /tmp: a Flatpak
# editor has a /tmp of its own and would not see it there.
set -e
editor=${CALCU_CODE:-}
if [ -z "$editor" ]; then
    for c in code codium; do
        command -v "$c" >/dev/null 2>&1 && { editor=$c; break; }
    done
fi
if [ -z "$editor" ] && command -v flatpak >/dev/null 2>&1; then
    for app in com.visualstudio.code com.vscodium.codium; do
        flatpak info "$app" >/dev/null 2>&1 && { editor="flatpak run $app"; break; }
    done
fi
if [ -z "$editor" ]; then
    echo "install_vscode_extension.sh: found no VS Code or VSCodium: neither the code or codium command nor its" \
         "Flatpak. CALCU_CODE names the editor's command, e.g. CALCU_CODE=\"flatpak run com.vscodium.codium\"" >&2
    exit 2
fi
here=$(cd "$(dirname "$0")" && pwd)
out="$here/../toolchain/vsix"
mkdir -p "$out"
out=$(cd "$out" && pwd)
vsix="$out/calcu-debug.vsix"
trap 'rm -f "$vsix"' EXIT
python3 "$here/package_vscode_extension.py" "$vsix"
echo "Installing into: $editor"
# $editor is a command line: split on purpose.
# shellcheck disable=SC2086
$editor --install-extension "$vsix" --force
