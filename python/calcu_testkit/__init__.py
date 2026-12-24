"""calcu-testkit: pytest tests for programs of Sharp pocket computers, on the Calc-U emulators.

A test project's conftest.py loads the plugin:

    pytest_plugins = ["calcu_testkit"]

and a test makes machines with the fixture `make_machine`:

    def test_hello(make_machine):
        assert "= 42" in make_machine().type('PRINT "=";6*7').lcd

The machines: calcu_testkit.pc1600.Machine (PC-1500, PC-1500A, PC-1600) and
calcu_testkit.pc1403.Machine (PC-1403H, PC-1403, PC-1401, PC-1402, PC-1360, PC-1421, PC-1261,
PC-1460, PC-1350). The guide is
docs/testkit/manual.md of Calc-U-SDK.
"""

from .harness import Harness, HarnessNotFound, find_harness
# The plugin's hooks and fixtures: pytest finds them in the module pytest_plugins names.
from .plugin import (machine_class, make_machine, path_names, pytest_addhooks, pytest_addoption,
                     pytest_configure, pytest_runtest_makereport)  # noqa: F401
from .session import MachineError, Session

__all__ = ["Harness", "HarnessNotFound", "MachineError", "Session", "find_harness", "machine_class",
           "make_machine", "path_names"]
