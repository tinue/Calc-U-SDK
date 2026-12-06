def test_average(make_machine):
    machine = make_machine().load_basic("$programs/average.bas")
    machine.type("RUN").expect("VALUE=?")
    for value in (3, 4, 8):
        machine.type(str(value)).expect("VALUE=?")
    assert machine.type("-1").lcd == ["AVERAGE=5."]


def test_saved_on_the_host_drive(make_machine, tmp_path):
    machine = make_machine(host_drive=tmp_path / "disk").load_basic("$programs/average.bas")
    machine.type('SAVE "X:AVERAGE.BAS"').not_expect("ERROR").run()
    assert (tmp_path / "disk" / "AVERAGE.BAS").is_file()
    other = make_machine(model="PC-1403", host_drive=tmp_path / "disk")
    other.type('LOAD "X:AVERAGE.BAS"').not_expect("ERROR")
    assert other.listing() == machine.listing()


def test_machine_code(make_machine, tmp_path):
    code = tmp_path / "store.bin"
    code.write_bytes(bytes([0x10, 0xE0, 0x10, 0x02, 0x2A, 0x52, 0x37]))   # LIDP E010, LIA 2A, STD, RTN
    machine = make_machine().load(code, address=0xE000).type("CALL &E000")
    assert machine.peek("SC61860", "memory", 0xE010, 1) == b"\x2a"
