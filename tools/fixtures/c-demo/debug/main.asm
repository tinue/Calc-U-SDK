;--------------------------------------------------------
; File Created by SDCC : free open source ISO C Compiler
; Version 4.6.0 #16555 (Mac OS X ppc)
;--------------------------------------------------------
	.module main
	
	.optsdcc -mz80 sdcccall(1)
;--------------------------------------------------------
; Public variables in this module
;--------------------------------------------------------
	.globl _main
	.globl _visits
	.globl _limit
	.globl _area
	.globl _big
	.globl _handler
	.globl _ratio
	.globl _label
	.globl _pts
	.globl _packed
;--------------------------------------------------------
; special function registers
;--------------------------------------------------------
;--------------------------------------------------------
; ram data
;--------------------------------------------------------
	.area _DATA
G$packed$0_0$0==.
_packed::
	.ds 3
;--------------------------------------------------------
; ram data
;--------------------------------------------------------
	.area _INITIALIZED
G$pts$0_0$0==.
_pts::
	.ds 18
G$label$0_0$0==.
_label::
	.ds 10
G$ratio$0_0$0==.
_ratio::
	.ds 4
G$handler$0_0$0==.
_handler::
	.ds 2
G$big$0_0$0==.
_big::
	.ds 4
;--------------------------------------------------------
; absolute ram data
;--------------------------------------------------------
	.area _DABS (ABS)
	.area _DABS (ABS)
;--------------------------------------------------------
; global & static initialisations
;--------------------------------------------------------
	.area _HOME
	.area _GSINIT
	.area _GSFINAL
	.area _GSINIT
;--------------------------------------------------------
; Home
;--------------------------------------------------------
	.area _HOME
	.area _HOME
;--------------------------------------------------------
; code
;--------------------------------------------------------
	.area _CODE
	Fmain$twice$0$0	= .
	.globl	Fmain$twice$0$0
	C$main.c$13$0_0$12	= .
	.globl	C$main.c$13$0_0$12
;main.c:13: static int twice(int v) {
;ic:0:  _entry($2) :
;	genLabel
;ic:1: 	proc _twice [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int auto) fixed}
;	genFunction
;	---------------------------------
; Function twice
; ---------------------------------
;	Register assignment might be sub-optimal.
; Stack space usage: 0 bytes.
_twice:
;ic:2: iTemp0 [k2 lr3:4 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto}{ sir@ _twice_v_10000_11}[l h ] = recv _twice [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int auto) fixed}
;	genReceive
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	C$main.c$14$1_0$12	= .
	.globl	C$main.c$14$1_0$12
;main.c:14: return 2 * v;
;ic:3: 	iTemp1 [k4 lr4:5 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[l h ] = iTemp0 [k2 lr3:4 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto}{ sir@ _twice_v_10000_11}[l h ] << 0x1 {const-unsigned-char literal}
;	genLeftShift
	add	hl, hl
;fetchPairLong
;ic:4: 	ret iTemp1 [k4 lr4:5 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[l h ]
;	genRet
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ex	de, hl
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:5:  _return($1) :
;	genLabel
; common peephole 159 removed unused label 00101$.
	C$main.c$15$1_0$12	= .
	.globl	C$main.c$15$1_0$12
;main.c:15: }
;ic:6: 	eproc _twice [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int auto) fixed}
;	genEndFunction
	C$main.c$15$1_0$12	= .
	.globl	C$main.c$15$1_0$12
	XFmain$twice$0$0	= .
	.globl	XFmain$twice$0$0
	ret
;	Total twice function size at codegen: 1 bytes.
	G$main$0$0	= .
	.globl	G$main$0$0
	C$main.c$17$1_0$14	= .
	.globl	C$main.c$17$1_0$14
;main.c:17: void main(void) {
;ic:0:  _entry($5) :
;	genLabel
;ic:1: 	proc _main [k1 lr0:0 so:9]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{void function   ( void ) fixed}
;	genFunction
;	---------------------------------
; Function main
; ---------------------------------
;	Register assignment might be sub-optimal.
; Stack space usage: 9 bytes.
_main::
	push	ix
	ld	ix,	#0
	add	ix, sp
;	adjustStack by -9
	ld	hl, #-9
	add	hl, sp
	ld	sp, hl
	C$main.c$19$2_0$14	= .
	.globl	C$main.c$19$2_0$14
;main.c:19: int sum = 0;
;ic:2: 	iTemp49 [k74 lr3:33 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[c b ] := 0x0 {const-int literal}
;	genAssign
;	genMove_o size 2 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	bc, #0x0000
	C$main.c$22$1_0$14	= .
	.globl	C$main.c$22$1_0$14
;main.c:22: packed.low = 5;
;ic:3: 	iTemp1 [k5 lr4:9 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{struct __00000001 near* fixed}[remat] = &[_packed [k4 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{struct __00000001 fixed} , 0x0 {const-unsigned-char literal}]
;	skipping iCode since result will be rematerialized
;ic:4: 	iTemp2 [k7 lr5:6 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-int-bitfield {0,3} near* fixed}[remat] = (unsigned-int-bitfield {0,3} near* fixed)iTemp1 [k5 lr4:9 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{struct __00000001 near* fixed}[remat]
;	skipping iCode since result will be rematerialized
;ic:5: 	*(iTemp2 [k7 lr5:6 so:0]{ ia1 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-int-bitfield {0,3} near* fixed}[remat]) := 0x5 {unsigned-int-bitfield {0,3} literal}
;	genPointerSet
;	genMove_o size 2 result type 2 source type 7 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	hl, #_packed
	ld	a, (hl)
	and	a, #0xf8
	or	a, #0x05
	C$main.c$23$1_0$14	= .
	.globl	C$main.c$23$1_0$14
;main.c:23: packed.high = 9;
;ic:7: 	iTemp4 [k10 lr7:8 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-int-bitfield {3,5} near* fixed}[remat] = (unsigned-int-bitfield {3,5} near* fixed)iTemp1 [k5 lr4:9 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{struct __00000001 near* fixed}[remat]
;	skipping iCode since result will be rematerialized
;ic:8: 	*(iTemp4 [k10 lr7:8 so:0]{ ia1 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-int-bitfield {3,5} near* fixed}[remat]) := 0x9 {unsigned-int-bitfield {3,5} literal}
;	genPointerSet
;	genMove_o size 2 result type 2 source type 7 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	(hl), a
; common peephole 98 removed redundant load from (hl) into a.
	and	a, #0x07
	or	a, #0x48
	ld	(hl), a
	C$main.c$24$1_0$14	= .
	.globl	C$main.c$24$1_0$14
;main.c:24: packed.u.word = 0x1234;
;ic:11: 	iTemp7 [k15 lr9:10 so:0]{ ia1 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{volatile-int near* fixed}[remat] = iTemp1 [k5 lr4:9 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{struct __00000001 near* fixed}[remat] + 0x1 {longlong-int literal}
;	skipping iCode since result will be rematerialized
;ic:12: 	*(iTemp7 [k15 lr9:10 so:0]{ ia1 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{volatile-int near* fixed}[remat]) := 0x1234 {const-int literal}
;	genPointerSet
;fetchPairLong
	ld	hl, #0x1234
	ld	((_packed + 1)), hl
	C$main.c$25$3_0$16	= .
	.globl	C$main.c$25$3_0$16
;main.c:25: for (i = 0; i < 3; i++) {
;ic:15: 	iTemp9 [k19 lr11:44 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{int near* fixed}[remat] = &[_main_parts_10000_14 [k18 lr0:0 so:-9]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int [3] auto} , 0x0 {const-unsigned-char literal}]
;	skipping iCode since result will be rematerialized
;ic:21: 	iTemp15 [k27 lr12:30 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{struct __00000000 near* fixed}[remat] = &[_pts [k26 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{struct __00000000 [3] fixed} , 0x0 {const-unsigned-char literal}]
;	skipping iCode since result will be rematerialized
;ic:77: 	iTemp27 [k41 lr13:30 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed}{ sir@ _main_sloc0_1_0}[_main_sloc0_1_0] := 0x0 {unsigned-char literal}
;	genAssign
;	genMove_o size 1 result type 6 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	-1 (ix), #0x00
;ic:14:  _forbody_0($2) :
;	genLabel
00102$:
	C$main.c$26$3_0$16	= .
	.globl	C$main.c$26$3_0$16
;main.c:26: parts[i] = area(&pts[i], i + 1);
;ic:16: 	iTemp10 [k20 lr16:19 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = (int register)iTemp27 [k41 lr13:30 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed}{ sir@ _main_sloc0_1_0}[_main_sloc0_1_0]
;	genCast
;	genMove_o size 1 result type 2 source type 6 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	e, -1 (ix)
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
;	genMove_o size 1 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
	ld	d, #0x00
;ic:17: 	iTemp11 [k21 lr17:18 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-int fixed}[l h ] = iTemp10 [k20 lr16:19 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] << 0x1 {const-unsigned-char literal}
;	genLeftShift
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
	ld	l, e
	ld	h, d
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
	add	hl, hl
;ic:18: 	iTemp12 [k22 lr18:26 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int near* fixed}{ sir@ _main_sloc1_1_0}[_main_sloc1_1_0] = iTemp9 [k19 lr11:44 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{int near* fixed}[remat] + iTemp11 [k21 lr17:18 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-int fixed}[l h ]
;	genPlus
	push	hl
	push	af
	ld	hl, #4
	add	hl, sp
	pop	af
	ld	a, l
	pop	hl
	add	a, l
	ld	-3 (ix), a
	push	hl
	push	af
	ld	hl, #4
	add	hl, sp
	pop	af
	ld	a, h
	pop	hl
	adc	a, h
	ld	-2 (ix), a
;ic:20: 	iTemp14 [k25 lr19:23 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = iTemp10 [k20 lr16:19 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] + 0x1 {const-int literal}
;	genPlus
	inc	de
;ic:22: 	iTemp16 [k28 lr20:21 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-int fixed}[l h ] = iTemp27 [k41 lr13:30 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed}{ sir@ _main_sloc0_1_0}[_main_sloc0_1_0] * 0x6 {const-unsigned-char literal}
;	genMult
	push	de
;fetchPairLong
	ld	e, -1 (ix)
	ld	d, #0x00
	ld	l, e
	ld	h, d
	add	hl, hl
	add	hl, de
	add	hl, hl
	pop	de
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
;ic:23: 	iTemp17 [k29 lr21:22 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{struct __00000000 near* fixed}[l h ] = iTemp15 [k27 lr12:30 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{struct __00000000 near* fixed}[remat] + iTemp16 [k28 lr20:21 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-int fixed}[l h ]
;	genPlus
	ld	a, #<(_pts)
	add	a, l
	ld	l, a
	ld	a, #>(_pts)
	adc	a, h
	ld	h, a
;ic:24: 	iTemp18 [k30 lr22:24 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-struct __00000000 generic* fixed}[l h ] = (const-struct __00000000 generic* fixed)iTemp17 [k29 lr21:22 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{struct __00000000 near* fixed}[l h ]
;	genCast
;	(locations are the same)
;ic:25: 	send iTemp14 [k25 lr19:23 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ]{argreg = 2}
;	genSend
	push	bc
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 0 de_dead 1 iy_dead 1 f_dead 1
;ic:26: 	send iTemp18 [k30 lr22:24 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-struct __00000000 generic* fixed}[l h ]{argreg = 1}
;	genSend
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
;ic:27: 	iTemp19 [k33 lr25:27 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = call _area [k23 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( const-struct __00000000 generic* fixed, int fixed) fixed}
;	genCall
	call	_area
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	pop	bc
;ic:28: 	*(iTemp12 [k22 lr18:26 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int near* fixed}{ sir@ _main_sloc1_1_0}[_main_sloc1_1_0]) := iTemp19 [k33 lr25:27 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ]
;	genPointerSet
;	genMove_o size 2 result type 2 source type 6 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
	ld	l, -3 (ix)
	ld	h, -2 (ix)
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
	ld	(hl), e
	inc	hl
	ld	(hl), d
	C$main.c$27$3_0$16	= .
	.globl	C$main.c$27$3_0$16
;main.c:27: sum += parts[i];
;ic:34: 	iTemp49 [k74 lr3:33 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[c b ] = iTemp49 [k74 lr3:33 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[c b ] + iTemp19 [k33 lr25:27 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ]
;	genPlus
	ld	a, c
	add	a, e
	ld	c, a
	ld	a, b
	adc	a, d
	ld	b, a
	C$main.c$25$2_0$15	= .
	.globl	C$main.c$25$2_0$15
;main.c:25: for (i = 0; i < 3; i++) {
;ic:38: 	iTemp27 [k41 lr13:30 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed}{ sir@ _main_sloc0_1_0}[_main_sloc0_1_0] = iTemp27 [k41 lr13:30 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed}{ sir@ _main_sloc0_1_0}[_main_sloc0_1_0] + 0x1 {const-unsigned-char literal}
;	genPlus
	inc	-1 (ix)
;ic:40: 	iTemp28 [k42 lr29:30 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed} = iTemp27 [k41 lr13:30 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed}{ sir@ _main_sloc0_1_0}[_main_sloc0_1_0] < 0x3 {unsigned-char literal}
;	genCmpLt
	ld	a, -1 (ix)
	sub	a, #0x03
; common peephole 163 changed absolute to relative conditional jump.
	jr	c, 00102$
;ic:41: 	if iTemp28 [k42 lr29:30 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed} != 0 goto _forbody_0($2)
;	skipping generated iCode
	C$main.c$29$1_0$14	= .
	.globl	C$main.c$29$1_0$14
;main.c:29: label.id += sum;
;ic:44: 	iTemp30 [k46 lr31:35 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{long-int near* fixed}[remat] = &[_label [k43 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{struct __00000003 fixed} , 0x0 {const-unsigned-char literal}]
;	skipping iCode since result will be rematerialized
;ic:48: 	iTemp33 [k50 lr32:34 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{long-int fixed}[e d l h ] = @[iTemp30 [k46 lr31:35 so:0]{ ia1 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{long-int near* fixed}[remat] + 0x0 {const-unsigned-char literal}]
;	genPointerGet
	ld	de, (#_label + 0)
	ld	hl, (#_label + 2)
;ic:49: 	iTemp34 [k51 lr33:34 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{long-int fixed}[a iyh c b ] = (long-int fixed)iTemp49 [k74 lr3:33 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[c b ]
;	genCast
;	genMove_o size 1 result type 2 source type 2 a_dead 1 hl_dead 0 de_dead 0 iy_dead 1 f_dead 1
	ld	a, c
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 0 de_dead 0 iy_dead 0 f_dead 1
	push	af
;	genMove_o size 1 result type 2 source type 2 a_dead 1 hl_dead 0 de_dead 0 iy_dead 0 f_dead 1
	ld	a, b
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 0 de_dead 0 iy_dead 0 f_dead 1
	push	iy
	ld	-12 (ix), a
	pop	iy
	rlca
	sbc	a, a
	ld	c, a
	ld	b, a
	pop	af
;ic:50: 	iTemp35 [k52 lr34:35 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{long-int fixed}[e d l h ] = iTemp34 [k51 lr33:34 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{long-int fixed}[a iyh c b ] + iTemp33 [k50 lr32:34 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{long-int fixed}[e d l h ]
;	genPlus
	add	a, e
	ld	e, a
	push	iy
	ld	a, -10 (ix)
	pop	iy
	adc	a, d
	ld	d, a
	ld	a, c
	adc	a, l
	ld	l, a
	ld	a, b
	adc	a, h
	ld	h, a
;ic:51: 	*(iTemp30 [k46 lr31:35 so:0]{ ia1 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{long-int near* fixed}[remat]) := iTemp35 [k52 lr34:35 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{long-int fixed}[e d l h ]
;	genPointerSet
	ld	(_label), de
	ld	(_label+2), hl
	C$main.c$30$1_0$14	= .
	.globl	C$main.c$30$1_0$14
;main.c:30: sum = handler(5);
;ic:52: 	send 0x5 {const-int literal}{argreg = 1}
;	genSend
;	genMove_o size 2 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	hl, #0x0005
;ic:53: 	iTemp0 [k2 lr37:43 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = pcall _handler [k53 lr0:0 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int fixed) __code* fixed}
;	genCall
;	genMove_o size 2 result type 2 source type 10 a_dead 1 hl_dead 0 de_dead 1 iy_dead 1 f_dead 1
	ld	iy, (_handler)
	call	___sdcc_call_iy
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	C$main.c$31$1_0$14	= .
	.globl	C$main.c$31$1_0$14
;main.c:31: sum += limit(50, -3, 20);
;ic:55: 	push 0x14 {signed-char literal}{parmPush = 1}
;	genIpush
	push	de
;	genMove_o size 1 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
	ld	a, #0x14
	push	af
	inc	sp
;ic:56: 	send 0xfffffffd {const-signed-char literal}{argreg = 2}
;	genSend
;	genMove_o size 1 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
	ld	l, #0xfd
;ic:57: 	send 0x32 {signed-char literal}{argreg = 1}
;	genSend
;	genMove_o size 1 result type 2 source type 1 a_dead 1 hl_dead 0 de_dead 0 iy_dead 1 f_dead 1
	ld	a, #0x32
;ic:58: 	iTemp37 [k59 lr41:42 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char fixed}[a ] = call _limit [k55 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char function   ( signed-char fixed, signed-char fixed, signed-char fixed) fixed}
;	genCall
	call	_limit
;	genMove_o size 1 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	pop	de
;ic:59: 	iTemp38 [k60 lr42:43 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[l h ] = (int fixed)iTemp37 [k59 lr41:42 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char fixed}[a ]
;	genCast
;	genMove_o size 0 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
;	genMove_o size 1 result type 2 source type 2 a_dead 1 hl_dead 0 de_dead 0 iy_dead 0 f_dead 1
	ld	l, a
	rlca
	sbc	a, a
	ld	h, a
;ic:60: 	iTemp50 [k75 lr43:46 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = iTemp0 [k2 lr37:43 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] + iTemp38 [k60 lr42:43 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[l h ]
;	genPlus
	add	hl, de
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
	ex	de, hl
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	C$main.c$32$1_0$14	= .
	.globl	C$main.c$32$1_0$14
;main.c:32: total += sum + parts[1] + twice(visits());
;ic:63: 	iTemp41 [k64 lr44:45 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{int near* fixed}[remat] := iTemp9 [k19 lr11:44 so:0]{ ia0 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{int near* fixed}[remat]
;	skipping iCode since result will be rematerialized
;ic:64: 	iTemp42 [k65 lr45:46 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int register}[l h ] = @[iTemp41 [k64 lr44:45 so:0]{ ia1 a2p0 re0 rm1 nos0 ru0 dp0 oe0 sdr0 myp0}{int near* fixed}[remat] + 0x2 {const-unsigned-char literal}]
;	genPointerGet
;	genMove_o size 2 result type 2 source type 6 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
	ld	l, -7 (ix)
	ld	h, -6 (ix)
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
;ic:65: 	iTemp43 [k66 lr46:50 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[l h ] = iTemp50 [k75 lr43:46 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] + iTemp42 [k65 lr45:46 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int register}[l h ]
;	genPlus
	add	hl, de
;ic:66: 	iTemp44 [k69 lr47:48 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = call _visits [k68 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( void ) fixed}
;	genCall
	push	hl
	call	_visits
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	pop	hl
;ic:67: 	send iTemp44 [k69 lr47:48 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ]{argreg = 1}
;	genSend
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 0 de_dead 1 iy_dead 1 f_dead 1
; common peephole 26c moved push after de/hl swap.
	ex	de, hl
	push	de
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:68: 	iTemp45 [k70 lr49:50 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = call _twice [k67 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int auto) fixed}
;	genCall
	call	_twice
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	pop	hl
;ic:69: 	iTemp46 [k71 lr50:51 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[c e ] = iTemp45 [k70 lr49:50 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] + iTemp43 [k66 lr46:50 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[l h ]
;	genPlus
	add	hl, de
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
;ic:70: 	_total [k62 lr0:0 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed} = iTemp46 [k71 lr50:51 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[c e ] + _total [k62 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}
;	genPlus
	ld	a, l
; common peephole 10 loaded a from l directly instead of going through c.
	ld	e, h
;	Shift into pair
	ld	hl, #_total
	add	a, (hl)
	ld	(hl), a
; common peephole 96b move inc hl before ld a, e
	inc	hl
	ld	a, e
	adc	a, (hl)
	ld	(hl), a
;ic:73:  _return($4) :
;	genLabel
; common peephole 159 removed unused label 00104$.
	C$main.c$33$1_0$14	= .
	.globl	C$main.c$33$1_0$14
;main.c:33: }
;ic:74: 	eproc _main [k1 lr0:0 so:9]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{void function   ( void ) fixed}
;	genEndFunction
	ld	sp, ix
	pop	ix
	C$main.c$33$1_0$14	= .
	.globl	C$main.c$33$1_0$14
	XG$main$0$0	= .
	.globl	XG$main$0$0
	ret
;	Total main function size at codegen: 12 bytes.
	.area _CODE
Fmain$__str_0$0_0$0 == .
___str_0:
	.ascii "one"
	.db 0x00
Fmain$__str_1$0_0$0 == .
___str_1:
	.ascii "two"
	.db 0x00
Fmain$__str_2$0_0$0 == .
___str_2:
	.ascii "three"
	.db 0x00
	.area _INITIALIZER
Fmain$__xinit_pts$0_0$0 == .
__xinit__pts:
	.db #0x02	; 2
	.db #0x03	; 3
	.dw #0x000a
	.dw ___str_0
	.db #0x04	; 4
	.db #0x05	; 5
	.dw #0xffec
	.dw ___str_1
	.db #0x06	; 6
	.db #0x07	; 7
	.dw #0x001e
	.dw ___str_2
Fmain$__xinit_label$0_0$0 == .
__xinit__label:
	.byte #0xa0, #0x86, #0x01, #0x00	;  100000
	.ascii "hello"
	.db 0x00
Fmain$__xinit_ratio$0_0$0 == .
__xinit__ratio:
	.byte #0x00, #0x00, #0xc0, #0x3f	;  1.500000e+00
Fmain$__xinit_handler$0_0$0 == .
__xinit__handler:
	.dw _fact
Fmain$__xinit_big$0_0$0 == .
__xinit__big:
	.byte #0x00, #0x28, #0x6b, #0xee	; 4000000000
	.area _CABS (ABS)
