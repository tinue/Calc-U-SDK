// The C view of a stopped program: the call stack, the variables with their
// types and the expressions of C, from what SDCC tells (sdccInfo.js) and the
// machine's registers and memory. `ask(command, args)` sends a DAP request to
// the app and resolves to its body. Plain Node, no vscode.
'use strict';

// The app's frame ids are thread × 1000 + index; the C program runs on the Z80, thread 1.
const APP_FRAME = 1000;
// Ids of ours, above all of the app's.
const FRAMES = 7000000, REFERENCES = 8000000;

const CALL = 0xCD, FRAMES_AT_MOST = 64, STACK_SCAN = 256, CHILDREN = 100;

const hex = v => '0x' + v.toString(16).toUpperCase().padStart(4, '0');
const NOT_HERE = 'not available here';

class UnknownName extends Error {}

// ── Values ──────────────────────────────────────────────────────────────

// A value is {address, type}, in memory; {value, type}, computed or in a
// register; or {why}, not available.

const LONG = { kind: 'int', code: 'SL', signed: true, size: 4 };
const NAMES = { SC: 'char', SS: 'short', SI: 'int', SL: 'long', SQ: 'long long', SX: 'bool' };
const isChar = t => t.kind === 'int' && t.code === 'SC';

function decode(bytes, type) {
    if (type.kind === 'float') return bytes.readFloatLE(0);
    if (type.kind === 'bits') {
        const v = bytes.readUIntLE(0, bytes.length) >>> type.shift & (1 << type.bits) - 1;
        return type.signed && v >> type.bits - 1 ? v - (1 << type.bits) : v;
    }
    if (type.size === 8) return type.signed ? bytes.readBigInt64LE(0) : bytes.readBigUInt64LE(0);
    return type.kind === 'int' && type.signed ? bytes.readIntLE(0, type.size) : bytes.readUIntLE(0, type.size);
}

function encode(value, type) {
    const bytes = Buffer.alloc(type.size);
    if (type.kind === 'float') bytes.writeFloatLE(value);
    else if (type.size === 8) bytes.writeBigInt64LE(BigInt.asIntN(64, BigInt(value)));
    else for (let i = 0, v = BigInt.asUintN(32, BigInt(Math.trunc(Number(value)))); i < type.size; i++) bytes[i] = Number(v >> BigInt(8 * i) & 255n);
    return bytes;
}

// The operators of two operands: how tightly they bind, and what they give.
const LEVEL = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
const OPERATORS = {
    '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b, float) => (float ? a / b : Math.trunc(a / b)), '%': (a, b) => a % b,
    '<<': (a, b) => a << b, '>>': (a, b) => a >> b, '&': (a, b) => a & b, '|': (a, b) => a | b, '^': (a, b) => a ^ b,
    '==': (a, b) => Number(a === b), '!=': (a, b) => Number(a !== b), '<': (a, b) => Number(a < b), '>': (a, b) => Number(a > b), '<=': (a, b) => Number(a <= b), '>=': (a, b) => Number(a >= b),
    '&&': (a, b) => Number(!!a && !!b), '||': (a, b) => Number(!!a || !!b),
};

class CView {
    constructor(info, ask) {
        this.info = info;
        this.ask = ask;
        this.stopped();
    }

    // The machine stopped, or something in it was changed: all is read anew.
    stopped() {
        this.stack = undefined;
        this.references = [];
    }

    async read(address, size) {
        const { data = '', unreadableBytes } = await this.ask('readMemory', { memoryReference: hex(address & 0xFFFF), count: size });
        const bytes = Buffer.from(data, 'base64');
        if (unreadableBytes || bytes.length < size) throw new Error(`memory at ${hex(address)} is not readable`);
        return bytes;
    }

    async word(address) { return (await this.read(address, 2)).readUInt16LE(0); }

    async registers() {
        const { scopes } = await this.ask('scopes', { frameId: APP_FRAME });
        const { variables } = await this.ask('variables', { variablesReference: scopes[0].variablesReference });
        const r = {};
        for (const { name, value } of variables) {
            const m = /^0x([0-9A-Fa-f]+)/.exec(value);
            if (m) r[name] = parseInt(m[1], 16);
        }
        const halves = { b: r.BC >> 8, c: r.BC & 255, d: r.DE >> 8, e: r.DE & 255, h: r.HL >> 8, l: r.HL & 255, a: r.AF >> 8,
                         iyh: r.IY >> 8, iyl: r.IY & 255 };
        return { pc: r.PC, sp: r.SP, halves };
    }

    // ── The call stack ──────────────────────────────────────────────────

    // The frames, innermost first: {pc, function, line, entry,
    // halves}; `entry`: the address the return address is at; `halves`: the
    // registers, of the frame the machine is in only. The first may be
    // {pc, native: true}: the machine is in the ROM or a library. Empty when no C
    // function is on the stack.
    frames() {
        if (!this.stack) this.stack = this.unwind();
        return this.stack;
    }

    // Whether a word on the stack is an address in C code after a CALL.
    returns(address) {
        const { start, data } = this.info.program;
        return this.info.functionAt(address) !== undefined && data[address - 3 - start] === CALL;
    }

    async unwind() {
        const { pc, sp, halves } = await this.registers();
        if (this.info.functionAt(pc)) return this.callers([{ pc, halves }], sp);
        // Up the stack to a return into C: of several words that look like one
        // the first whose callers lead to main, else the first.
        const bytes = await this.read(sp, Math.min(STACK_SCAN, 0x10000 - sp));
        let first;
        for (let i = 0; i + 1 < bytes.length; i++) {
            if (!this.returns(bytes.readUInt16LE(i))) continue;
            const frames = [{ pc, native: true }, ...await this.callers([{ pc: bytes.readUInt16LE(i) }], sp + i + 2)];
            if (frames[frames.length - 1].function.name === 'main') return frames;
            first = first || frames;
        }
        return first || [];
    }

    // Completes the innermost frame of C, `frames[0]`, and adds its callers.
    // `sp`: the stack pointer in it.
    async callers(frames, sp) {
        for (;;) {
            const frame = frames[frames.length - 1], { pc } = frame;
            const f = frame.function = this.info.functionAt(pc);
            const at = frame.halves ? pc : pc - 1; // a caller: the line of its CALL
            frame.line = f.lines.find(l => at >= l.start && at < l.end);
            const routine = this.info.stack.routine(f.lo), state = routine.at.get(pc);
            if (!state || state.depth === undefined) return frames;
            frame.entry = sp + state.depth & 0xFFFF;
            if (f.name === 'main' || frames.length >= FRAMES_AT_MOST) return frames;
            const back = await this.word(frame.entry);
            if (!this.returns(back)) return frames;
            frames.push({ pc: back });
            sp = frame.entry + 2 + routine.pops;
        }
    }

    async frame(id) {
        return id >= FRAMES && id < REFERENCES ? (await this.frames())[id - FRAMES] : undefined;
    }

    // ── Variables ───────────────────────────────────────────────────────

    // Where a variable is in a frame: a value as above.
    place(v, frame) {
        const { type } = v;
        if (v.address !== undefined) return { address: v.address, type };
        if (v.registers) {
            const { pc, halves } = frame, live = v.live || [];
            const range = halves && this.info.points.has(pc) && live.find(r => pc >= r.from && pc <= r.to);
            if (!range || range.registers.length !== type.size) return { why: NOT_HERE };
            return { value: decode(Buffer.from(range.registers.map(r => halves[r])), type), type };
        }
        if (v.onStack && frame.entry !== undefined) {
            // The offsets count from IX, which points at the caller's IX below the
            // return address. Without a frame pointer those of the locals count
            // from the return address, those of the arguments as if IX were saved.
            const base = v.offset > 0 || this.info.stack.usesIx(frame.function.lo) ? frame.entry - 2 : frame.entry;
            return { address: base + v.offset & 0xFFFF, type };
        }
        return { why: NOT_HERE };
    }

    // The function's variables. Of two with one name that of the line's block,
    // else the innermost before it.
    locals(frame) {
        const block = frame.line ? frame.line.block : Infinity, found = new Map();
        const rank = v => (v.block === block ? Infinity : v.block < block ? v.block : -v.block);
        for (const v of this.info.variables) {
            if (v.in !== frame.function.name || v.module !== frame.function.module || /^sloc\d+$/.test(v.name)) continue;
            if (!found.has(v.name) || rank(v) > rank(found.get(v.name))) found.set(v.name, v);
        }
        return [...found.values()];
    }

    // The globals: of statics with one name, that of the frame's module first.
    globals(frame) {
        const found = new Map(), module = frame && frame.function.module;
        for (const v of this.info.variables)
            if (!v.in && v.address !== undefined && !v.name.startsWith('__') && (!found.has(v.name) || v.module === module)) found.set(v.name, v);
        return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
    }

    fields(type) { return this.info.structs.get(`${type.module}$${type.tag}`) || []; }

    typeName(t) {
        if (t.kind === 'array') return `${this.typeName(t.of)}[${t.count}]`;
        if (t.kind === 'pointer') return t.of.kind === 'function' ? `${this.typeName(t.of.of)} (*)()` : `${this.typeName(t.of)} *`;
        if (t.kind === 'function') return `${this.typeName(t.of)} ()`;
        if (t.kind === 'struct') return /^__\d+$/.test(t.tag) ? 'struct' : `struct ${t.tag}`;
        if (t.kind === 'bits') return `${t.signed ? '' : 'unsigned '}: ${t.bits}`;
        return t.kind === 'int' ? `${t.signed || t.code === 'SX' ? '' : 'unsigned '}${NAMES[t.code]}` : t.kind;
    }

    // The number (or BigInt) of a value; an array's is its address.
    async number(v) {
        if (v.why) throw new Error(v.why);
        if (v.value !== undefined) return v.value;
        if (v.type.kind === 'array' || v.type.kind === 'function') return v.address;
        if (v.type.kind === 'struct' || v.type.kind === 'void') throw new Error(`a ${this.typeName(v.type)} is no number`);
        return decode(await this.read(v.address, v.type.size), v.type);
    }

    async text(address, size) {
        const bytes = await this.read(address, Math.min(size, 0x10000 - address)), end = bytes.indexOf(0);
        const shown = bytes.subarray(0, end < 0 ? bytes.length : end);
        return `"${[...shown].map(b => (b === 0x22 || b === 0x5C ? '\\' : '') + (b >= 0x20 && b < 0x7F ? String.fromCharCode(b) : `\\x${b.toString(16).padStart(2, '0')}`)).join('')}"${end < 0 && size === 32 ? '…' : ''}`;
    }

    async show(v, inner) {
        if (v.why) return `<${v.why}>`;
        const t = v.type;
        if (t.kind === 'array') return isChar(t.of) ? this.text(v.address, t.count) : `${hex(v.address)} [${t.count}]`;
        if (t.kind === 'struct') {
            if (inner) return '{…}';
            const fields = this.fields(t);
            const shown = await Promise.all(fields.slice(0, 6).map(async f => `${f.name}=${await this.show({ address: v.address + f.offset, type: f.type }, true)}`));
            return `{${shown.join(', ')}${fields.length > 6 ? ', …' : ''}}`;
        }
        const n = await this.number(v);
        if (t.kind === 'pointer') {
            if (t.of.kind === 'function') {
                const f = this.info.functions.find(f => f.lo === n);
                return hex(n) + (f ? ` ${f.name}` : '');
            }
            return hex(n) + (isChar(t.of) && n ? ` ${await this.text(n, 32).catch(() => '')}` : '');
        }
        return `${t.kind === 'float' ? Number(n.toPrecision(7)) : n}` + (isChar(t) && n >= 0x20 && n < 0x7F ? ` '${String.fromCharCode(Number(n))}'` : '');
    }

    // As the DAP's Variable; what it consists of is asked for by its reference.
    async variable(name, v) {
        const shown = await this.show(v).catch(err => `<${err.message}>`);
        if (v.why) return { name, value: shown, variablesReference: 0 };
        const t = v.type;
        const target = t.kind === 'pointer' && !['void', 'function'].includes(t.of.kind) && !isChar(t.of);
        const parts = t.kind === 'array' || t.kind === 'struct' || target;
        return { name, value: shown, type: this.typeName(t), variablesReference: parts ? this.reference((from, count) => this.parts(v, from, count)) : 0,
                 ...(t.kind === 'array' && t.count > CHILDREN && { indexedVariables: t.count }),
                 ...(v.address !== undefined && { memoryReference: hex(v.address) }) };
    }

    // A reference to a list of [name, value], made when it is asked for.
    reference(list) { return REFERENCES + this.references.push(list) - 1; }

    async parts(v, from = 0, count = CHILDREN) {
        const t = v.type;
        const members = (address, type) => this.fields(type).map(f => [f.name, { address: address + f.offset, type: f.type }]);
        if (t.kind === 'struct') return members(v.address, t);
        if (t.kind === 'array')
            return Array.from({ length: Math.max(0, Math.min(count || CHILDREN, t.count - from)) }, (_, i) => [`[${from + i}]`, this.element(v.address, t.of, from + i)]);
        const address = await this.number(v);
        return t.of.kind === 'struct' ? members(address, t.of) : [['*', { address, type: t.of }]];
    }

    element(address, type, i) { return { address: address + i * type.size & 0xFFFF, type }; }

    list(reference, from, count) {
        const list = this.references[reference - REFERENCES];
        if (!list) throw new Error('The program ran on since');
        return list(from, count);
    }

    scopes(frame) {
        const of = variables => this.reference(async () => variables.map(v => [v.name, this.place(v, frame)]));
        return [{ name: 'Locals', presentationHint: 'locals', variablesReference: of(this.locals(frame)), expensive: false },
                { name: 'Globals', variablesReference: of(this.globals(frame)), expensive: false }];
    }

    // ── Expressions ─────────────────────────────────────────────────────

    named(name, frame) {
        const v = this.locals(frame).find(v => v.name === name) || this.globals(frame).find(v => v.name === name);
        if (v) return this.place(v, frame);
        const f = this.info.functions.find(f => f.name === name);
        if (f) return { address: f.lo, type: { kind: 'function', of: { kind: 'void', size: 0 }, size: 0 } };
        throw new UnknownName(`unknown name '${name}'`);
    }

    // The value of a C expression in a frame: names, numbers, characters,
    // [] . -> * & and the operators without side effects. Throws
    // UnknownName for a name C does not know.
    async evaluate(text, frame) {
        const tokens = text.match(/0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?|'(?:[^'\\]|\\.)'|[A-Za-z_]\w*|->|<<|>>|<=|>=|==|!=|&&|\|\||\S/g) || [];
        let at = 0;
        const peek = () => tokens[at];
        const want = t => { if (tokens[at++] !== t) throw new Error(`missing '${t}'`); };
        const pointed = async v => {
            const t = v.type;
            if (!t || !t.of || t.kind === 'function') throw new Error('not a pointer');
            return { address: Number(await this.number(v)) & 0xFFFF, type: t.of };
        };
        const member = (v, name) => {
            const f = v.type && v.type.kind === 'struct' && this.fields(v.type).find(f => f.name === name);
            if (!f) throw new Error(`no member '${name}'`);
            return { address: v.address + f.offset, type: f.type };
        };
        const primary = async () => {
            const t = tokens[at++];
            let v;
            if (t === undefined) throw new Error('unexpected end of expression');
            if (t === '(') { v = await binary(0); want(')'); }
            else if (/^\d+\.\d/.test(t)) v = { value: Number(t), type: { kind: 'float', size: 4 } };
            else if (/^\d/.test(t)) v = { value: Number(t), type: LONG };
            else if (/^'./.test(t)) v = { value: t[1] === '\\' ? ({ n: 10, r: 13, t: 9, 0: 0 }[t[2]] ?? t.charCodeAt(2)) : t.charCodeAt(1), type: LONG };
            else if (/^\w/.test(t)) v = this.named(t, frame);
            else if (t === '[' || t === '#') throw new UnknownName('memory in the notation of the app'); // [0xF000], #[0x10]
            else throw new Error(`unexpected '${t}'`);
            for (;;) {
                if (peek() === '[') {
                    at++;
                    const i = Number(await this.number(await binary(0)));
                    want(']');
                    const base = await pointed(v);
                    v = this.element(base.address, base.type, i);
                } else if (peek() === '.') { at++; v = member(v, tokens[at++]); }
                else if (peek() === '->') { at++; v = member(await pointed(v), tokens[at++]); }
                else return v;
            }
        };
        const unary = async () => {
            const op = peek();
            if (op === '*') { at++; return pointed(await unary()); }
            if (op === '&') {
                at++;
                const v = await unary();
                if (v.why) throw new Error(v.why);
                if (v.address === undefined) throw new Error('not in memory');
                return { value: v.address, type: { kind: 'pointer', of: v.type, size: 2 } };
            }
            if (!['-', '+', '!', '~'].includes(op)) return primary();
            at++;
            const v = await unary(), n = Number(await this.number(v));
            return { value: op === '-' ? -n : op === '+' ? n : op === '!' ? Number(!n) : ~n, type: op !== '!' && v.type.kind === 'float' ? v.type : LONG };
        };
        const binary = async level => {
            let left = await unary();
            while (LEVEL[peek()] > level) {
                const op = tokens[at++], right = await binary(LEVEL[op]);
                const a = Number(await this.number(left)), b = Number(await this.number(right));
                if ((op === '/' || op === '%') && !b) throw new Error('division by zero');
                const float = left.type.kind === 'float' || right.type.kind === 'float';
                const step = '+-'.includes(op) && left.type.of ? left.type.of.size || 1 : 0;
                const value = OPERATORS[op](a, step ? b * step : b, float);
                const compares = LEVEL[op] <= 2 || LEVEL[op] === 6 || LEVEL[op] === 7;
                // The difference of two pointers counts elements.
                if (step && op === '-' && right.type.of) left = { value: (a - b) / step, type: LONG };
                else left = { value, type: step ? { kind: 'pointer', of: left.type.of, size: 2 } : float && !compares ? { kind: 'float', size: 4 } : LONG };
            }
            return left;
        };
        if (!tokens.length) throw new Error('empty expression');
        const v = await binary(0);
        if (at < tokens.length) throw new Error(`unexpected '${peek()}'`);
        return v;
    }

    // Writes the value of the expression `text` into `target`; resolves to the new value as a variable.
    async assign(target, text, frame) {
        if (target.why) throw new Error(target.why);
        if (target.address === undefined) throw new Error('It is in a register: only variables in memory can be changed');
        const t = target.type;
        if (!['int', 'float', 'pointer', 'bits'].includes(t.kind)) throw new Error(`A ${this.typeName(t)} can't be changed as a whole`);
        const value = await this.number(await this.evaluate(text, frame));
        let bytes;
        if (t.kind === 'bits') {
            const mask = (1 << t.bits) - 1 << t.shift;
            bytes = Buffer.from([(await this.read(target.address, 1))[0] & ~mask | Number(value) << t.shift & mask]);
        } else bytes = encode(value, t);
        await this.ask('writeMemory', { memoryReference: hex(target.address), data: bytes.toString('base64') });
        return this.variable('', target);
    }
}

module.exports = { CView, UnknownName, FRAMES, REFERENCES, APP_FRAME, hex };
