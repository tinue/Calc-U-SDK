#!/bin/sh
# Pins install.sh to the build of the cuasm release TAG: CUASM_COMMIT, CUASM_RELEASE and the ID and
# SHA-256 of every asset install.sh downloads. ReleaseIt's `release pin cuasm` runs it (release.yaml, pins).
#
# TAG is the final one from the start, and only a label: a pre-release is under the tag FROM
# (vX.Y.Z-pre) until it is released. That changes neither the assets nor their IDs, so the pin is
# right before and after it.
#
# Nothing is taken on trust: COMMIT (40 hex digits) must be FROM's commit on Calc-U-Asm, and
# each asset is downloaded from the URL install.sh uses and its SHA-256 computed here; it must
# equal GitHub's digest and the release's SHA256SUMS.
#
# Usage: tools/pin-cuasm.sh TAG COMMIT [FROM]     FROM: default TAG
set -eu

tag=${1:?usage: tools/pin-cuasm.sh TAG COMMIT [FROM]}
commit=${2:?usage: tools/pin-cuasm.sh TAG COMMIT [FROM]}
from=${3:-$tag}
repo=tinue/Calc-U-Asm
url=https://github.com/$repo
cd "$(git rev-parse --show-toplevel)"
fail() { echo "pin-cuasm: $*" >&2; exit 1; }
sha256() {
    if command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | cut -d' ' -f1; else sha256sum "$1" | cut -d' ' -f1; fi
}

printf '%s' "$commit" | grep -Eq '^[0-9a-f]{40}$' || fail "COMMIT must be 40 hex digits, not $commit"
refs=$(git ls-remote "$url.git" "refs/tags/$from" "refs/tags/$from^{}")
have=$(printf '%s\n' "$refs" | awk -v t="refs/tags/$from^{}" '$2 == t { print $1 }')
[ -n "$have" ] || have=$(printf '%s\n' "$refs" | awk -v t="refs/tags/$from" '$2 == t { print $1 }')
[ -n "$have" ] || fail "Calc-U-Asm has no tag $from"
[ "$have" = "$commit" ] || fail "Calc-U-Asm's $from is $have, not $commit"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
gh release view "$from" -R "$repo" --json assets,isDraft > "$tmp/release.json" || fail "Calc-U-Asm has no release $from"
[ "$(jq -r .isDraft "$tmp/release.json")" = false ] || fail "$from is a draft"

# The ID of an asset, and its download as install.sh does it.
asset_id() { jq -r --arg n "$1" '.assets[] | select(.name == $n) | .apiUrl | split("/") | last' "$tmp/release.json"; }
fetch() {
    id=$(asset_id "$1")
    [ -n "$id" ] || fail "$from has no $1"
    curl -fsSL -H 'Accept: application/octet-stream' -o "$tmp/$1" \
        "https://api.github.com/repos/$repo/releases/assets/$id" || fail "$1 (asset $id) could not be downloaded"
}
fetch SHA256SUMS

# The SHA-256 of an asset, checked three ways.
digest() {
    asset=$1
    fetch "$asset"
    got=$(sha256 "$tmp/$asset")
    gh_digest=$(jq -r --arg n "$asset" '.assets[] | select(.name == $n) | .digest // ""' "$tmp/release.json")
    [ -z "$gh_digest" ] || [ "$gh_digest" = "sha256:$got" ] || fail "$asset: GitHub says $gh_digest, the download is $got"
    sums=$(awk -v n="$asset" '{ f = $2; sub(/^\*/, "", f) } f == n { print $1 }' "$tmp/SHA256SUMS")
    [ "$sums" = "$got" ] || fail "$asset: SHA256SUMS says '${sums:-nothing}', the download is $got"
    rm "$tmp/$asset"
    echo "$got"
}

vars="CUASM_SHA256_macos_arm64:cuasm-macos-arm64.tar.gz CUASM_SHA256_linux_x86_64:cuasm-linux-x86_64.tar.gz CUASM_SHA256_linux_aarch64:cuasm-linux-aarch64.tar.gz CUASM_WASM_SHA256:cuasm-wasm.tar.gz"
changed=""
for pair in $vars; do
    var=${pair%%:*} asset=${pair#*:}
    [ "$(grep -c "^$var=" install.sh)" = 1 ] || fail "install.sh: expected one $var= line"
    id_var=$(echo "$var" | sed 's/SHA256/ASSET/')
    [ "$(grep -c "^$id_var=" install.sh)" = 1 ] || fail "install.sh: expected one $id_var= line"
    old=$(sed -n "s/^$var=\([0-9a-f]*\).*/\1/p" install.sh)
    new=$(digest "$asset")
    id=$(asset_id "$asset")
    [ "$old" = "$new" ] || changed="$changed $asset"
    sed -i.bak -E "s/^($var=)[0-9a-f]*/\1$new/; s/^($id_var=)[0-9]*/\1$id/" install.sh
done
for var in CUASM_COMMIT CUASM_RELEASE; do
    [ "$(grep -c "^$var=" install.sh)" = 1 ] || fail "install.sh: expected one $var= line"
done
sed -i.bak -E "s/^(CUASM_COMMIT=)[0-9a-f]*/\1$commit/; s/^(CUASM_RELEASE=)[^ ]*/\1$tag/" install.sh
rm -f install.sh.bak

# What install.sh now says is what was checked.
for pair in $vars; do
    var=${pair%%:*}
    grep -Eq "^$var=[0-9a-f]{64}( |$)" install.sh || fail "install.sh: $var is not a SHA-256 after the update"
    id_var=$(echo "$var" | sed 's/SHA256/ASSET/')
    grep -Eq "^$id_var=[0-9]+( |$)" install.sh || fail "install.sh: $id_var is not an asset ID after the update"
done
grep -q "^CUASM_COMMIT=$commit\$" install.sh || fail "install.sh: CUASM_COMMIT did not take"
grep -Eq "^CUASM_RELEASE=$tag( |\$)" install.sh || fail "install.sh: CUASM_RELEASE did not take"

echo "pin-cuasm: changed assets:${changed:- none}"
echo "pin-cuasm: cuasm $tag (${commit%"${commit#????????????}"}), $(echo "$vars" | wc -w | tr -d ' ') assets verified"
