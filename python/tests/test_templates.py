"""The simple programs of Create Debug Project… (machines/*/templates/*-program): each one shows HELLO, WORLD!
until a key is pressed, then BASIC has the machine back. Assembled by the SDK's cuasm (../install.sh)."""
import json
import subprocess
from contextlib import closing
from pathlib import Path

import pytest

from calcu_testkit import pc1403, pc1600

SDK = Path(__file__).resolve().parents[2]
CUASM = SDK / "toolchain" / "bin" / "cuasm"

# template, model, its `.machine`, more lines below it, the machine's cards, load address
SHARED = "sc61860/templates/sc61860-program"
CASES = [
    (SHARED, "PC-1403H", "pc1403h", "", {}, 0x8030),
    (SHARED, "PC-1403", "pc1403", "", {}, 0xE030),
    (SHARED, "PC-1401", "pc1401", "", {}, 0x3800),
    (SHARED, "PC-1402", "pc1402", "", {}, 0x2000),
    (SHARED, "PC-1421", "pc1421", "", {}, 0x3800),
    (SHARED, "PC-1261", "pc1261", "", {}, 0x4080),
    (SHARED, "PC-1350", "pc1350", "", {}, 0x6030),
    (SHARED, "PC-1350J", "pc1350", "", {}, 0x6030),
    (SHARED, "PC-1350:0", "pc1350", "PC1350_V0 = 1", {}, 0x6030),
    (SHARED, "PC-1350", "pc1350", "          .mem1 card8k", {"slot_1": "RAM card 8 KB"}, 0x4030),
    (SHARED, "PC-1350", "pc1350", "          .mem1 card16k", {"slot_1": "RAM card 16 KB"}, 0x2030),
    (SHARED, "PC-1460", "pc1460", "", {}, 0x8030),
    (SHARED, "PC-1460", "pc1460", "          .mem1 card8k", {"slot_1": "RAM card 8 KB"}, 0xE030),
    (SHARED, "PC-1360", "pc1360", "", {}, 0x8030),
    (SHARED, "PC-1360:2", "pc1360", "", {}, 0x8030),
    (SHARED, "PC-1360", "pc1360", "          .mem1 card8k\n          .mem2 card32k",
     {"slot_1": "RAM card 8 KB", "slot_2": "RAM card 32 KB"}, 0xE030),
    (SHARED, "PC-1475", "pc1475", "", {}, 0x8030),
    (SHARED, "PC-1475", "pc1475", "          .mem1 card64k", {"slot_1": "RAM card 64 KB"}, 0x8030),
    (SHARED, "PC-1475", "pc1475", "          .mem1 card4k", {"slot_1": "RAM card 4 KB"}, 0xF030),
    ("pc1500/templates/pc1500a-program", "PC-1500A", None, "", {}, 0x7C01),
    ("pc1500/templates/pc1500a-program", "PC-1500", {".machine pc1500a": ".machine pc1500", "0x7C01": "0x40C5"}, "", {}, 0x40C5),
    ("pc1600/templates/pc1600-program", "PC-1600", None, "", {}, 0xC0C5),
]


def test_every_simple_template_is_here():
    templates = {p.relative_to(SDK / "machines").as_posix() for p in (SDK / "machines").glob("*/templates/*-program")}
    assert templates - {"pc1600/templates/pc1600-c-program"} == {c[0] for c in CASES}


@pytest.mark.skipif(not CUASM.exists(), reason="no toolchain/bin/cuasm: run ./install.sh")
@pytest.mark.parametrize("template, model, machine, more, cards, address", CASES,
                         ids=["-".join([c[1], *(v.split()[2] + "K" for v in c[4].values())]) for c in CASES])
def test_shows_hello_and_returns(tmp_path, template, model, machine, more, cards, address):
    # `machine`: what fills {{machine}} in the shared template; in another, the lines its header says to change
    # (in the code only).
    head, code = (SDK / "machines" / template / "NAME.asm").read_text("utf-8").split("\n\n", 1)
    changes = {"{{machine}}": "\n".join(filter(None, [machine, more]))} if template == SHARED else machine or {}
    for old, new in changes.items():
        assert code.count(old) == 1, old
        code = code.replace(old, new)
    source = tmp_path / "main.asm"
    source.write_bytes(f"{head}\n\n{code}".replace("{{name}}", "main").encode("utf-8"))
    subprocess.run([str(CUASM), "--debug", "main.asm"], cwd=tmp_path, check=True)
    assert json.loads((tmp_path / "main.dbg.json").read_text("utf-8"))["outputs"][0]["start"] == address

    kit = pc1403 if model.partition(":")[0] in pc1403.MODELS else pc1600
    with closing(kit.Machine(tmp_path / "work", model=model, **cards)) as machine:
        machine.command(f"load-code {tmp_path / 'main.bin'} address={address:X}").type(f"CALL &{address:X}")
        assert machine.lcd[0] == "HELLO, WORLD!"
        machine.key("enter")
        machine.type("6*7" if kit is pc1403 else "PRINT 6*7")
        assert any(row.split()[-1:] in (["42"], ["42."]) for row in machine.lcd), machine.lcd
