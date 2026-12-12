; {{name}}.asm -- a PC-1600 machine-code program (Z80, cuasm).
;
; F5 assembles it, sets up a plain PC-1600 (debug.pc1600), loads it at
; C0C5H and stops at `start`. An edit saved goes into the running machine
; in place; Restart (Cmd+Shift+F5 / Ctrl+Shift+F5) starts it again.
;
; It shows HELLO, WORLD! with the ROM's display routines until a key is
; pressed, then returns to BASIC.
;
; In a terminal,
;   cuasm --debug {{name}}.asm
; writes {{name}}.bin and its debug info {{name}}.dbg.json for the
; debugger. For a real PC-1600, sde put {{name}}.asm sends it as the
; PC-1600 file (sde convert writes {{name}}.pc1600.bin).
;
; .entry has sde put `start` into the PC-1600 file as its run address: the machine
; starts the program as soon as it is loaded. .usage is the line a tool
; shows after loading, how to start it again; {start} is the label's
; address in hex.

        .cpu     z80
        .machine pc1600

; The ROM's names come from PC1600.inc (Calc-U-SDK, machines/pc1600/include):
; those the NEW and OLD ROM share. Take every ROM or RAM name from there
; rather than defining it here; call a banked routine with `farcall NAME`.
        .include "PC1600.inc"

        .org     0xC0C5
        .entry   start
        .usage   "CALL &{start}"

start:
        call CLS            ; clear the display
        ld   de, 0x0000     ; D = column, E = row: the top left
        call CRSRSET        ; the text cursor there
        ld   de, hello
        xor  a
        call PRTASTR        ; print the text at DE up to the byte in A
        call KEYGET         ; wait for a key
        ret

hello:  .db  "HELLO, WORLD!", 0
