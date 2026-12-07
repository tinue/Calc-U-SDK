#!/usr/bin/env python3
"""Builds the release assets of Calc-U-SDK into dist/ (stdlib only).

- Calc-U-SDK-<version>.zip: the committed tree at HEAD (git archive), without
  the files .gitattributes marks export-ignore. It holds no binaries: the
  assemblers are built by install.sh.
- calcu-debug-<version>.vsix: the VS Code extension with the machines' ROM
  sources, includes and templates (package_vscode_extension.py), without an
  SDK path: set calcu.sdkPath to the folder where install.sh ran.

The .vsix's cuasm-wasm must be the pinned release's (install.sh's CUASM_RELEASE and CUASM_WASM_SHA256, as
toolchain/cuasm-wasm.pin records them), never a CUASM_WASM_DIR build: otherwise nothing is built.

<version> is the extension's (vscode/calcu-debug/package.json). ReleaseIt's
`release` runs this (release.yaml) and uploads both to the pre-release.

Usage: release.py [--out DIR]
"""
import argparse
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--out", default=os.path.join(ROOT, "dist"), help="output folder (default dist/)")
    args = ap.parse_args()

    with open(os.path.join(ROOT, "vscode", "calcu-debug", "package.json"), encoding="utf-8") as f:
        version = json.load(f)["version"]
    if subprocess.run(["git", "-C", ROOT, "diff", "--quiet", "HEAD"]).returncode != 0:
        print("release.py: note: uncommitted changes are not in the zip (it is HEAD)", file=sys.stderr)

    with open(os.path.join(ROOT, "install.sh"), encoding="utf-8") as f:
        pins = dict(re.findall(r"^(CUASM_RELEASE|CUASM_WASM_SHA256)=(\S*)", f.read(), re.M))
    want = f"{pins.get('CUASM_RELEASE', '')} {pins.get('CUASM_WASM_SHA256', '')}"
    try:
        with open(os.path.join(ROOT, "toolchain", "cuasm-wasm.pin"), encoding="utf-8") as f:
            have = f.read().strip()
    except OSError:
        have = "nothing"
    if not pins.get("CUASM_WASM_SHA256") or have != want:
        sys.exit(f"release.py: toolchain/wasm is {have!r}, not the pinned cuasm-wasm {want.strip()!r}: pin a cuasm "
                 "release with cuasm-wasm.tar.gz in install.sh and run ./install.sh without CUASM_WASM_DIR")

    os.makedirs(args.out, exist_ok=True)
    zip_path = os.path.join(args.out, f"Calc-U-SDK-{version}.zip")
    vsix_path = os.path.join(args.out, f"calcu-debug-{version}.vsix")
    subprocess.run(["git", "-C", ROOT, "archive", "--format=zip", f"--prefix=Calc-U-SDK-{version}/",
                    "-o", zip_path, "HEAD"], check=True)
    subprocess.run([sys.executable, os.path.join(ROOT, "tools", "package_vscode_extension.py"), vsix_path],
                   check=True)
    for p in (zip_path, vsix_path):
        print(f"{p}  {os.path.getsize(p)} bytes")


if __name__ == "__main__":
    main()
