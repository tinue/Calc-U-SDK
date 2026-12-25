; {{name}}.asm -- a PC-1261 machine-code program (SC61860, cuasm).
;
; F5 assembles it, sets up a PC-1261 with &4080-&487F kept free of BASIC,
; loads it at &4080 and stops at START. An edit saved goes into the running
; machine in place; Restart (Cmd+Shift+F5 / Ctrl+Shift+F5) starts it again.
;
; It shows HELLO, WORLD! in the first of the two lines with the ROM's display
; routine until a key is pressed on the calculator, then returns to BASIC.
;
; The ROM's names come from PC1261.inc (Calc-U-SDK, machines/pc1261/include):
; the routines, the system RAM and the CPU's internal RAM. Take every ROM or
; RAM name from there rather than defining it here.
;
; cuasm has PC1261.inc built in. In a terminal,
;   cuasm --debug {{name}}.asm
; writes {{name}}.bin and its debug info {{name}}.dbg.json for the debugger.
; For a real PC-1261, sde put {{name}}.asm sends it as a tape: CLOAD M loads
; it, then CALL &4080 runs it.
;
; .entry names the start: Calc-U-1600 starts the program there. A tape has no
; run address, so there it is only for sde's "CALL &4080" hint. .usage is the
; line a tool shows after loading; {START} is the label's address in hex.

          .cpu     sc61860
          .machine pc1261
          .include "PC1261.inc"

          .org     0x4080
          .entry   START
          .usage   "CALL &{START}"

START:    call DISP_BLANK    ; both lines of the display buffer: spaces
          lp   XREG          ; the text into internal RAM 10-1C
          lidp TEXT
          lii  TEXTEND-TEXT-1
          mvwd
          lp   XREG          ; and to the start of line 1
          lidp DISP_BUF
          lii  TEXTEND-TEXT-1
          exwd
          lp   M             ; the cursor's place in the buffer: none
          lia  0
          exam
          call PRINT_DISP    ; show the display buffer on the LCD
          call INP_KEY       ; wait for a key, the display on
          rtn

TEXT:     .db  "HELLO, WORLD!"
TEXTEND:
