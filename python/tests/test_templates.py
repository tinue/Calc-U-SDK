"""The simple programs of Create Debug Project… (machines/*/templates/*-program): each one shows HELLO, WORLD!
until a key is pressed, then BASIC has the machine back. Assembled by the SDK's cuasm (../install.sh)."""
import subprocess
from contextlib import closing
from pathlib import Path

import pytest

from calcu_testkit import pc1403, pc1600

SDK = Path(__file__).resolve().parents[2]
CUASM = SDK / "toolchain" / "bin" / "cuasm"

# template, model, other lines for that model, load address
CASES = [
    ("pc1403/templates/pc1403h-program", "PC-1403H", {}, 0x8030),
    ("pc1403/templates/pc1403h-program", "PC-1403", {".machine pc1403h": ".machine pc1403", "0x8030": "0xE030"}, 0xE030),
    ("pc1401/templates/pc1401-program", "PC-1401", {}, 0x3800),
    ("pc1401/templates/pc1401-program", "PC-1402", {".machine pc1401": ".machine pc1402", "0x3800": "0x2000"}, 0x2000),
    ("pc1421/templates/pc1421-program", "PC-1421", {}, 0x3800),
    ("pc1460/templates/pc1460-program", "PC-1460", {}, 0x8030),
    ("pc1360/templates/pc1360-program", "PC-1360", {}, 0x8030),
    ("pc1475/templates/pc1475-program", "PC-1475", {}, 0x8030),
    ("pc1350/templates/pc1350-program", "PC-1350", {}, 0x6030),
    ("pc1350/templates/pc1350-program", "PC-1350J", {}, 0x6030),
    ("pc1261/templates/pc1261-program", "PC-1261", {}, 0x4080),
    ("pc1500/templates/pc1500a-program", "PC-1500A", {}, 0x7C01),
    ("pc1500/templates/pc1500a-program", "PC-1500", {".machine pc1500a": ".machine pc1500", "0x7C01": "0x40C5"}, 0x40C5),
    ("pc1600/templates/pc1600-program", "PC-1600", {}, 0xC0C5),
]


def test_every_simple_template_is_here():
    templates = {p.relative_to(SDK / "machines").as_posix() for p in (SDK / "machines").glob("*/templates/*-program")}
    assert templates - {"pc1600/templates/pc1600-c-program"} == {c[0] for c in CASES}


@pytest.mark.skipif(not CUASM.exists(), reason="no toolchain/bin/cuasm: run ./install.sh")
@pytest.mark.parametrize("template, model, changes, address", CASES, ids=[c[1] for c in CASES])
def test_shows_hello_and_returns(tmp_path, template, model, changes, address):
    # The lines the template's header says to change, in the code only.
    head, code = (SDK / "machines" / template / "NAME.asm").read_text("utf-8").split("\n\n", 1)
    for old, new in changes.items():
        assert code.count(old) == 1, old
        code = code.replace(old, new)
    source = tmp_path / "main.asm"
    source.write_bytes(f"{head}\n\n{code}".replace("{{name}}", "main").encode("utf-8"))
    subprocess.run([str(CUASM), "main.asm"], cwd=tmp_path, check=True)

    kit = pc1403 if model in pc1403.MODELS else pc1600
    with closing(kit.Machine(tmp_path / "work", model=model)) as machine:
        machine.command(f"load-code {tmp_path / 'main.bin'} address={address:X}").type(f"CALL &{address:X}")
        assert machine.lcd[0] == "HELLO, WORLD!"
        machine.key("enter")
        machine.type("6*7" if kit is pc1403 else "PRINT 6*7")
        assert any(row.split()[-1:] in (["42"], ["42."]) for row in machine.lcd), machine.lcd
