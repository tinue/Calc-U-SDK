#!/usr/bin/env python3
"""Packages the SDK's debugger extension as a .vsix (stdlib only, no Node).

A .vsix is a zip holding [Content_Types].xml, extension.vsixmanifest and
the extension files under extension/. The extension (vscode/calcu-debug)
is plain JS without dependencies or a build step, so this is all vsce
would do for it. vsce fetched through npx follows its newest release and
dependencies, which drop older Node versions (e.g. Node 18 on Debian 12 /
Ubuntu 24.04).

The SDK's machines/<machine>/{disasm,include,templates} go into the .vsix
as extension/machines/..., so the installed extension has the ROM sources,
includes and templates without the SDK folder. toolchain/wasm, cuasm in
WebAssembly (install.sh), goes in as extension/cuasm/: the extension
assembles with it, so packaging fails without it. It also fails when an
include or a ROM listing is missing (sdk_inventory.py).

Usage: package_vscode_extension.py <output .vsix>
"""
import json
import os
import sys
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape, quoteattr

sys.dont_write_bytecode = True
import sdk_inventory  # noqa: E402  (beside this file)

CONTENT_TYPES = {
    ".json": "application/json",
    ".js": "application/javascript",
    ".md": "text/markdown",
    ".txt": "text/plain",
    ".asm": "text/plain",
    ".inc": "text/plain",
    ".c": "text/plain",
    ".h": "text/plain",
    ".vsixmanifest": "text/xml",
    ".wasm": "application/wasm",
}


def manifest(pkg):
    attr = lambda key: quoteattr(str(pkg.get(key, "")))
    return f"""<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id={attr("name")} Version={attr("version")} Publisher={attr("publisher")} />
    <DisplayName>{escape(pkg.get("displayName", pkg["name"]))}</DisplayName>
    <Description xml:space="preserve">{escape(pkg.get("description", ""))}</Description>
    <Categories>{escape(",".join(pkg.get("categories", [])))}</Categories>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value={quoteattr(pkg["engines"]["vscode"])} />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="workspace" />
      <Property Id="Microsoft.VisualStudio.Code.ExecutesCode" Value="true" />
    </Properties>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code"/>
  </Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true" />
  </Assets>
</PackageManifest>
"""


SDK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXTENSION = os.path.join(SDK, "vscode", "calcu-debug")
MACHINE_PARTS = ("disasm", "include", "templates")
WASM = os.path.join(SDK, "toolchain", "wasm")
WASM_FILES = ("cuasm_wasm.js", "cuasm_wasm_bg.wasm", "LICENSE", "version.json")


def files_of(folder):
    return sorted(
        os.path.relpath(os.path.join(root, name), folder)
        for root, dirs, names in os.walk(folder)
        for name in names
        if not name.startswith(".")
    )


def main(out):
    with open(os.path.join(EXTENSION, "package.json"), encoding="utf-8") as f:
        pkg = json.load(f)
    # (path in the extension, file on disk)
    files = {p: os.path.join(EXTENSION, p) for p in files_of(EXTENSION)}
    machines = os.path.join(SDK, "machines")
    for m in sorted(os.listdir(machines)):
        for part in MACHINE_PARTS:
            folder = os.path.join(machines, m, part)
            if os.path.isdir(folder):
                for p in files_of(folder):
                    files[os.path.join("machines", m, part, p)] = os.path.join(folder, p)
    # What is packed, not what lies in the folders: a file the walk above leaves out is missing too.
    packed = {p.replace(os.sep, "/")[len("machines/"):]: f for p, f in files.items() if p.startswith("machines" + os.sep)}
    lacking = sdk_inventory.missing(packed, lambda p: Path(packed[p]).read_bytes())
    if lacking:
        sys.exit("The extension would be incomplete, nothing is packaged:\n  " + "\n  ".join(lacking))
    missing = [f for f in WASM_FILES if not os.path.isfile(os.path.join(WASM, f))]
    if missing:
        sys.exit(f"{WASM} lacks {', '.join(missing)}: run ./install.sh (the extension assembles with cuasm-wasm)")
    for f in WASM_FILES:
        # LICENSE.txt: every file in a .vsix has a content type, by its extension
        files[os.path.join("cuasm", f + ".txt" if f == "LICENSE" else f)] = os.path.join(WASM, f)
    names = sorted(files)
    exts = sorted({os.path.splitext(p)[1] for p in names} | {".vsixmanifest"})
    types = "".join(
        f'<Default Extension="{e}" ContentType="{CONTENT_TYPES.get(e, "application/octet-stream")}"/>'
        for e in exts if e
    ) + "".join(  # a file without an extension (a Makefile, a gitignore) is named itself
        f'<Override PartName={quoteattr("/extension/" + p.replace(os.sep, "/"))} ContentType="text/plain"/>'
        for p in names if not os.path.splitext(p)[1]
    )
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml",
                   '<?xml version="1.0" encoding="utf-8"?>\n'
                   '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                   f"{types}</Types>")
        z.writestr("extension.vsixmanifest", manifest(pkg))
        for p in names:
            z.write(files[p], "extension/" + p.replace(os.sep, "/"))
    print(f"Packaged {out} ({len(names)} files)")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
