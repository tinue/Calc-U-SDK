; Names every RAM card of the PC-1360 in both slots, so that tools/check fails with a cuasm that does not know them.
        .cpu sc61860
        .machine pc1360
        .mem1 card2k, card4k, card8k, card16k, card32k
        .mem2 card2k, card4k, card8k, card16k, card32k
        .include "PC1360.inc"

        .org 0xF030
        .entry main
main:   call KEY_SCAN
        rtn
