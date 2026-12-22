; {{name}}.asm -- a PC-1401 machine-code program (SC61860, cuasm).
;
; F5 assembles it, sets up a PC-1401 with &3800-&3FFF kept free of BASIC,
; loads it at &3800 and stops at START. An edit saved goes into the running
; machine in place; Restart (Cmd+Shift+F5 / Ctrl+Shift+F5) starts it again.
;
; It shows HELLO, WORLD! with the ROM's display routine until a key is
; pressed on the calculator, then returns to BASIC.
;
; For the PC-1402, which has the same ROM, change two lines:
;   .machine pc1402
;   .org     0x2000
;
; The ROM's names come from PC1401.inc (Calc-U-SDK, machines/pc1401/include):
; the routines, the system RAM and the CPU's internal RAM. Take every ROM or
; RAM name from there rather than defining it here.
;
; cuasm has PC1401.inc built in. In a terminal,
;   cuasm --debug {{name}}.asm
; writes {{name}}.bin and its debug info {{name}}.dbg.json for the debugger.
; For a real PC-1401, sde put {{name}}.asm sends it as a tape: CLOAD M loads
; it, then CALL &3800 runs it.
;
; .entry names the start: Calc-U-1600 starts the program there. A tape has no
; run address, so there it is only for sde's "CALL &3800" hint. .usage is the
; line a tool shows after loading; {START} is the label's address in hex.

          .cpu     sc61860
          .machine pc1401
          .include "PC1401.inc"

          .org     0x3800
          .entry   START
          .usage   "CALL &{START}"

START:    lp   XREG          ; the text buffer, internal RAM 10-1F: 16 spaces
          lii  15
          lia  0x20
          film
          lidp TEXT          ; the text at its left end
          lp   XREG
          lii  TEXTEND-TEXT-1
          mvwd
          lp   M             ; the cursor's place in the buffer: none
          lia  0
          exam
          call PRINT_DISP    ; show internal RAM 10-1F on the LCD
          call INP_KEY       ; wait for a key, the display on
          rtn

TEXT:     .db  "HELLO, WORLD!"
TEXTEND:
