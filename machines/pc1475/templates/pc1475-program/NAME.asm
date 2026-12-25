; {{name}}.asm -- a PC-1475 machine-code program (SC61860, cuasm).
;
; F5 assembles it, sets up a PC-1475 with a 32 KB RAM card in slot 1 and
; &8030-&882F kept free of BASIC, loads it at &8030 and stops at START. An
; edit saved goes into the running machine in place; Restart (Cmd+Shift+F5 /
; Ctrl+Shift+F5) starts it again.
;
; It shows HELLO, WORLD! in the first of the two rows with the ROM's display
; routines until a key is pressed on the calculator, then returns to BASIC.
;
; With a smaller RAM card, name it and change the address, for 8 KB:
;   .mem1    card8k
;   .org     0xE030
; (&F030 with 4 KB, &C030 with 16 KB; with 64 KB as with 32 KB.)
;
; The ROM's names come from PC1475.inc (Calc-U-SDK, machines/pc1475/include):
; the routines, the system RAM and the CPU's internal RAM. Take every ROM or
; RAM name from there rather than defining it here.
;
; cuasm has PC1475.inc built in. In a terminal,
;   cuasm --debug {{name}}.asm
; writes {{name}}.bin and its debug info {{name}}.dbg.json for the debugger.
; For a real PC-1475, sde put {{name}}.asm sends it as a tape: CLOAD M loads
; it, then CALL &8030 runs it. sde convert writes {{name}}.ce140f.bin, the
; file for a disk of the CE-140F.
;
; .entry names the start: Calc-U-1600 and a CE-140F disk start the program
; there. A tape has no run address, so there it is only for sde's
; "CALL &8030" hint. .usage is the line a tool
; shows after loading; {START} is the label's address in hex.

          .cpu     sc61860
          .machine pc1475
          .include "PC1475.inc"

          .org     0x8030
          .entry   START
          .usage   "CALL &{START}"

START:    call TEXT_INIT     ; clear the screen, as CLS does; it leaves J = 1
          lidp TEXT          ; the text into internal RAM 10-1C
          lp   XREG
          lii  TEXTEND-TEXT-1
          mvwd
          call LDY_DISPTEXT  ; Y before the first character of the ROM's copy of
          iy                 ; the screen (2 rows of 24), then DP and Y on it
          lp   XREG
          lii  TEXTEND-TEXT-1
          exwd               ; the text there
          lia  2             ; both rows
          call TEXT_DRAW     ; show the copy on the LCD; it leaves J = 1
          call WAIT_KEY_DISP ; wait for a key, the display on
          rtn

TEXT:     .db  "HELLO, WORLD!"
TEXTEND:
