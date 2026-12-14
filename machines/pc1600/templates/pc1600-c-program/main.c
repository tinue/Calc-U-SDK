/* {{name}}: a PC-1600 program in C (SDCC, pc1600-sdk).

   F5 builds it, sets up a plain PC-1600, loads it at D000H and stops in
   main. Restart (Cmd+Shift+F5 / Ctrl+Shift+F5) builds and starts it again
   after an edit.

   It shows HELLO, WORLD! until a key is pressed, then returns to BASIC.

   `make` writes {{name}}.BIN, the file for a real PC-1600. */

#include "PC1600.h"

void main(void) {
    UCHAR key;

    sdkClearScreen();
    sdkPrintLine(0, "HELLO, WORLD!");
    key = sdkWaitKeyPress(NULL);
    sdkClearScreen();
    sdkPrintLine(0, key == KEY_BREAK ? "BREAK" : "BYE");
    sdkWaitKeyRelease();
}
