#!/usr/bin/env python3
"""Builds the release assets of Calc-U-SDK into dist/ (stdlib only).

- Calc-U-SDK-<version>.zip: the committed tree at HEAD (git archive), without
  the files .gitattributes marks export-ignore. It holds no binaries: the
  assemblers are built by install.sh.
- calcu-debug-<version>.vsix: the VS Code extension with the machines' ROM
  sources, includes and templates (package_vscode_extension.py), without an
  SDK path: set calcu.sdkPath to the folder where install.sh ran.

<version> is the extension's (vscode/calcu-debug/package.json); with --tag
the tag must be v<version>, so a tag cannot publish another version's files.

Usage: release.py [--tag vX.Y.Z] [--out DIR]
"""
import argparse
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--tag", help="the release tag, checked against the version")
    ap.add_argument("--out", default=os.path.join(ROOT, "dist"), help="output folder (default dist/)")
    args = ap.parse_args()

    with open(os.path.join(ROOT, "vscode", "calcu-debug", "package.json"), encoding="utf-8") as f:
        version = json.load(f)["version"]
    if args.tag and args.tag != f"v{version}":
        sys.exit(f"release.py: tag {args.tag} is not v{version} (vscode/calcu-debug/package.json)")
    if subprocess.run(["git", "-C", ROOT, "diff", "--quiet", "HEAD"]).returncode != 0:
        print("release.py: note: uncommitted changes are not in the zip (it is HEAD)", file=sys.stderr)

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
