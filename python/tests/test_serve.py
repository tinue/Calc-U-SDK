"""The pipe client (serve.py) and finding the harness (harness.py)."""

import sys
from pathlib import Path

import pytest

from calcu_testkit import harness as harness_module
from calcu_testkit.harness import APP_ENV, Harness, HarnessNotFound, find_harness, protocol_problem, source_tree
from calcu_testkit.serve import Calcu, Refused


@pytest.fixture
def harness():
    return find_harness("c1600")


def test_send_gives_the_json_replies(harness):
    with Calcu(harness) as c:
        assert c.send("ticks")["result"]["ticks"] > 0
        waited = c.send("wait 1ms")["result"]
        assert waited["seconds"] >= 0.001
        lcd = c.send("display-text")["result"]
        assert lcd["on"] is True and lcd["rows"]
        with pytest.raises(Refused, match="unknown command"):
            c.send("no-such-command")
        assert c.send("state notices", check=False)["done"]
        assert c.send("about")["result"]["productWord"] == "c1600"


def test_plain_replies_from_calcu_only(harness):
    if harness.app:
        with pytest.raises(ValueError, match="JSON only"):
            Calcu(harness, json=False)
        return
    with Calcu(harness, json=False) as c:
        reply = c.send("ticks")
        assert [line.split(":")[0] for line in reply["lines"]] == ["ticks", "seconds"]
        assert c.send("key-down 1")["lines"] == []
        assert c.send("no-such-command", check=False)["done"] is False


def test_a_late_reply_ends_the_program(harness):
    c = Calcu(harness, timeout=1e-6)
    with pytest.raises(TimeoutError):
        c.send("wait 10s")
    c.close()


def test_a_line_break_is_refused(harness):
    with Calcu(harness) as c, pytest.raises(ValueError):
        c.send("ticks\nticks")


# Finding the harness, on folders of the test's own.


@pytest.fixture
def nothing_installed(monkeypatch, tmp_path):
    for name in ("CALCU", *APP_ENV.values()):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setattr(Path, "home", lambda: tmp_path / "home")
    monkeypatch.setattr("calcu_testkit.harness.installed_apps", lambda app: [tmp_path / "none" / app])
    monkeypatch.setattr(harness_module, "_MOUNTS", {})


def program(path: Path) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("")
    return path


def test_calcu_comes_first(nothing_installed, monkeypatch, tmp_path):
    calcu = program(tmp_path / "build" / "library" / "harness" / "cli" / "calcu")
    monkeypatch.setenv("CALCU", str(calcu))
    monkeypatch.setenv("CALCU_APP_1600", str(program(tmp_path / "app" / "Calc-U-1600")))
    found = find_harness("c1600")
    assert found == Harness("c1600", calcu, app=False)
    assert found.argv(["--save-folder", "s"]) == [str(calcu), "--product", "c1600", "--save-folder", "s",
                                                  "--json", "serve"]
    assert found.layout() is None   # no build tree around it
    (tmp_path / "build" / "CMakeCache.txt").write_text(f"CMAKE_HOME_DIRECTORY:INTERNAL={tmp_path / 'src'}\n")
    assert source_tree(calcu) == tmp_path / "src"
    layout = found.layout()
    assert layout.root == tmp_path / "src" / "products" / "calc-u-1600"
    assert layout.roms == layout.root / "roms" and layout.examples == layout.root / "examples"
    assert layout.floppies == tmp_path / "src" / "library" / "media" / "floppies"
    monkeypatch.setenv("CALCU", str(tmp_path / "absent"))
    with pytest.raises(HarnessNotFound, match="CALCU="):
        find_harness("c1600")


def test_an_app_given_by_its_bundle(nothing_installed, monkeypatch, tmp_path):
    bundle = tmp_path / "Calc-U-1403.app"
    exe = program(bundle / "Contents" / "MacOS" / "Calc-U-1403")
    monkeypatch.setenv("CALCU_APP_1403", str(bundle))
    found = find_harness("c1403")
    assert found == Harness("c1403", exe, app=True)
    assert found.argv(["--clock", "host"]) == [str(exe), "--serve", "--clock", "host"]
    layout = found.layout()
    assert layout.root == layout.roms == bundle / "Contents" / "Resources"
    assert layout.floppies == layout.root / "floppies" and layout.cassettes == layout.root / "cassettes"
    with pytest.raises(HarnessNotFound, match="CALCU_APP_1600"):
        find_harness("c1600")


@pytest.mark.parametrize("given, data", [
    ("Calc-U-1600/Calc-U-1600.exe", "Calc-U-1600/resources"),
    ("usr/bin/Calc-U-1600", "usr/share/calc-u-1600"),
    ("bin/Calc-U-1600-1.0.0-x86_64.AppImage", None),   # not a program: it cannot be mounted
])
def test_the_data_folder_of_an_app(nothing_installed, monkeypatch, tmp_path, given, data):
    monkeypatch.setenv("CALCU_APP_1600", str(program(tmp_path / given)))
    layout = find_harness("c1600").layout()
    assert (layout.root if layout else None) == (tmp_path / data if data else None)


def appimage(path: Path, script: str) -> Path:
    """A stand-in for an AppImage: a shell script answering its runtime's --appimage-mount."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("#!/bin/sh\n" + script)
    path.chmod(0o755)
    return path


def test_an_appimage_is_mounted_for_its_files(nothing_installed, monkeypatch, tmp_path):
    inside = tmp_path / "mount"
    (inside / "usr" / "share" / "calc-u-1600").mkdir(parents=True)
    runs = tmp_path / "runs"
    image = appimage(tmp_path / "bin" / "Calc-U-1600-x86_64.AppImage",
                     f'[ "$1" = --appimage-mount ] || exit 2\necho run >> {runs}\n'
                     f'echo {inside}\nexec sleep 600\n')
    monkeypatch.setenv("CALCU_APP_1600", str(image))
    found = find_harness("c1600")
    layout = found.layout()
    assert layout.root == layout.roms == inside / "usr" / "share" / "calc-u-1600"
    assert layout.floppies == layout.root / "floppies"
    assert found.layout() == layout and runs.read_text() == "run\n"   # mounted once
    assert found.layout_problem() is None
    mounted = harness_module._MOUNTS[image.resolve()]
    harness_module._unmount(mounted.runtime)
    assert mounted.runtime.poll() is not None


def test_an_appimage_that_cannot_be_mounted(nothing_installed, monkeypatch, tmp_path):
    image = appimage(tmp_path / "Calc-U-1600.AppImage", "echo 'fuse: device not found' >&2\nexit 1\n")
    monkeypatch.setenv("CALCU_APP_1600", str(image))
    found = find_harness("c1600")
    assert found.layout() is None
    assert found.layout_problem() == f"{image.resolve()} --appimage-mount: fuse: device not found"


def test_the_installed_app(nothing_installed, monkeypatch, tmp_path):
    with pytest.raises(HarnessNotFound, match="install Calc-U-1600"):
        find_harness("c1600")
    exe = program(tmp_path / "Applications" / "Calc-U-1600")
    monkeypatch.setattr("calcu_testkit.harness.installed_apps", lambda app: [tmp_path / "none", exe])
    assert find_harness("c1600") == Harness("c1600", exe, app=True)
    with pytest.raises(HarnessNotFound, match="no test kit"):
        find_harness("c59")


def test_installed_apps_on_this_platform(tmp_path, monkeypatch):
    from calcu_testkit.harness import installed_apps

    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    if sys.platform == "darwin":
        assert installed_apps("Calc-U-1600")[0] == Path("/Applications/Calc-U-1600.app/Contents/MacOS/Calc-U-1600")
    elif sys.platform != "win32":
        image = program(tmp_path / "Applications" / "Calc-U-1600-1.0.0-x86_64.AppImage")
        monkeypatch.setenv("PATH", "")
        assert installed_apps("Calc-U-1600") == [image]


def bundle(folder: Path, app: str, version: str) -> Path:
    """A macOS bundle of `app` with its version in Info.plist; its program."""
    import plistlib

    exe = program(folder / f"{app}.app" / "Contents" / "MacOS" / app)
    with (folder / f"{app}.app" / "Contents" / "Info.plist").open("wb") as f:
        plistlib.dump({"CFBundleShortVersionString": version}, f)
    return exe


def test_an_app_older_than_serve_is_passed_over(nothing_installed, monkeypatch, tmp_path):
    old = bundle(tmp_path / "Applications", "Calc-U-1403", "0.1.0")
    new = bundle(tmp_path / "home" / "Applications", "Calc-U-1403", "0.2.0")
    monkeypatch.setattr("calcu_testkit.harness.installed_apps", lambda app: [old, new])
    assert find_harness("c1403") == Harness("c1403", new, app=True)
    monkeypatch.setattr("calcu_testkit.harness.installed_apps", lambda app: [old])
    with pytest.raises(HarnessNotFound, match=r"Calc-U-1403 0\.1\.0 .* older than 0\.2\.0"):
        find_harness("c1403")
    monkeypatch.setenv("CALCU_APP_1403", str(old.parents[2]))
    with pytest.raises(HarnessNotFound, match=r"CALCU_APP_1403: Calc-U-1403 0\.1\.0"):
        find_harness("c1403")


def test_a_harness_that_did_not_answer_fails_at_once(nothing_installed, monkeypatch, tmp_path):
    from calcu_testkit import session
    from calcu_testkit.pc1403 import Machine

    monkeypatch.setenv("CALCU_APP_1403", str(program(tmp_path / "app" / "Calc-U-1403")))
    monkeypatch.setitem(session._SILENT, str(find_harness("c1403")), "silent before")
    with pytest.raises(session.MachineError, match="silent before"):
        Machine(tmp_path / "m").run()


@pytest.mark.parametrize("version, update", [
    ("1.2", None), ("1.3", None), ("1.10", None),
    ("1.1", "update Calc-U"), ("0.9", "update Calc-U"), (None, "update Calc-U"),
    ("2.0", "update the Calc-U SDK's test kit"),
])
def test_the_protocol_version_names_the_side_to_update(version, update):
    about = {"product": "Calc-U-1600", "version": "1.0.0", "harnessVersion": version}
    problem = protocol_problem(about, needed="1.2")
    assert problem is None if update is None else problem.endswith(update)


def test_a_harness_of_another_protocol_is_refused(monkeypatch, tmp_path):
    from calcu_testkit import session
    from calcu_testkit.pc1600 import Machine

    monkeypatch.setattr(session, "protocol_problem", lambda about: protocol_problem(about, needed="99.0"))
    with pytest.raises(session.MachineError, match=r"the test kit needs 99\.0: update Calc-U"):
        Machine(tmp_path / "m").run()
