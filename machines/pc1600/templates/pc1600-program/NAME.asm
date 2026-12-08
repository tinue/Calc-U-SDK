; {{name}}.asm -- a PC-1600 machine-code program (Z80, cuasm).
;
; F5 assembles it, sets up a plain PC-1600 (debug.pc1600), loads it at
; C0C5H and stops at `start`. An edit saved goes into the running machine
; in place; Build & Load (Cmd+Alt+L / Ctrl+Alt+L) starts it again.
;
; In a terminal,
;   cuasm --debug -I <SDK>/machines/pc1600/include {{name}}.asm
; writes {{name}}.bin and its debug info {{name}}.dbg.json for the
; debugger, and {{name}}.pc1600.bin, the file for a real PC-1600 (sde put
; sends it), which starts at `start`.

        .cpu     z80
        .machine pc1600

; The ROM's names come from PC1600.inc (Calc-U-SDK, machines/pc1600/include):
; those the NEW and OLD ROM share. Take every ROM or RAM name from there
; rather than defining it here; call a banked routine with `farcall NAME`.
        .include "PC1600.inc"

        .org     0xC0C5
        .entry   start

start:
        call CLS            ; clear the display
        ld   de, hello
        xor  a
        call PRTASTR        ; print the text at DE up to the byte in A
        ret

hello:  .db  "Hello from {{name}}", 0
