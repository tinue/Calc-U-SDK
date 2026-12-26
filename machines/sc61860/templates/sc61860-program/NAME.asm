; {{name}}.asm -- a machine-code program for the PC-12xx, 13xx and 14xx models with the SC61860 (cuasm).
;
; F5 assembles it, sets up the machine with 2 KB from PROG_START kept free of
; BASIC, loads it there and stops at START. An edit saved goes into the running
; machine in place; Restart (Cmd+Shift+F5 / Ctrl+Shift+F5) starts it again.
;
; It shows HELLO, WORLD! with the ROM's display routine until a key is
; pressed on the calculator, then returns to BASIC.
;
; For another model, change the .machine line only:
;   pc1403h pc1403 pc1401 pc1402 pc1421 pc1460 pc1360 pc1475 pc1350 pc1261
; pc1350 is the PC-1350J too. A RAM card goes into a line below .machine, such
; as  .mem1 card8k  (PC-1350, PC-1360, PC-1460, PC-1475): the start address
; follows it. The PC-1360 and PC-1475 take a second card with .mem2.
;
; SC61860.inc (Calc-U-SDK, machines/sc61860/include) has PROG_START, TEXT_COLS
; and the macros clear_screen, show_text and wait_key for each model. It also
; includes the ROM names of the model, PC1403.inc for the PC-1403H: take every
; ROM or RAM name from there rather than defining it here. A program that uses
; those runs on the models that have them.
;
; cuasm has the includes built in. In a terminal,
;   cuasm --debug {{name}}.asm
; writes {{name}}.bin and its debug info {{name}}.dbg.json for the debugger.
; For a real machine, sde put {{name}}.asm sends it as a tape: CLOAD M loads
; it, and the CALL that sde names runs it.
;
; .entry names the start: Calc-U-1600 starts the program there. A tape has no
; run address, so there it is only for sde's hint. .usage is the line a tool
; shows after loading; {START} is the label's address in hex.

          .cpu     sc61860
          .machine {{machine}}
          .include "SC61860.inc"

          .org     PROG_START
          .entry   START
          .usage   "CALL &{START}"

START:    clear_screen
          show_text TEXT, TEXTEND-TEXT   ; at most TEXT_COLS characters
          wait_key
          rtn                ; back to BASIC

TEXT:     .db  "HELLO, WORLD!"
TEXTEND:
