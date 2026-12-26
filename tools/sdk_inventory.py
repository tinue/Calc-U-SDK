"""What the SDK must contain, and what of it is missing: the includes and the ROM listings.

Nothing here is a list to keep up to date. The includes are those built into cuasm (`cuasm include`), and each
include's header names the ROMs it covers by their MD5: each of them has its commented listing, a .asm whose header
has that MD5, under machines/*/disasm/, with its debug info (.dbg.json) beside it. An include that names no ROM
includes others that do (SC61860.inc picks one by the program's `.machine`).

Used by tools/check on the working tree, by package_vscode_extension.py on the files it packs, and by release.py on
the finished source zip. Stdlib only.
"""
import re
import subprocess
import sys
from pathlib import Path

SDK = Path(__file__).resolve().parent.parent
BIN = SDK / "toolchain" / "bin"
HEADER_CHARS = 3000    # where a listing's header says what it is


def tool(name):
    """The path of a program of install.sh's toolchain; ends the script when it is not there."""
    p = BIN / name
    if not p.exists():
        sys.exit(f"{p} missing: run ./install.sh first")
    return str(p)


def header_md5(head):
    """The MD5 a listing's header names, or None."""
    m = re.search(r"MD5 ([0-9a-f]{32})", head)
    return m.group(1) if m else None


def covered_roms(text):
    """{tag: MD5} of the ROMs an include covers, as its header (its first comment lines) names them."""
    roms = {}
    for line in text.splitlines():
        if not line.startswith(";"):
            break
        m = re.match(r";\s+(\S+)\s+.*\bMD5 ([0-9a-f]{32})", line)
        if m:
            roms[m.group(1)] = m.group(2)
    return roms


def included(text):
    """The files a source's `.include` lines name."""
    return re.findall(r'^\s*\.include\s+"([^"]+)"', text, re.I | re.M)


def built_in_includes():
    """The includes built into cuasm, as paths under machines/: pc1403/include/PC1403.inc."""
    r = subprocess.run([tool("cuasm"), "include"], capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"cuasm include: {r.stderr.strip()}")
    found = re.findall(r"^(\S+)\s+(\S+\.inc)\b", r.stdout, re.M)
    if not found:
        raise RuntimeError("cuasm include lists no include")
    return [f"{machine}/include/{name}" for machine, name in found]


def missing(files, read):
    """What a set of files lacks, one message each. files: paths under machines/, with `/`; read(path): its bytes."""
    listings = {}
    for f in sorted(files):
        if re.fullmatch(r"[^/]+/disasm/.*\.asm", f):
            listings.setdefault(header_md5(read(f)[:HEADER_CHARS].decode("latin-1")), []).append(f)
    problems = [f"machines/{f}: no debug info beside it (machines/{f[:-4]}.dbg.json)"
                for group in listings.values() for f in group if f"{f[:-4]}.dbg.json" not in files]
    for inc in built_in_includes():
        if inc not in files:
            problems.append(f"machines/{inc}: missing, cuasm has it built in")
            continue
        text = read(inc).decode("latin-1")
        roms = covered_roms(text)
        if not roms and not included(text):
            problems.append(f"machines/{inc}: its header names no ROM (no MD5 lines)")
        problems += [f"machines/{inc}: no ROM listing for its {tag} (MD5 {md5})" for tag, md5 in roms.items() if md5 not in listings]
    return problems


def files_under(machines):
    """The files under a machines/ folder, as missing() takes them."""
    return {p.relative_to(machines).as_posix() for p in machines.rglob("*") if p.is_file()}
