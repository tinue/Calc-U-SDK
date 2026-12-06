"""The kit's own tests. They run on the harness the kit finds ($CALCU, $CALCU_APP_1600 /
$CALCU_APP_1403, or the installed apps), in both cases with the same results."""

pytest_plugins = ["pytester", "calcu_testkit"]
