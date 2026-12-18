"""Tests of the pytest plugin, on small suites of their own (pytester), the run report (report.py)
switched on through it among them. The suites load the plugin as a user's does: no pythonpath."""

import pytest

from calcu_testkit.report import LATEST


def test_suite_with_a_machine_class_and_path_names(pytester):
    pytester.makeini("""
        [pytest]
        calcu_paths =
            programs = progs
    """)
    pytester.makeconftest("""
        import pytest
        from calcu_testkit.pc1600 import Machine

        pytest_plugins = ["calcu_testkit"]

        class MyMachine(Machine):
            def new0(self):
                return self.key("cl").type("NEW0")

        @pytest.fixture
        def machine_class():
            return MyMachine
    """)
    (pytester.path / "progs").mkdir()
    (pytester.path / "progs" / "p.bas").write_text("10 PRINT 1\n")
    pytester.makepyfile("""
        from calcu_testkit import path_names

        def test_own_class_and_names(make_machine, request):
            machine = make_machine(model="PC-1500A").new0().load_basic("$programs/p.bas")
            assert machine.listing() == ["10 PRINT 1"]
            assert machine.path("x") == request.config.rootpath / "x"
            assert path_names(request.config) == {"programs": "progs"}
    """)
    pytester.runpytest("-p", "no:cacheprovider").assert_outcomes(passed=1)


def test_calcu_product_chooses_the_machine(pytester):
    pytester.makeini("""
        [pytest]
        calcu_product = c1403
    """)
    pytester.makeconftest('pytest_plugins = ["calcu_testkit"]')
    pytester.makepyfile("""
        from calcu_testkit.pc1403 import Machine

        def test_a_pc1403(make_machine, machine_class):
            assert machine_class is Machine
            assert make_machine(model="PC-1401").lcd == [">"]
    """)
    pytester.runpytest("-p", "no:cacheprovider").assert_outcomes(passed=1)


def test_a_wrong_product_is_a_usage_error(pytester):
    pytester.makeini("""
        [pytest]
        calcu_product = c59
    """)
    pytester.makeconftest('pytest_plugins = ["calcu_testkit"]')
    pytester.makepyfile("def test_x():\n    pass\n")
    result = pytester.runpytest("-p", "no:cacheprovider")
    result.stderr.fnmatch_lines(["*calcu_product*c59*"])


def test_a_wrong_path_name_line_is_a_usage_error(pytester):
    pytester.makeini("""
        [pytest]
        calcu_paths =
            no equals sign
    """)
    pytester.makeconftest('pytest_plugins = ["calcu_testkit"]')
    pytester.makepyfile("def test_x(make_machine):\n    make_machine()\n")
    result = pytester.runpytest("-p", "no:cacheprovider")
    result.stdout.fnmatch_lines(["*calcu_paths*not `name = path`*"])


def test_report_switched_on_with_facts_of_the_project(pytester):
    pytester.makeini("""
        [pytest]
        calcu_report = reports
        calcu_report_title = My suite
    """)
    pytester.makeconftest("""
        pytest_plugins = ["calcu_testkit"]

        def pytest_calcu_report_facts(config):
            return {"Program": "p.bin 1234"}
    """)
    pytester.makepyfile(test_a="def test_ok():\n    pass\n\ndef test_bad():\n    assert 1 == 2\n")
    result = pytester.runpytest("-p", "no:cacheprovider")
    result.assert_outcomes(passed=1, failed=1)
    result.stdout.fnmatch_lines(["report: *.md, **FAILED**, complete"])
    text = (pytester.path / "reports" / LATEST).read_text()
    assert text.startswith("# My suite\n")
    assert "| Program | `p.bin 1234` |" in text
    assert "| Calc-U | `no machine ran` |" in text
    assert "| `test_a.py` | 1 | 1 | 0 | 0 |" in text
    assert "- `test_a.py::test_bad`: assert 1 == 2" in text


@pytest.mark.parametrize("args, scope", [
    (["-n", "2"], "complete"),
    (["--continue-on-collection-errors"], "complete"),
    ([], "PARTIAL: aborted, exit code 2"),
])
def test_report_names_files_that_yield_no_tests(pytester, args, scope):
    pytester.makeini("""
        [pytest]
        calcu_report = reports
    """)
    pytester.makeconftest('pytest_plugins = ["calcu_testkit"]')
    pytester.makepyfile(
        test_good="def test_ok():\n    pass\n",
        test_import="import no_such_module\n\ndef test_never_runs():\n    pass\n",
        test_syntax="def test_never_runs(:\n",
        test_raises="raise ValueError('wrong')\n",
        test_skips="import pytest\npytest.importorskip('no_such_module')\n",
    )
    assert pytester.runpytest("-p", "no:cacheprovider", *args).ret != 0
    text = (pytester.path / "reports" / LATEST).read_text()
    assert f"**FAILED**, {scope}\n" in text
    for name in ("import", "syntax", "raises"):
        assert f"| `test_{name}.py` | 0 | 0 | 1 | 0 |" in text
    assert "| `test_skips.py` | 0 | 0 | 0 | 1 |" in text
    assert "- `test_import.py`: ModuleNotFoundError: No module named 'no_such_module'" in text
    assert "- `test_syntax.py`: SyntaxError: " in text
    assert "- `test_raises.py`: ValueError: wrong" in text


def test_report_names_what_the_machines_ran_on(pytester):
    pytester.makeini("""
        [pytest]
        calcu_report = reports
    """)
    pytester.makeconftest('pytest_plugins = ["calcu_testkit"]')
    pytester.makepyfile("""
        from calcu_testkit.pc1403 import Machine

        def test_two_products(make_machine, tmp_path):
            assert make_machine(model="PC-1600").lcd
            assert Machine(tmp_path / "m", model="PC-1401").lcd == [">"]
    """)
    pytester.runpytest("-p", "no:cacheprovider").assert_outcomes(passed=1)
    text = (pytester.path / "reports" / LATEST).read_text()
    for fact in ("| Calc-U-1600 | `", "| Calc-U-1600 harness | `", "| Calc-U-1403 | `",
                 "| ROM PC1600-P0-B0-new.bin | `", "| ROM PC1401-CPU.bin | `"):
        assert fact in text


def test_no_report_without_the_setting(pytester):
    pytester.makeconftest('pytest_plugins = ["calcu_testkit"]')
    pytester.makepyfile("def test_ok():\n    pass\n")
    pytester.runpytest("-p", "no:cacheprovider").assert_outcomes(passed=1)
    assert not (pytester.path / "reports").exists()
