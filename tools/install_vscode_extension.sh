#!/bin/sh
# Packages the SDK's VS Code debugger extension as a .vsix and installs it
# into VS Code:
#   tools/install_vscode_extension.sh
# Re-run after changing the extension or pulling the SDK, then reload the
# VS Code window. The .vsix names this SDK folder (sdk.json), so the
# extension finds the assemblers install.sh built in toolchain/bin.
# Current VS Code ignores extension folders copied or symlinked into
# ~/.vscode/extensions by hand ("marked as removed"), so installing through
# `code --install-extension` is the way. Packaging needs only python3 (see
# package_vscode_extension.py for why not vsce).
set -e
command -v code >/dev/null 2>&1 || {
    echo "install_vscode_extension.sh: the code command is not on the PATH (VS Code: Command Palette ▸" \
         "Shell Command: Install 'code' command in PATH)" >&2
    exit 1
}
here=$(cd "$(dirname "$0")" && pwd)
sdk=$(cd "$here/.." && pwd)
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
vsix="$out/calcu-debug.vsix"
python3 "$here/package_vscode_extension.py" --sdk-root "$sdk" "$vsix"
code --install-extension "$vsix" --force
