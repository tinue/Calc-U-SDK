; {{name}}.asm -- a PC-1350 machine-code program (SC61860, cuasm).
;
; F5 assembles it, sets up a PC-1350 without a RAM card and with
; &6030-&682F kept free of BASIC, loads it at &6030 and stops at START. An
; edit saved goes into the running machine in place; Restart (Cmd+Shift+F5 /
; Ctrl+Shift+F5) starts it again.
;
; It shows HELLO, WORLD! in the first of the four rows with the ROM's display
; routines until a key is pressed on the calculator, then returns to BASIC.
;
; With a RAM card, name it and change the address, for 8 KB:
;   .mem1    card8k
;   .org     0x4030
; (&2030 with 16 KB.) It runs on the PC-1350J too: .machine pc1350 is for both.
; For ROM version 0 (PEEK &FFF0 is 206), include PC1350-V0.inc instead.
;
; The ROM's names come from PC1350.inc (Calc-U-SDK, machines/pc1350/include):
; the routines, the system RAM and the CPU's internal RAM. Take every ROM or
; RAM name from there rather than defining it here.
;
; cuasm has PC1350.inc built in. In a terminal,
;   cuasm --debug {{name}}.asm
; writes {{name}}.bin and its debug info {{name}}.dbg.json for the debugger.
; For a real PC-1350, sde put {{name}}.asm sends it as a tape: CLOAD M loads
; it, then CALL &6030 runs it.
;
; .entry names the start: Calc-U-1600 starts the program there. A tape has no
; run address, so there it is only for sde's "CALL &6030" hint. .usage is the
; line a tool shows after loading; {START} is the label's address in hex.

          .cpu     sc61860
          .machine pc1350
          .include "PC1350.inc"

          .org     0x6030
          .entry   START
          .usage   "CALL &{START}"

START:    call TEXT_BLANK    ; the ROM's copy of the screen, 4 rows of 24: spaces
          lp   XREG          ; the text into internal RAM 10-1C
          lidp TEXT
          lii  TEXTEND-TEXT-1
          mvwd
          lp   XREG          ; and to the start of the first row
          lidp DISP_BUF
          lii  TEXTEND-TEXT-1
          exwd
          lia  4             ; all rows
          call DISP_BUFFER   ; show the copy on the LCD
          call WAIT_KEY_DISP ; wait for a key, the display on
          rtn

TEXT:     .db  "HELLO, WORLD!"
TEXTEND:
