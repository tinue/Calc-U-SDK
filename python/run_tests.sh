#!/bin/sh
# The test kit's own tests and the guide's example projects (docs/testkit/), in parallel, on the
# harness the kit finds: $CALCU, $CALCU_APP_1600 / $CALCU_APP_1403, or the installed apps.
# Extra arguments go to every pytest run (e.g. -q, -x).
set -e
cd "$(dirname "$0")"
uv run pytest -n auto "$@"
uv run pytest -n auto "$@" ../docs/testkit/example
uv run pytest -n auto "$@" ../docs/testkit/example-pc1403
