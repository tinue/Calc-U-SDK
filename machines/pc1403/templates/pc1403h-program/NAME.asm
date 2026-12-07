; {{name}}.asm -- a PC-1403H machine-code program (SC61860, cuasm).
;
; F5 assembles it, sets up a PC-1403H with &8030-&882F kept free of BASIC,
; loads it at &8030 and stops at START. An edit saved goes into the running
; machine in place; Build & Load (Cmd+Alt+L / Ctrl+Alt+L) starts it again.
;
; It shows COUNT 1 and counts up to 9, one step per key pressed on the
; calculator, then returns to BASIC.
;
; The ROM's names come from PC1403.inc (Calc-U-SDK, machines/pc1403/include):
; the routines, the system RAM and the CPU's internal RAM. Take every ROM or
; RAM name from there rather than defining it here.
;
; The extension finds PC1403.inc in the SDK. In a terminal,
;   cuasm --debug -I <SDK>/machines/pc1403/include {{name}}.asm
; writes {{name}}.bin and its debug info {{name}}.dbg.json for the debugger,
; and {{name}}.tap: CLOAD M loads it on a real PC-1403H from tape
; (sde convert -f wav), then CALL &8030 runs it.

          .cpu     sc61860
          .machine pc1403
          .include "PC1403.inc"

          .org 0x8030

START:    lp   XREG          ; the text buffer, internal RAM 10-27: 24 spaces
          lii  23
          lia  0x20
          film
          lidp TEXT          ; the text at its left end
          lp   XREG
          lii  TEXTEND-TEXT-1
          mvwd
          lia  0x31          ; the count, '1', in the last character
          lp   XREG+23
          exam
COUNT:    call PROMPT_LCD    ; show internal RAM 10-27 on the LCD
          call WAIT_KEY_DISP ; wait for a key, the display on
          lp   XREG+23       ; the next digit, up to '9'
          ldm
          inca
          exam
          ldm
          cpia 0x3A
          jrcm COUNT
          rtn                ; BASIC's CALL selected ROM bank 0B; the far calls keep it

TEXT:     .db  "COUNT"
TEXTEND:
