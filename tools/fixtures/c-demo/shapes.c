#include "shapes.h"

int total;
static unsigned char calls = 7;

static int twice(int v) {
    return v + v;
}

int area(const Point *p, int scale) {
    int a = p->x * p->y;
    calls++;
    a += p->weight;
    a *= scale;
    total += a;
    return a;
}

int fact(int n) {
    if (n <= 1)
        return 1;
    return n * fact(n - 1);
}

signed char limit(signed char value, signed char low, signed char high) {
    if (value < low)
        return low;
    return value > high ? high : value;
}

int visits(void) {
    static int count = 40;
    count++;
    return twice(count);
}
