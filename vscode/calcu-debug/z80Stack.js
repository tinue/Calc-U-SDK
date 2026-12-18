// How deep the stack is at each instruction of a Z80 routine, worked out from
// its bytes: SDCC writes no unwind information, and a C frame's caller, its
// parameters and its locals are found from the stack. Plain Node, no vscode.
//
// Depths count the bytes pushed since the routine was entered: 0, the stack
// pointer is at the return address.
'use strict';

// The bytes of data that follow `rst 0x20`, the PC-1600 ROM's far call: bank, address.
const FAR_CALL = 0xE7, FAR_CALL_DATA = 3;

const THREE = new Set([0x01, 0x11, 0x21, 0x31, 0x22, 0x2A, 0x32, 0x3A, 0xC3, 0xCD]);
const TWO = new Set([0x10, 0x18, 0xD3, 0xDB, 0xCB]);

// The length of the instruction at `a`; `at(a)` gives a byte.
function length(at, a) {
    const op = at(a);
    if (op === 0xED) return (at(a + 1) & 0xC7) === 0x43 ? 4 : 2;
    if (op === 0xDD || op === 0xFD) {
        const next = at(a + 1);
        if (next === 0xCB) return 4;
        if (next === 0xDD || next === 0xFD || next === 0xED) return 1;
        const memory = next === 0x34 || next === 0x35 || next === 0x36 ||
            (next >= 0x40 && next < 0xC0 && next !== 0x76 && ((next & 7) === 6 || (next >= 0x70 && next < 0x78)));
        return 1 + length(at, a + 1) + (memory ? 1 : 0);
    }
    if (op === FAR_CALL) return 1 + FAR_CALL_DATA;
    if (THREE.has(op) || (op >= 0xC0 && ((op & 7) === 2 || (op & 7) === 4))) return 3; // jp cc, call cc
    if (TWO.has(op) || (op < 0x40 && (op & 7) === 6) || (op >= 0xC0 && (op & 7) === 6) || (op & 0xE7) === 0x20) return 2;
    return 1;
}

const signed16 = v => (v > 0x7FFF ? v - 0x10000 : v);

// `program`: {start, data}, the bytes loaded. `endOf(lo)`: the last address
// of the routine at `lo`, or undefined when it is not known.
class StackDepths {
    constructor(program, endOf = () => undefined) {
        this.program = program;
        this.endOf = endOf;
        this.known = new Map();
    }

    inside(a) { return a >= this.program.start && a < this.program.start + this.program.data.length; }

    // The routine at `lo`: {at: address → {depth, ix}, pops, ix}. `depth` is
    // undefined where it can't be told; `ix` is the depth IX points at, or
    // undefined while IX is not this routine's frame pointer. `pops`: the
    // bytes it takes off its caller's stack (its own arguments); `ix` of the
    // whole: where a helper that sets IX up (SDCC's ___sdcc_enter_ix) leaves it.
    routine(lo) {
        if (this.known.has(lo)) return this.known.get(lo);
        const result = { at: new Map(), pops: 0, ix: undefined };
        this.known.set(lo, result); // a recursive call sees this, with no pops yet
        const hi = this.endOf(lo);
        const at = a => (this.inside(a) ? this.program.data[a - this.program.start] : 0);
        const word = a => at(a) | at(a + 1) << 8;
        const leave = (depth, ix) => {
            if (depth === undefined) return;
            result.pops = 0 - depth;
            result.ix = ix;
        };
        const todo = [{ a: lo, depth: 0, ix: undefined }];
        while (todo.length) {
            let { a, depth, ix } = todo.pop();
            // What the instruction before left in HL or IY: {reg, value} or {reg, sp}.
            let pointer = null;
            while (this.inside(a) && (hi === undefined || a <= hi) && !result.at.has(a)) {
                result.at.set(a, { depth, ix });
                const size = length(at, a), next = a + size;
                let op = at(a), reg = 'hl', left = null;
                if (op === 0xDD || op === 0xFD) {
                    reg = op === 0xDD ? 'ix' : 'iy';
                    op = at(a + 1);
                }
                const add = n => { if (depth !== undefined) depth += n; };
                const jump = to => {
                    if (this.inside(to) && (hi === undefined || (to >= lo && to <= hi))) todo.push({ a: to, depth, ix });
                    else if (depth === 0 && this.inside(to)) leave(-this.routine(to).pops, ix); // a tail call
                };
                if (at(a) === 0xED) {
                    if (op === 0xED && at(a + 1) === 0x7B) depth = undefined; // ld sp, (nn)
                    if (at(a + 1) === 0x45 || at(a + 1) === 0x4D) { leave(depth, ix); break; } // retn, reti
                } else if (op >= 0xC0 && (op & 0xCF) === 0xC5) add(2); // push
                else if (op >= 0xC0 && (op & 0xCF) === 0xC1) { // pop
                    add(-2);
                    if (op === 0xE1 && reg === 'ix') ix = undefined;
                } else if (op === 0x33) add(-1); // inc sp
                else if (op === 0x3B) add(1); // dec sp
                else if (op === 0x31) depth = undefined; // ld sp, nn
                else if (op === 0x21) left = { reg, value: signed16(word(next - 2)) }; // ld hl, nn
                else if (op === 0x39) { // add hl, sp
                    if (pointer && pointer.reg === reg && pointer.value !== undefined && depth !== undefined) {
                        left = { reg, sp: depth - pointer.value };
                        if (reg === 'ix') ix = left.sp;
                    }
                } else if (op === 0xF9) // ld sp, hl
                    depth = reg === 'ix' ? ix : pointer && pointer.reg === reg ? pointer.sp : undefined;
                else if (op === 0xC9) { leave(depth, ix); break; } // ret
                else if (op >= 0xC0 && (op & 7) === 0) leave(depth, ix); // ret cc
                else if (op === 0xE9) { leave(depth === undefined ? undefined : depth + 2, ix); break; } // jp (hl), the return address in it
                else if (op === 0xCD || (op >= 0xC0 && (op & 7) === 4)) { // call
                    const to = word(a + 1);
                    if (this.inside(to)) {
                        const callee = this.routine(to);
                        if (callee.pops < 0 && callee.ix !== undefined && depth !== undefined) ix = depth + 2 + callee.ix;
                        add(-callee.pops);
                    }
                } else if (op === 0xC3) { jump(word(a + 1)); break; }
                else if (op >= 0xC0 && (op & 7) === 2) jump(word(a + 1)); // jp cc
                else if (op === 0x18 || op === 0x10 || (op & 0xE7) === 0x20) { // jr, djnz, jr cc
                    jump(next + (at(a + 1) << 24 >> 24));
                    if (op === 0x18) break;
                }
                pointer = left;
                a = next;
            }
        }
        return result;
    }

    // Whether the routine at `lo` keeps a frame pointer in IX.
    usesIx(lo) {
        return [...this.routine(lo).at.values()].some(s => s.ix !== undefined);
    }
}

module.exports = { StackDepths, length };
