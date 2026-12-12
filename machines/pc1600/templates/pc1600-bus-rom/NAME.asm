; {{name}}.asm -- a PC-1600 ROM module (Z80, cuasm) in page 1, bank 6
; (4000H-7FFFH), plugged into the 60-pin bus by debug.pc1600's bus-rom:.
;
; At power-on the ROM's module scan (SCANMODS, 07C5H) finds the ID bytes
; 43H,16H at 4000H in banks 1-7 and calls each module's +02H entry with a
; function code in A. With `boot: debug` in debug.pc1600, F5 runs that
; boot under the debugger: set a breakpoint in MODRESET and it stops there.
; Restart (Cmd+Shift+F5 / Ctrl+Shift+F5) rebuilds the ROM and powers the
; machine on again with it.
;
; The header layout is the one the ROM modules in banks 3 and 5 use; the
; host-drive ROM (firmware/pc1600-hostdrive/hostdrive.asm in Calc-U-1600)
; is a complete example with a file device and BASIC statements.
;
; In a terminal,
;   cuasm --debug {{name}}.asm
; writes {{name}}.bin, the 16 KB ROM image, and its debug info
; {{name}}.dbg.json for the debugger.

        .cpu    z80
        .org    0x4000

MODID:  .db  0x43, 0x16         ; module ID
        jp   MODRESET           ; +02H: reset / power functions (A = function)
        ret                     ; +05H: interrupt hook: nothing
        nop
        nop
        scf                     ; +08H: device IOCS 80H..8FH: none
        ret
        nop
        scf                     ; +0BH: spare
        ret
        nop
        jp   NOAUTO             ; +0EH: AUTORUN.BAS search: not supported
        .dw  DEVTAB             ; +11H: device-name table
        .dw  TOKTAB             ; +13H: token table
        scf                     ; +15H: file handler: no devices
        ret
        nop

DEVTAB: .db  0x00               ; no devices

TOKTAB: .ds  0x39, 0x00         ; letter index: no statements
        .db  0x00               ; end of the entries

        .db  "{{name}}", 0x00

; Reset / power functions: A = 0..2 -> A := 0, NC; anything else CY.
MODRESET:
        cp   0x03
        jr   nc, MODRESETCY
        xor  a
        ret
MODRESETCY:
        scf
        ret

; AUTORUN search: A := 9BH (device not available).
NOAUTO: ld   a, 0x9B
        ret

        .ds  0x8000 - $, 0xFF   ; the rest of the 16 KB ROM
