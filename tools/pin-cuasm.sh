#!/bin/sh
# Pins install.sh to the cuasm release TAG: CUASM_COMMIT, CUASM_RELEASE and the SHA-256 of
# every asset install.sh downloads. ReleaseIt's `release pin cuasm` runs it (release.yaml, pins).
#
# Nothing is taken on trust: COMMIT (64 hex digits, Calc-U-Asm is a SHA-256 repository) must be
# the tag's commit on Calc-U-Asm, and each asset is downloaded from the URL install.sh uses and
# its SHA-256 computed here; it must equal GitHub's digest and the release's SHA256SUMS. A
# move from X.Y.Z-pre to X.Y.Z says whether the digests changed (they should not: the release
# is the pre-release, promoted).
#
# Usage: tools/pin-cuasm.sh TAG COMMIT
set -eu

tag=${1:?usage: tools/pin-cuasm.sh TAG COMMIT}
commit=${2:?usage: tools/pin-cuasm.sh TAG COMMIT}
repo=tinue/Calc-U-Asm
url=https://github.com/$repo
cd "$(git rev-parse --show-toplevel)"
fail() { echo "pin-cuasm: $*" >&2; exit 1; }
sha256() {
    if command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | cut -d' ' -f1; else sha256sum "$1" | cut -d' ' -f1; fi
}

printf '%s' "$commit" | grep -Eq '^[0-9a-f]{64}$' || fail "COMMIT must be 64 hex digits (a SHA-256 commit), not $commit"
refs=$(git ls-remote "$url.git" "refs/tags/$tag" "refs/tags/$tag^{}")
have=$(printf '%s\n' "$refs" | awk -v t="refs/tags/$tag^{}" '$2 == t { print $1 }')
[ -n "$have" ] || have=$(printf '%s\n' "$refs" | awk -v t="refs/tags/$tag" '$2 == t { print $1 }')
[ -n "$have" ] || fail "Calc-U-Asm has no tag $tag"
[ "$have" = "$commit" ] || fail "Calc-U-Asm's $tag is $have, not $commit"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
gh release view "$tag" -R "$repo" --json assets,isDraft > "$tmp/release.json" || fail "Calc-U-Asm has no release $tag"
[ "$(jq -r .isDraft "$tmp/release.json")" = false ] || fail "$tag is a draft"
curl -fsSL -o "$tmp/SHA256SUMS" "$url/releases/download/$tag/SHA256SUMS" || fail "$tag has no SHA256SUMS"

# The SHA-256 of an asset, checked three ways.
digest() {
    asset=$1
    curl -fsSL -o "$tmp/$asset" "$url/releases/download/$tag/$asset" || fail "$tag has no $asset"
    got=$(sha256 "$tmp/$asset")
    gh_digest=$(jq -r --arg n "$asset" '.assets[] | select(.name == $n) | .digest // ""' "$tmp/release.json")
    [ -z "$gh_digest" ] || [ "$gh_digest" = "sha256:$got" ] || fail "$asset: GitHub says $gh_digest, the download is $got"
    sums=$(awk -v n="$asset" '{ f = $2; sub(/^\*/, "", f) } f == n { print $1 }' "$tmp/SHA256SUMS")
    [ "$sums" = "$got" ] || fail "$asset: SHA256SUMS says '${sums:-nothing}', the download is $got"
    rm "$tmp/$asset"
    echo "$got"
}

old_release=$(sed -n 's/^CUASM_RELEASE=\([^ ]*\).*/\1/p' install.sh)
vars="CUASM_SHA256_macos_arm64:cuasm-macos-arm64.tar.gz CUASM_SHA256_linux_x86_64:cuasm-linux-x86_64.tar.gz CUASM_SHA256_linux_aarch64:cuasm-linux-aarch64.tar.gz CUASM_WASM_SHA256:cuasm-wasm.tar.gz"
changed=""
for pair in $vars; do
    var=${pair%%:*} asset=${pair#*:}
    [ "$(grep -c "^$var=" install.sh)" = 1 ] || fail "install.sh: expected one $var= line"
    old=$(sed -n "s/^$var=\([0-9a-f]*\).*/\1/p" install.sh)
    new=$(digest "$asset")
    [ "$old" = "$new" ] || changed="$changed $asset"
    sed -i.bak -E "s/^($var=)[0-9a-f]*/\1$new/" install.sh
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
done
grep -q "^CUASM_COMMIT=$commit\$" install.sh || fail "install.sh: CUASM_COMMIT did not take"
grep -Eq "^CUASM_RELEASE=$tag( |\$)" install.sh || fail "install.sh: CUASM_RELEASE did not take"

if [ "$old_release" = "$tag-pre" ]; then
    if [ -z "$changed" ]; then
        echo "pin-cuasm: $old_release -> $tag: the digests are unchanged (the pre-release, promoted)"
    else
        echo "pin-cuasm: WARNING $old_release -> $tag: other bytes in$changed" >&2
    fi
fi
echo "pin-cuasm: cuasm $tag (${commit%"${commit#????????????}"}), $(echo "$vars" | wc -w | tr -d ' ') assets verified"
