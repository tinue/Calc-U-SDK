# Fixtures

`c-demo/` is a small C program for the PC-1600 with a case of each thing the debugger shows of C: structs, unions, bit
fields, pointers, static locals, two static functions of one name, recursion, arguments in registers and on the stack.
`debug/` holds what SDCC 4.6.0 wrote for it, for `tools/check c`, which needs no SDCC.

To renew `debug/` after a change of the program: build it once as the extension does (the `shipping` variant: `make`'s
commands with `--debug --i-code-in-asm --fverbose-asm`), then copy `DEMO.ihx`, `DEMO.cdb`, `DEMO.noi` (its `DEF` lines
only: the others hold paths) and the two `.asm` files. `tools/c-debugging/emulator-test.js` debugs the same program in
the emulator.

`modules/` holds sources that only name memory modules (`<machine>-*.asm`). `tools/check` assembles them with the
machine's includes, so a pinned cuasm that lacks a module the SDK offers fails the check.
