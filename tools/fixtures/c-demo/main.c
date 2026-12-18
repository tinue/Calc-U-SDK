/* The program of tools/check's C debugging test; see tools/fixtures/README.md. */
#include "shapes.h"

typedef struct { long id; char tag[6]; } Label;

Point pts[3] = { {2, 3, 10, "one"}, {4, 5, -20, "two"}, {6, 7, 30, "three"} };
Label label = { 100000L, "hello" };
Packed packed;
float ratio = 1.5;
int (*handler)(int) = fact;
unsigned long big = 4000000000UL;

static int twice(int v) {
    return 2 * v;
}

void main(void) {
    unsigned char i;
    int sum = 0;
    int parts[3];

    packed.low = 5;
    packed.high = 9;
    packed.u.word = 0x1234;
    for (i = 0; i < 3; i++) {
        parts[i] = area(&pts[i], i + 1);
        sum += parts[i];
    }
    label.id += sum;
    sum = handler(5);
    sum += limit(50, -3, 20);
    total += sum + parts[1] + twice(visits());
}
