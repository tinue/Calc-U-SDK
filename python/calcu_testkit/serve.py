"""A small client of the harness's `serve` over a pipe (Calc-U docs/formats/harness.md).

    from calcu_testkit.harness import find_harness
    from calcu_testkit.serve import Calcu
    with Calcu(find_harness("c1600")) as c:
        c.send("wait 2s")
        print(c.send("display-text")["result"]["rows"])

Each send() writes one command line and reads its one reply. With json=True (the default) the
reply is the JSON object of --json, with the keys "done", "result" and "reason"; with json=False
(a calcu program only: an app's --serve replies in JSON) it is a dict with "done", "lines" (the
result lines) and "reason". A refused command raises Refused unless check=False. With a timeout
(seconds of wall clock, for the whole reply), a reply that does not come in time ends the program
and raises TimeoutError. Standard library only.
"""

from __future__ import annotations

import json
import queue
import subprocess
import threading
from pathlib import Path
from typing import Any, Optional, Sequence, Union

from .harness import Harness


class Refused(Exception):
    """A command was refused; the reason is the message."""


class Calcu:
    def __init__(self, harness: Union[Harness, str, Path], product: Optional[str] = None,
                 options: Sequence[str] = (), json: bool = True, cwd: Optional[str] = None,
                 timeout: Optional[float] = None):
        """harness: a Harness (find_harness()), or the path of a calcu program with product."""
        if not isinstance(harness, Harness):
            if not product:
                raise ValueError("a calcu program needs the product")
            harness = Harness(product, Path(harness), app=False)
        self.harness = harness
        self._json = json
        self._timeout = timeout
        self._lines: "queue.Queue[str]" = queue.Queue()
        self._proc = subprocess.Popen(harness.argv(options, json), stdin=subprocess.PIPE,
                                      stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                                      encoding="utf-8", bufsize=1, cwd=cwd)
        threading.Thread(target=self._read, daemon=True).start()

    def _read(self) -> None:
        assert self._proc.stdout
        for line in self._proc.stdout:
            self._lines.put(line)
        self._lines.put("")   # the end of the output

    def _line(self, timeout: Optional[float]) -> str:
        try:
            return self._lines.get(timeout=timeout)
        except queue.Empty:
            self._proc.kill()
            raise TimeoutError("no reply from the harness within %g s" % timeout) from None

    def send(self, line: str, check: bool = True, timeout: Optional[float] = None) -> dict[str, Any]:
        """One command and its reply; timeout overrides the one of the constructor."""
        if "\n" in line:
            raise ValueError("a command is one line")
        assert self._proc.stdin and self._proc.stdout
        try:
            self._proc.stdin.write(line + "\n")
            self._proc.stdin.flush()
        except (BrokenPipeError, OSError):
            pass   # the end of its output says why
        timeout = self._timeout if timeout is None else timeout
        first = self._line(timeout)
        if not first:
            self._proc.wait()
            err = self._proc.stderr.read() if self._proc.stderr else ""
            raise RuntimeError(f"the harness ended ({self.harness}): " + err.strip())
        if self._json:
            reply = json.loads(first)
        else:
            reply = self._plain(first.rstrip("\n"), timeout)
        if check and not reply["done"]:
            raise Refused(reply["reason"])
        return reply

    def _plain(self, first: str, timeout: Optional[float]) -> dict[str, Any]:
        if first.startswith("refused: "):
            return {"done": False, "lines": [], "reason": first[len("refused: "):]}
        lines: list[str] = []
        if first.startswith("done "):
            n = int(first[len("done "):])
            lines = [self._line(timeout).rstrip("\n") for _ in range(n)]
        return {"done": True, "lines": lines, "reason": None}

    def close(self) -> int:
        """Sends quit and waits for the end; returns the exit status."""
        if self._proc.poll() is None:
            try:
                assert self._proc.stdin
                self._proc.stdin.write("quit\n")
                self._proc.stdin.close()
            except (BrokenPipeError, OSError):
                pass
        status = self._proc.wait()
        for f in (self._proc.stdout, self._proc.stderr):
            if f:
                f.close()
        return status

    def __enter__(self) -> "Calcu":
        return self

    def __exit__(self, *exc: object) -> None:
        self.close()
