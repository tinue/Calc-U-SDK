; {{name}}.asm -- a PC-1500A machine-code program (LH5801, cuasm).
;
; F5 assembles it, sets up a PC-1500A (debug.pc1500a), loads it at &7C01
; (the machine-language area every PC-1500A has) and stops at ENTRY.
; An edit saved goes into the running machine in place; Restart
; (Cmd+Shift+F5 / Ctrl+Shift+F5) starts it again.
;
; It shows HELLO, WORLD! with the ROM's display routine until a key is
; pressed, then returns to BASIC.
;
; For the PC-1500, which has no memory at &7C01, change two lines:
;   .machine pc1500
;   .org     0x40C5
;
; The ROM's names come from PC1500.inc (Calc-U-SDK, machines/pc1500/include):
; those with the same address in the ROMs A01, A03 and A04. Take every ROM
; or RAM name from there rather than defining it here.
;
; cuasm has PC1500.inc built in. In a terminal,
;   cuasm --debug {{name}}.asm
; writes {{name}}.bin and its debug info {{name}}.dbg.json for the
; debugger. For a real PC-1500, sde put {{name}}.asm sends it as the CE-158
; file (sde convert writes {{name}}.ce158.bin).
;
; .entry has sde put ENTRY into the CE-158 file as its run address: the machine
; starts the program as soon as it is loaded. .usage is the line a tool
; shows after loading, how to start it again; {ENTRY} is the label's
; address in hex.

            .cpu     lh5801
            .machine pc1500a
            .include "PC1500.inc"

            .org     0x7C01
            .entry   ENTRY
            .usage   "CALL &{ENTRY}"

ENTRY:      sjp     LCD_CLR         ; clear the display
            ldi     a,0
            sta     (CURSOR_PTR)    ; the text from the left end
            ldi     uh,hi(TEXT)
            ldi     ul,lo(TEXT)
            ldi     a,TEXTEND-TEXT
            sjp     OUTBUF_2_LCD_1  ; show A characters from U
            sjp     WAIT_4_KB       ; wait for a key, the display on
            rtn

TEXT:       .db     "HELLO, WORLD!"
TEXTEND:
