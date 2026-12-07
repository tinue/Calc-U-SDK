#!/usr/bin/env python3
"""Sets the test kit's version (python/pyproject.toml, uv.lock) to the SDK's.

The SDK's version is the extension's (vscode/calcu-debug/package.json);
ReleaseIt's `release --next` bumps it and runs this (release.yaml, after_bump).

Usage: sync_testkit_version.py
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    with open(os.path.join(ROOT, "vscode", "calcu-debug", "package.json"), encoding="utf-8") as f:
        version = json.load(f)["version"]
    path = os.path.join(ROOT, "python", "pyproject.toml")
    with open(path, encoding="utf-8") as f:
        text = f.read()
    text, n = re.subn(r'(?m)^version = "[^"]*"', f'version = "{version}"', text, count=1)
    if n != 1:
        sys.exit("sync_testkit_version.py: no version line in python/pyproject.toml")
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    subprocess.run(["uv", "lock"], cwd=os.path.join(ROOT, "python"), check=True)
    print(f"calcu-testkit {version}")


if __name__ == "__main__":
    main()
