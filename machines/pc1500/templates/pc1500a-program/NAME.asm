; {{name}}.asm -- a PC-1500A machine-code program (LH5801, cuasm).
;
; F5 assembles it, sets up a PC-1500A (debug.pc1500a), loads it at &7C01
; (the machine-language area every PC-1500A has) and stops at ENTRY.
; An edit saved goes into the running machine in place; Build & Load
; (Cmd+Alt+L / Ctrl+Alt+L) starts it again. Each CALL &7C01 counts COUNT
; up by one.
;
; In a terminal,
;   cuasm --debug {{name}}.asm
; writes {{name}}.bin and its debug info {{name}}.dbg.json for the
; debugger, and {{name}}.ce158.bin, the CE-158 file for a real PC-1500
; (sde put sends it), which starts at ENTRY.

            .cpu     lh5801
            .machine pc1500
            .org     0x7C01
            .entry   ENTRY

ENTRY:      lda     (COUNT)
            inc     a
            sta     (COUNT)
            rtn

COUNT:      .db     0x00
