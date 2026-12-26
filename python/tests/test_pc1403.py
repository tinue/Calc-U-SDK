"""Tests of the SC61860 machines (calcu_testkit.pc1403)."""

import pytest

from calcu_testkit.pc1403 import CPU, MODELS, Machine, MachineError

PROGRAM = ["10 FOR I=1 TO 3", '20 LPRINT MID$("ABC",I,1)', "30 NEXT I", "40 END"]


def with_program(machine: Machine) -> Machine:
    machine.key("basic")                      # RUN to PRO mode
    for line in PROGRAM:
        machine.type(line)
    return machine.key("basic")               # back to RUN mode


@pytest.mark.parametrize("model", MODELS)
def test_every_model_starts_in_run_mode(tmp_path, model):
    machine = Machine(tmp_path, model=model)
    four_lines = ["RUN MODE", ">", "", ""]
    assert machine.lcd == {"PC-1360": four_lines, "PC-1350": four_lines, "PC-1350J": four_lines,
                           "PC-1261": [">", ""], "PC-1475": [">", ""]}.get(model, [">"])
    assert "RUN" in machine.indicators
    assert machine.about()["model"] == model
    assert "42." in [row.strip() for row in machine.type("6*7").lcd]


@pytest.mark.parametrize("model, version", [("PC-1360", "5"), ("PC-1360", "2"), ("PC-1350", "1"), ("PC-1350", "0"),
                                            ("PC-1350J", "0")])
def test_rom_version(tmp_path, model, version):
    machine = Machine(tmp_path, model=f"{model}:{version}")
    about = machine.about()
    assert (about["model"], about["variant"]) == (model, version)
    assert "42." in [row.strip() for row in machine.type("6*7").lcd]


def test_rom_version_unknown(tmp_path):
    with pytest.raises(MachineError, match="no variant 9"):
        Machine(tmp_path, model="PC-1360:9").run()


@pytest.mark.parametrize("model", ["PC-1403H", "PC-1401"])
def test_typed_program_is_listed_and_printed(tmp_path, model):
    machine = with_program(Machine(tmp_path, model=model, printer="CE-126P"))
    assert machine.listing() == PROGRAM
    machine.type("RUN").wait_finished()
    assert machine.paper() == ["A", "B", "C"]
    assert machine.cut_paper().paper() == []


def test_save_basic_and_load_basic(tmp_path):
    first = with_program(Machine(tmp_path / "a"))
    listing = first.save_basic(tmp_path / "p.bas")
    tape = first.save_basic(tmp_path / "prog.tap")
    assert listing.read_text().splitlines() == PROGRAM
    assert tape.stat().st_size > 0
    for file in (listing, tape):
        assert Machine(tmp_path / file.suffix[1:], model="PC-1402").load_basic(file).listing() == PROGRAM


def test_load_basic_takes_the_bundled_examples(tmp_path):
    machine = Machine(tmp_path).load_basic("$c1403/examples/pc1403/printer/calendar.bas")
    assert machine.listing()[0].split()[0].isdigit()
    assert machine.path("$examples/pc1403/printer/calendar.bas") == machine.path("$c1403/examples/pc1403/printer/calendar.bas")


def test_host_drive_is_x_alone_and_y_beside_the_ce140f(tmp_path):
    alone = with_program(Machine(tmp_path / "a", host_drive=tmp_path / "x"))
    alone.type('SAVE "X:P.BAS"').run()
    assert (tmp_path / "x" / "P.BAS").is_file()
    both = with_program(Machine(tmp_path / "b", disk_drive="CE-140F", host_drive=tmp_path / "y"))
    both.type('SAVE "Y:P.BAS"').run()
    assert (tmp_path / "y" / "P.BAS").is_file()


def test_floppy_goes_from_one_machine_to_the_next(tmp_path):
    first = with_program(Machine(tmp_path / "a", disk_drive="CE-140F")).floppy(name="Formatted")
    first.floppy_y("$floppies/formatted.floppy.yaml")
    first.type('SAVE "X:P.BAS"').type('SAVE "Y:Q.BAS"').not_expect("ERROR").run()
    disk_x, disk_y = first.floppy_file(), first.floppy_file("floppy-y")
    second = Machine(tmp_path / "b", model="PC-1403", disk_drive="CE-140F").floppy(disk_x).floppy_y(disk_y)
    second.key("basic").type("NEW").key("basic").type('LOAD "X:P.BAS"').not_expect("ERROR")
    assert second.listing() == PROGRAM
    second.key("basic").type("NEW").key("basic").type('LOAD "Y:Q.BAS"').not_expect("ERROR")
    assert second.listing() == PROGRAM
    second.eject("floppy").key("cce").type('LOAD "X:P.BAS"').expect("ERROR").run()


def test_cassette_goes_from_one_machine_to_the_next(tmp_path):
    first = with_program(Machine(tmp_path / "a", printer="CE-126P")).cassette(name="Blank")
    first.type('CSAVE "P"')
    assert first.tape()["cassette"] == "recording"
    tape = first.cassette_file()
    second = Machine(tmp_path / "b", model="PC-1401", printer="CE-126P").cassette(tape)
    assert second.type('CLOAD "P"').not_expect("ERROR").listing() == PROGRAM


def test_power_off_keeps_the_program(tmp_path):
    machine = with_program(Machine(tmp_path))
    assert machine.power(False).lcd == []
    machine.power(True)
    assert "CAL" in machine.indicators
    assert machine.listing() == PROGRAM


def test_machine_code_is_loaded_and_called(tmp_path):
    code = tmp_path / "code.bin"
    code.write_bytes(bytes([0x10, 0xE0, 0x10, 0x02, 0x2A, 0x52, 0x37]))   # LIDP E010, LIA 2A, STD, RTN
    machine = Machine(tmp_path).load(code, address=0xE000)
    assert machine.peek(CPU, "memory", 0xE000, 7) == code.read_bytes()
    machine.type("CALL &E000")
    assert machine.peek(CPU, "memory", 0xE010, 1) == b"\x2a"
    assert "PC" in machine.registers(CPU)


@pytest.mark.parametrize("model, pro, run", [("PC-1421", "basic", "basic"), ("PC-1261", "pro", "run"),
                                             ("PC-1460", "basic", "basic"), ("PC-1475", "basic", "basic"), ("PC-1350J", "mode", "mode")])
def test_listings_of_the_models_with_their_own_basic(tmp_path, model, pro, run):
    lines = ["10 A=6", "20 PRINT 6*7"]
    machine = Machine(tmp_path / "a", model=model, printer="CE-126P")
    machine.key(pro).type(lines[0]).type(lines[1]).key(run)
    assert machine.listing() == lines
    machine.type("LLIST").wait(5)
    assert [row.strip() for row in machine.paper()] == ["10:A=6", "20:PRINT 6*7"]
    for file in (machine.save_basic(tmp_path / "p.bas"), machine.save_basic(tmp_path / "p.tap")):
        loaded = Machine(tmp_path / file.suffix[1:], model=model).load_basic(file)
        assert loaded.listing() == lines
        assert "42." in [row.strip() for row in loaded.type("RUN 20").lcd]


def test_pc1261_mode_moves_the_slide_switch(tmp_path):
    machine = Machine(tmp_path, model="PC-1261")
    assert "PRO" in machine.key("mode").indicators
    assert "RUN" in machine.key("mode").indicators
    assert "RSV" in machine.key("shift mode").indicators


def test_ram_card_goes_from_one_pc1460_to_the_next(tmp_path):
    first = Machine(tmp_path / "a", model="PC-1460", slot_1="RAM card 8 KB", host_drive=tmp_path / "x")
    first.key("basic").type("10 PRINT 5").key("basic").type('SAVE "X:P.BAS"').not_expect("ERROR").run()
    assert (tmp_path / "x" / "P.BAS").is_file()
    second = Machine(tmp_path / "b", model="PC-1460", slot_1=first.card_file())
    assert second.listing() == first.listing() == ["10 PRINT 5"]


@pytest.mark.parametrize("model", ["PC-1350", "PC-1350J"])
def test_pc1350_runs_without_a_card(tmp_path, model):
    machine = Machine(tmp_path, model=model)
    assert "3070." in [row.strip() for row in machine.type("MEM").lcd]


@pytest.mark.parametrize("model", ["PC-1360", "PC-1350", "PC-1350J"])
def test_ram_card_goes_from_one_machine_to_the_next(tmp_path, model):
    first = Machine(tmp_path / "a", model=model, slot_1="RAM card 8 KB")
    first.key("mode").type("10 PRINT 5").key("mode")
    assert first.listing() == ["10 PRINT 5"]
    second = Machine(tmp_path / "b", model=model, slot_1=first.card_file())
    assert second.listing() == ["10 PRINT 5"]
    assert "RUN" in second.indicators


def test_pc1360_takes_the_disk_drive_and_the_host_drive(tmp_path):
    machine = Machine(tmp_path / "a", model="PC-1360", disk_drive="CE-140F", host_drive=tmp_path / "y")
    machine.floppy(name="Formatted").key("mode").type("10 PRINT 5").key("mode")
    machine.type('SAVE "X:P.BAS"').type('SAVE "Y:P.BAS"').not_expect("ERROR").run()
    assert (tmp_path / "y" / "P.BAS").is_file()


def test_pc1475_64_kb_card_is_the_ram_disk(tmp_path):
    machine = Machine(tmp_path, model="PC-1475", slot_2="RAM card 64 KB")
    machine.type('SET MEM "1"').type('INIT "F:"')
    assert "58624." in [row.strip() for row in machine.type("DSKF 3").lcd]


def test_options_the_model_does_not_take(tmp_path):
    with pytest.raises(MachineError, match="takes no disk drive"):
        Machine(tmp_path, model="PC-1401", disk_drive="CE-140F")
    with pytest.raises(MachineError, match="takes no disk drive"):
        Machine(tmp_path, model="PC-1402", host_drive=tmp_path)
    with pytest.raises(MachineError, match="takes no RAM card"):
        Machine(tmp_path, model="PC-1403", slot_1="RAM card 8 KB")
    with pytest.raises(MachineError, match="takes no disk drive"):
        Machine(tmp_path, model="PC-1261", disk_drive="CE-140F")
    with pytest.raises(MachineError, match="one slot"):
        Machine(tmp_path, model="PC-1460", slot_2="RAM card 8 KB")
    with pytest.raises(MachineError, match="no file"):
        Machine(tmp_path, model="PC-1360", slot_1="none.ramcard.yaml")
    with pytest.raises(MachineError, match="none of"):
        Machine(tmp_path, model="PC-1500")
    with pytest.raises(MachineError, match="none of"):
        Machine(tmp_path, printer="CE-150")
    with pytest.raises(ValueError):
        Machine(tmp_path).floppy()


def test_a_floppy_needs_the_disk_drive(tmp_path):
    with pytest.raises(MachineError, match="floppy"):
        Machine(tmp_path).floppy(name="Formatted").run()


def test_unknown_key_is_refused(tmp_path):
    with pytest.raises(MachineError, match="nokey"):
        Machine(tmp_path).key("nokey").run()
