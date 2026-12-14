#ifndef SHAPES_H
#define SHAPES_H
typedef struct { unsigned char x, y; int weight; const char *name; } Point;
typedef struct { unsigned char low : 3, high : 5; union { int word; unsigned char bytes[2]; } u; } Packed;
extern int total;
int area(const Point *p, int scale);
int fact(int n);
signed char limit(signed char value, signed char low, signed char high);
int visits(void);
#endif
