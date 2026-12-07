"""The pytest plugin: the fixtures `make_machine`, `machine_class`, the path names of pytest.ini and
the run's report (report.py).

    [pytest]
    calcu_product = c1600          # or c1403: the machine make_machine makes
    calcu_paths =
        cards = test-cards
    calcu_report = reports

The project's conftest.py loads it: `pytest_plugins = ["calcu_testkit"]`. The test project root is
pytest's rootdir, the folder of pytest.ini.
"""

from __future__ import annotations

import itertools

import pytest

from . import report, session

PRODUCTS = ("c1600", "c1403")


def pytest_addoption(parser):
    parser.addini("calcu_product", "the machine make_machine makes: c1600 (PC-1500, PC-1500A, PC-1600) "
                  "or c1403 (PC-1403H, PC-1403, PC-1401, PC-1402, PC-1421)", default="c1600")
    parser.addini("calcu_paths", "names for folders: `name = path`, one per line, relative to the root",
                  type="linelist", default=[])
    parser.addini("calcu_report", "a folder for a report of each run, relative to the root; none: no report",
                  default="")
    parser.addini("calcu_report_title", "the report's title; default: the root's folder name", default="")


def pytest_addhooks(pluginmanager):
    pluginmanager.add_hookspecs(report.Hooks)


def pytest_configure(config):
    product = config.getini("calcu_product").strip()
    if product not in PRODUCTS:
        raise pytest.UsageError(f"calcu_product: `{product}` is none of {', '.join(PRODUCTS)}")
    folder = config.getini("calcu_report")
    if not folder or hasattr(config, "workerinput"):   # the workers' results reach the controller
        return
    title = config.getini("calcu_report_title") or config.rootpath.name
    config.pluginmanager.register(report.Reporter(title, config.rootpath / folder), "calcu_report")


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    # The machines started since the last report go with this one: the report's user properties
    # reach the controller of an xdist run too.
    while session.STARTED:
        item.user_properties.append((report.ABOUT_PROPERTY, session.STARTED.pop(0)))
    yield


def _path_names(config) -> dict[str, str]:
    names = {}
    for line in config.getini("calcu_paths"):
        name, equals, folder = line.partition("=")
        if not equals or not name.strip() or not folder.strip():
            raise pytest.UsageError(f"calcu_paths: `{line}` is not `name = path`")
        names[name.strip()] = folder.strip()
    return names


def path_names(config) -> dict[str, str]:
    """The names of pytest.ini's calcu_paths, for a machine made outside make_machine (for example in
    a session-scoped fixture): Machine(workdir, project=config.rootpath, paths=path_names(config))."""
    return _path_names(config)


@pytest.fixture
def machine_class(request):
    """The class make_machine makes: the Machine of the product of pytest.ini's calcu_product. A suite
    overrides this fixture in its conftest.py with a subclass that has the suite's own steps."""
    if request.config.getini("calcu_product").strip() == "c1403":
        from .pc1403 import Machine
    else:
        from .pc1600 import Machine
    return Machine


@pytest.fixture
def make_machine(request, tmp_path, machine_class):
    """make_machine(**options) -> a machine_class in a work folder of its own under tmp_path."""
    root = request.config.rootpath
    names = _path_names(request.config)
    count = itertools.count()
    made: list = []

    def make(**options):
        machine = machine_class(tmp_path / f"machine-{next(count)}", project=root, paths=names, **options)
        made.append(machine)
        return machine

    yield make
    for machine in made:
        machine.close()
