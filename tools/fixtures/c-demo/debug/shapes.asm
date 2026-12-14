;--------------------------------------------------------
; File Created by SDCC : free open source ISO C Compiler
; Version 4.6.0 #16555 (Mac OS X ppc)
;--------------------------------------------------------
	.module shapes
	
	.optsdcc -mz80 sdcccall(1)
;--------------------------------------------------------
; Public variables in this module
;--------------------------------------------------------
	.globl _total
	.globl _area
	.globl _fact
	.globl _limit
	.globl _visits
;--------------------------------------------------------
; special function registers
;--------------------------------------------------------
;--------------------------------------------------------
; ram data
;--------------------------------------------------------
	.area _DATA
G$total$0_0$0==.
_total::
	.ds 2
Lshapes.visits$count$1_0$21==.
_visits_count_10000_21:
	.ds 2
;--------------------------------------------------------
; ram data
;--------------------------------------------------------
	.area _INITIALIZED
Fshapes$calls$0_0$0==.
_calls:
	.ds 1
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
	G$visits$0$0	= .
	.globl	G$visits$0$0
	C$shapes.c$32$1_0$21	= .
	.globl	C$shapes.c$32$1_0$21
;shapes.c:32: static int count = 40;
;ic:12: 	_visits_count_10000_21 [k2 lr0:0 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto} := 0x28 {const-int literal}
;	genAssign
;fetchPairLong
	ld	hl, #0x0028
;	genMove_o size 2 result type 10 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	(_visits_count_10000_21), hl
;--------------------------------------------------------
; Home
;--------------------------------------------------------
	.area _HOME
	.area _HOME
;--------------------------------------------------------
; code
;--------------------------------------------------------
	.area _CODE
	Fshapes$twice$0$0	= .
	.globl	Fshapes$twice$0$0
	C$shapes.c$6$0_0$11	= .
	.globl	C$shapes.c$6$0_0$11
;shapes.c:6: static int twice(int v) {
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
;ic:2: iTemp0 [k2 lr3:4 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto}{ sir@ _twice_v_10000_10}[l h ] = recv _twice [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int auto) fixed}
;	genReceive
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	C$shapes.c$7$1_0$11	= .
	.globl	C$shapes.c$7$1_0$11
;shapes.c:7: return v + v;
;ic:3: 	iTemp1 [k4 lr4:5 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[l h ] = iTemp0 [k2 lr3:4 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto}{ sir@ _twice_v_10000_10}[l h ] << 0x1 {const-unsigned-char literal}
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
	C$shapes.c$8$1_0$11	= .
	.globl	C$shapes.c$8$1_0$11
;shapes.c:8: }
;ic:6: 	eproc _twice [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int auto) fixed}
;	genEndFunction
	C$shapes.c$8$1_0$11	= .
	.globl	C$shapes.c$8$1_0$11
	XFshapes$twice$0$0	= .
	.globl	XFshapes$twice$0$0
	ret
;	Total twice function size at codegen: 1 bytes.
	G$area$0$0	= .
	.globl	G$area$0$0
	C$shapes.c$10$1_0$13	= .
	.globl	C$shapes.c$10$1_0$13
;shapes.c:10: int area(const Point *p, int scale) {
;ic:0:  _entry($2) :
;	genLabel
;ic:1: 	proc _area [k1 lr0:0 so:2]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( const-struct __00000000 generic* auto, int auto) fixed}
;	genFunction
;	---------------------------------
; Function area
; ---------------------------------
;	Register assignment might be sub-optimal.
; Stack space usage: 2 bytes.
_area::
	push	ix
	ld	ix,	#0
	add	ix, sp
;	adjustStack by -2
	push	af
;ic:2: iTemp0 [k2 lr3:10 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-struct __00000000 generic* auto}{ sir@ _area_p_10000_12}[c b ] = recv _area [k1 lr0:0 so:2]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( const-struct __00000000 generic* auto, int auto) fixed}
;	genReceive
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
	ld	c, l
	ld	b, h
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
;ic:3: iTemp1 [k4 lr4:13 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto}{ sir@ _area_scale_10000_12}[_area_scale_10000_12] = recv _area [k1 lr0:0 so:2]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( const-struct __00000000 generic* auto, int auto) fixed}
;	genReceive
;	genMove_o size 2 result type 6 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	pop	hl
	push	de
;	genMove_o size 0 result type 6 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	C$shapes.c$11$1_0$13	= .
	.globl	C$shapes.c$11$1_0$13
;shapes.c:11: int a = p->x * p->y;
;ic:6: 	iTemp5 [k11 lr5:8 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-unsigned-char fixed}[a ] = @[iTemp0 [k2 lr3:10 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-struct __00000000 generic* auto}{ sir@ _area_p_10000_12}[c b ] + 0x0 {const-unsigned-char literal}]
;	genPointerGet
	ld	a, (bc)
;	genMove_o size 1 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:8: 	iTemp7 [k14 lr6:7 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-unsigned-char generic* fixed}[l h ] := iTemp0 [k2 lr3:10 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-struct __00000000 generic* auto}{ sir@ _area_p_10000_12}[c b ]
;	genAssign
;	genMove_o size 2 result type 2 source type 2 a_dead 0 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	l, c
	ld	h, b
;	genMove_o size 0 result type 2 source type 1 a_dead 0 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:9: 	iTemp8 [k15 lr7:8 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-unsigned-char fixed}[e ] = @[iTemp7 [k14 lr6:7 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-unsigned-char generic* fixed}[l h ] + 0x1 {const-unsigned-char literal}]
;	genPointerGet
;fetchPairLong
	inc	hl
;	_moveFrom_tpair_()
	ld	e, (hl)
;ic:10: 	iTemp20 [k30 lr8:12 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = iTemp5 [k11 lr5:8 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-unsigned-char fixed}[a ] * iTemp8 [k15 lr7:8 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-unsigned-char fixed}[e ]
;	genMult
	push	bc
	ld	h, a
	ld	l, #0x00
	ld	d, l
	ld	b, #0x08
00103$:
	add	hl, hl
; common peephole 163 changed absolute to relative conditional jump.
	jr	nc, 00104$
	add	hl, de
00104$:
	djnz	00103$
	pop	bc
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ex	de, hl
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	C$shapes.c$12$1_0$13	= .
	.globl	C$shapes.c$12$1_0$13
;shapes.c:12: calls++;
;ic:13: 	_calls [k17 lr0:0 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed} = _calls [k17 lr0:0 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed} + 0x1 {const-unsigned-char literal}
;	genPlus
	ld	hl, #_calls
	inc	(hl)
	C$shapes.c$13$1_0$13	= .
	.globl	C$shapes.c$13$1_0$13
;shapes.c:13: a += p->weight;
;ic:17: 	iTemp14 [k23 lr10:11 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-int generic* fixed}[c b ] := iTemp0 [k2 lr3:10 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-struct __00000000 generic* auto}{ sir@ _area_p_10000_12}[c b ]
;	genAssign
;	(locations are the same)
;ic:18: 	iTemp15 [k24 lr11:12 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-int fixed}[l h ] = @[iTemp14 [k23 lr10:11 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-int generic* fixed}[c b ] + 0x2 {const-unsigned-char literal}]
;	genPointerGet
;fetchPairLong
	ld	l, c
	ld	h, b
	inc	hl
	inc	hl
	ld	a, (hl)
	inc	hl
	ld	h, (hl)
	ld	l, a
;ic:19: 	iTemp2 [k6 lr12:14 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[l h ] = iTemp20 [k30 lr8:12 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] + iTemp15 [k24 lr11:12 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{const-int fixed}[l h ]
;	genPlus
	add	hl, de
	C$shapes.c$14$1_0$13	= .
	.globl	C$shapes.c$14$1_0$13
;shapes.c:14: a *= scale;
;ic:29: 	send iTemp1 [k4 lr4:13 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto}{ sir@ _area_scale_10000_12}[_area_scale_10000_12]{argreg = 2}
;	genSend
;	genMove_o size 2 result type 2 source type 6 a_dead 1 hl_dead 0 de_dead 1 iy_dead 1 f_dead 1
	pop	de
	push	de
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 0 de_dead 1 iy_dead 1 f_dead 1
;ic:30: 	send iTemp2 [k6 lr12:14 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[l h ]{argreg = 1}
;	genSend
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
	C$shapes.c$15$1_0$13	= .
	.globl	C$shapes.c$15$1_0$13
;shapes.c:15: total += a;
;ic:31: 	iTemp21 [k31 lr15:17 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[c d ] = call __mulint [k32 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int fixed, int fixed) fixed}
;	genCall
	call	__mulint
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	c, e
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:23: 	_total [k27 lr0:0 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed} = iTemp21 [k31 lr15:17 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[c d ] + _total [k27 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}
;	genPlus
	ld	a, c
;	Shift into pair
	ld	hl, #_total
	add	a, (hl)
	ld	(hl), a
; common peephole 96b move inc hl before ld a, d
	inc	hl
	ld	a, d
	adc	a, (hl)
	ld	(hl), a
	C$shapes.c$16$1_0$13	= .
	.globl	C$shapes.c$16$1_0$13
;shapes.c:16: return a;
;ic:26: 	ret iTemp21 [k31 lr15:17 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[c d ]
;	genRet
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	e, c
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:27:  _return($1) :
;	genLabel
; common peephole 159 removed unused label 00101$.
	C$shapes.c$17$1_0$13	= .
	.globl	C$shapes.c$17$1_0$13
;shapes.c:17: }
;ic:28: 	eproc _area [k1 lr0:0 so:2]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( const-struct __00000000 generic* auto, int auto) fixed}
;	genEndFunction
	ld	sp, ix
	pop	ix
	C$shapes.c$17$1_0$13	= .
	.globl	C$shapes.c$17$1_0$13
	XG$area$0$0	= .
	.globl	XG$area$0$0
	ret
;	Total area function size at codegen: 8 bytes.
	G$fact$0$0	= .
	.globl	G$fact$0$0
	C$shapes.c$19$1_0$15	= .
	.globl	C$shapes.c$19$1_0$15
;shapes.c:19: int fact(int n) {
;ic:0:  _entry($4) :
;	genLabel
;ic:1: 	proc _fact [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int auto) fixed}
;	genFunction
;	---------------------------------
; Function fact
; ---------------------------------
;	Register assignment might be sub-optimal.
; Stack space usage: 0 bytes.
_fact::
;ic:2: iTemp0 [k2 lr3:12 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto}{ sir@ _fact_n_10000_14}[l h ] = recv _fact [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int auto) fixed}
;	genReceive
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	C$shapes.c$20$2_0$16	= .
	.globl	C$shapes.c$20$2_0$16
;shapes.c:20: if (n <= 1)
;ic:3: 	iTemp1 [k4 lr4:5 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{_Bool fixed} = iTemp0 [k2 lr3:12 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto}{ sir@ _fact_n_10000_14}[l h ] > 0x1 {const-int literal}
;	genCmpGt
	ld	a, #0x01
	cp	a, l
	ld	a, #0x00
	sbc	a, h
	jp	po, 00113$
	xor	a, #0x80
00113$:
	jp	m, 00102$
;ic:4: 	if iTemp1 [k4 lr4:5 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{_Bool fixed} != 0 goto __iffalse_0($2)
;	skipping generated iCode
	C$shapes.c$21$2_0$16	= .
	.globl	C$shapes.c$21$2_0$16
;shapes.c:21: return 1;
;ic:7: 	ret 0x1 {const-int literal}
;	genRet
;	genMove_o size 2 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	de, #0x0001
	ret
; common peephole 160 replaced jump by return.
;ic:8:  __iffalse_0($2) :
;	genLabel
00102$:
	C$shapes.c$22$1_0$15	= .
	.globl	C$shapes.c$22$1_0$15
;shapes.c:22: return n * fact(n - 1);
;ic:9: 	iTemp2 [k5 lr8:9 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = iTemp0 [k2 lr3:12 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto}{ sir@ _fact_n_10000_14}[l h ] - 0x1 {const-int literal}
;	genMinus
;fetchPairLong
	ld	e, l
	ld	d, h
	dec	de
;ic:10: 	send iTemp2 [k5 lr8:9 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ]{argreg = 1}
;	genSend
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 0 de_dead 1 iy_dead 1 f_dead 1
; common peephole 26c moved push after de/hl swap.
	ex	de, hl
	push	de
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:11: 	iTemp3 [k6 lr10:11 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = call _fact [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int auto) fixed}
;	genCall
	call	_fact
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	pop	hl
;ic:16: 	send iTemp3 [k6 lr10:11 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ]{argreg = 2}
;	genSend
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 0 de_dead 1 iy_dead 1 f_dead 1
;ic:17: 	send iTemp0 [k2 lr3:12 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto}{ sir@ _fact_n_10000_14}[l h ]{argreg = 1}
;	genSend
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 0 iy_dead 1 f_dead 1
;ic:18: 	iTemp4 [k7 lr13:14 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = call __mulint [k8 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int fixed, int fixed) fixed}
;	genCall
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:13: 	ret iTemp4 [k7 lr13:14 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ]
;	genRet
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:14:  _return($3) :
;	genLabel
; common peephole 159 removed unused label 00103$.
	C$shapes.c$23$1_0$15	= .
	.globl	C$shapes.c$23$1_0$15
;shapes.c:23: }
;ic:15: 	eproc _fact [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int auto) fixed}
;	genEndFunction
	C$shapes.c$23$1_0$15	= .
	.globl	C$shapes.c$23$1_0$15
	XG$fact$0$0	= .
	.globl	XG$fact$0$0
	jp	__mulint
; common peephole 152 removed unused ret.
;	Total fact function size at codegen: 1 bytes.
	G$limit$0$0	= .
	.globl	G$limit$0$0
	C$shapes.c$25$1_0$18	= .
	.globl	C$shapes.c$25$1_0$18
;shapes.c:25: signed char limit(signed char value, signed char low, signed char high) {
;ic:0:  _entry($4) :
;	genLabel
;ic:1: 	proc _limit [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char function   ( signed-char auto, signed-char auto, signed-char auto) fixed}
;	genFunction
;	---------------------------------
; Function limit
; ---------------------------------
;	Register assignment is optimal.
; Stack space usage: 0 bytes.
_limit::
;ic:2: iTemp0 [k2 lr3:14 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char auto}{ sir@ _limit_value_10000_17}[c ] = recv _limit [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char function   ( signed-char auto, signed-char auto, signed-char auto) fixed}
;	genReceive
;	genMove_o size 1 result type 2 source type 2 a_dead 1 hl_dead 0 de_dead 1 iy_dead 1 f_dead 1
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 0 de_dead 1 iy_dead 1 f_dead 1
;ic:3: iTemp1 [k4 lr4:7 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char auto}{ sir@ _limit_low_10000_17}[l ] = recv _limit [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char function   ( signed-char auto, signed-char auto, signed-char auto) fixed}
;	genReceive
;	genMove_o size 1 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	C$shapes.c$26$2_0$19	= .
	.globl	C$shapes.c$26$2_0$19
;shapes.c:26: if (value < low)
;ic:4: 	iTemp2 [k6 lr5:6 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed} = iTemp0 [k2 lr3:14 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char auto}{ sir@ _limit_value_10000_17}[c ] < iTemp1 [k4 lr4:7 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char auto}{ sir@ _limit_low_10000_17}[l ]
;	genCmpLt
	ld	c, a
; common peephole 98 removed redundant load from c into a.
	sub	a, l
	jp	po, 00123$
	xor	a, #0x80
00123$:
	jp	p, 00102$
;ic:5: 	if iTemp2 [k6 lr5:6 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed} == 0 goto __iffalse_1($2)
;	skipping generated iCode
	C$shapes.c$27$2_0$19	= .
	.globl	C$shapes.c$27$2_0$19
;shapes.c:27: return low;
;ic:8: 	ret iTemp1 [k4 lr4:7 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char auto}{ sir@ _limit_low_10000_17}[l ]
;	genRet
;	genMove_o size 1 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	a, l
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
; common peephole 162 changed absolute to relative unconditional jump.
	jr	00103$
;ic:9:  __iffalse_1($2) :
;	genLabel
00102$:
	C$shapes.c$28$1_0$18	= .
	.globl	C$shapes.c$28$1_0$18
;shapes.c:28: return value > high ? high : value;
;ic:10: 	iTemp3 [k8 lr9:10 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed} = iTemp0 [k2 lr3:14 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char auto}{ sir@ _limit_value_10000_17}[c ] > high [k7 lr0:0 so:2]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp1}{signed-char auto}
;	genCmpGt
	ld	iy, #2
	add	iy, sp
	ld	a, 0 (iy)
	sub	a, c
	jp	po, 00124$
	xor	a, #0x80
00124$:
	jp	p, 00105$
;ic:11: 	if iTemp3 [k8 lr9:10 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{unsigned-char fixed} == 0 goto iTempLbl0($5)
;	skipping generated iCode
;ic:12: 	iTemp4 [k9 lr11:16 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char fixed}[a ] := high [k7 lr0:0 so:2]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp1}{signed-char auto}
;	genAssign
;	genMove_o size 1 result type 2 source type 12 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	iy, #2
	add	iy, sp
	ld	a, 0 (iy)
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:13: 	 goto iTempLbl1($6)
;	genGoto
; common peephole 162 changed absolute to relative unconditional jump.
	jr	00106$
;ic:14:  iTempLbl0($5) :
;	genLabel
00105$:
;ic:15: 	iTemp4 [k9 lr11:16 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char fixed}[a ] := iTemp0 [k2 lr3:14 so:0]{ ia0 a2p0 re1 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char auto}{ sir@ _limit_value_10000_17}[c ]
;	genAssign
;	genMove_o size 1 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	a, c
;	genMove_o size 0 result type 2 source type 1 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:16:  iTempLbl1($6) :
;	genLabel
00106$:
;ic:17: 	ret iTemp4 [k9 lr11:16 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char fixed}[a ]
;	genRet
;	genMove_o size 1 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:18:  _return($3) :
;	genLabel
00103$:
	C$shapes.c$29$1_0$18	= .
	.globl	C$shapes.c$29$1_0$18
;shapes.c:29: }
;ic:19: 	eproc _limit [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{signed-char function   ( signed-char auto, signed-char auto, signed-char auto) fixed}
;	genEndFunction
	pop	hl
;	adjustStack by 1
	inc	sp
	jp	(hl)
;	Total limit function size at codegen: 3 bytes.
	G$visits$0$0	= .
	.globl	G$visits$0$0
	C$shapes.c$31$1_0$21	= .
	.globl	C$shapes.c$31$1_0$21
;shapes.c:31: int visits(void) {
;ic:0:  _entry($2) :
;	genLabel
;ic:1: 	proc _visits [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( void ) fixed}
;	genFunction
;	---------------------------------
; Function visits
; ---------------------------------
;	Register assignment is optimal.
; Stack space usage: 0 bytes.
_visits::
	C$shapes.c$33$1_0$21	= .
	.globl	C$shapes.c$33$1_0$21
;shapes.c:33: count++;
;ic:3: 	_visits_count_10000_21 [k2 lr0:0 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto} = _visits_count_10000_21 [k2 lr0:0 so:0]{ ia1 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto} + 0x1 {const-unsigned-char literal}
;	genPlus
;	genMove_o size 2 result type 2 source type 10 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	ld	hl, (_visits_count_10000_21)
	inc	hl
;	genMove_o size 2 result type 10 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
	C$shapes.c$34$1_0$21	= .
	.globl	C$shapes.c$34$1_0$21
;shapes.c:34: return twice(count);
;ic:6: 	send _visits_count_10000_21 [k2 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int auto}{argreg = 1}
;	genSend
;	genMove_o size 2 result type 2 source type 10 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
; common peephole 9b reused value still in hl.
	ld	(_visits_count_10000_21), hl
;ic:7: 	iTemp3 [k7 lr5:6 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ] = call _twice [k6 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( int auto) fixed}
;	genCall
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:8: 	ret iTemp3 [k7 lr5:6 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int fixed}[e d ]
;	genRet
;	genMove_o size 2 result type 2 source type 2 a_dead 1 hl_dead 1 de_dead 1 iy_dead 1 f_dead 1
;ic:9:  _return($1) :
;	genLabel
; common peephole 159 removed unused label 00101$.
	C$shapes.c$35$1_0$21	= .
	.globl	C$shapes.c$35$1_0$21
;shapes.c:35: }
;ic:10: 	eproc _visits [k1 lr0:0 so:0]{ ia0 a2p0 re0 rm0 nos0 ru0 dp0 oe0 sdr0 myp0}{int function   ( void ) fixed}
;	genEndFunction
	C$shapes.c$35$1_0$21	= .
	.globl	C$shapes.c$35$1_0$21
	XG$visits$0$0	= .
	.globl	XG$visits$0$0
	jp	_twice
; common peephole 152 removed unused ret.
;	Total visits function size at codegen: 1 bytes.
	.area _CODE
	.area _INITIALIZER
Fshapes$__xinit_calls$0_0$0 == .
__xinit__calls:
	.db #0x07	; 7
	.area _CABS (ABS)
