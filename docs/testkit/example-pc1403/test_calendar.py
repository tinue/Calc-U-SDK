import calendar

import pytest

PROGRAMS = {"PC-1403H": "$examples/pc1403/printer/calendar.bas", "PC-1401": "$examples/pc1401/printer/calendar-1401.bas"}
DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]


def printed(year: int) -> list[str]:
    """The calendar as the program prints it: per month its name, then a row per weekday."""
    lines = [f"Calendar {year}", ""]
    for month in range(1, 13):
        first, days = calendar.monthrange(year, month)          # weekday of the 1st, Monday 0
        lines.append(f"{calendar.month_name[month]} {year}")
        for weekday, name in enumerate(DAYS):
            start = 1 + (weekday - first) % 7
            pad = "   " if weekday < first else ""
            lines.append(name + pad + "".join(f"{day:>3}" for day in range(start, days + 1, 7)))
        lines.append("")
    return lines


@pytest.mark.parametrize("model", PROGRAMS)
@pytest.mark.parametrize("year", [1900, 2000, 2026])
def test_calendar(make_machine, model, year):
    machine = make_machine(model=model, printer="CE-126P").load_basic(PROGRAMS[model])
    upper = model == "PC-1401"                                     # no lower case
    machine.type("RUN").expect("YEAR CALENDAR" if upper else "Year calendar")   # the title waits
    machine.key("enter").expect("YEAR=?" if upper else "Year=?")
    machine.type(str(year)).wait_finished()
    paper = machine.paper()
    if upper:
        assert paper == [line.upper() for line in printed(year)]
    else:
        assert paper == printed(year)
