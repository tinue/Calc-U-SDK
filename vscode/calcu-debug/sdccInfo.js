// What SDCC tells about a C program, read for the debugger. From the files of
// a link with --debug (X.ihx, X.cdb, X.noi) and the assembly of its modules
// (--i-code-in-asm --fverbose-asm) it makes
//   record   the program as a calcu-asm-debug record with its bytes in it
//            (Calc-U's docs/DAP.md, Build & Load, *In memory*), its lines
//            those of the C sources
//   the C model: functions, variables, types (cView.js shows them)
// Plain Node, no vscode.
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { StackDepths } = require('./z80Stack');

const RET = 0xC9, JP = 0xC3;

const md5 = bytes => crypto.createHash('md5').update(bytes).digest('hex');
const readText = file => fs.readFileSync(file, 'latin1');

// ── Files ───────────────────────────────────────────────────────────────

// Intel HEX: {start, data}, gaps 0.
function readIhx(file) {
    const bytes = new Map();
    for (const line of readText(file).split(/\r?\n/)) {
        if (line[0] !== ':') continue;
        const record = Buffer.from(line.slice(1), 'hex');
        if (record[3] !== 0) continue;
        for (let i = 0; i < record[0]; i++) bytes.set(record.readUInt16BE(1) + i, record[4 + i]);
    }
    if (!bytes.size) throw new Error(`${path.basename(file)} holds no code`);
    let start = 0x10000, end = 0;
    for (const a of bytes.keys()) { start = Math.min(start, a); end = Math.max(end, a + 1); }
    const data = Buffer.alloc(end - start);
    for (const [a, b] of bytes) data[a - start] = b;
    return { start, data };
}

// The linker's symbols: {labels: the addresses of the code's and data's
// names, sorted, areas: name → {start, size}}.
function readNoi(file) {
    const labels = [], areas = new Map();
    for (const [, name, hex] of readText(file).matchAll(/^DEF (\S+) 0x([0-9A-Fa-f]+)/gm)) {
        const value = parseInt(hex, 16);
        const area = /^([sl])__([A-Z]\w*)$/.exec(name);
        if (area) {
            const known = areas.get(area[2]) || { start: 0, size: 0 };
            known[area[1] === 's' ? 'start' : 'size'] = value;
            areas.set(area[2], known);
        } else if (/^_/.test(name)) labels.push(value);
    }
    return { labels: labels.sort((a, b) => a - b), areas };
}

// Where the loaded bytes lie in the program's data: {code, data}, the code's
// last address and the data's first, or undefined when they are apart.
function overlap({ start, data }, areas) {
    const end = start + data.length;
    for (const name of ['DATA', 'INITIALIZED', 'BSEG', 'BSS', 'HEAP']) {
        const a = areas.get(name);
        if (a && a.size && a.start < end && a.start + a.size > start) return { code: end - 1, data: a.start };
    }
    return undefined;
}

// ── Types ───────────────────────────────────────────────────────────────

const BASIC = { SC: 1, SS: 2, SI: 2, SL: 4, SQ: 8, SX: 1, SF: 4, SV: 0 };

// A type as the .cdb writes it ("DA3d,ST__00000000:S"), the outermost first:
// {kind: array|pointer|function|struct|bits|int|float|void, …}. `module`
// holds the tags of its structs.
function parseType(text, module) {
    const colon = text.lastIndexOf(':');
    const signed = text.slice(colon + 1) === 'S', parts = text.slice(0, colon).split(',');
    const from = i => {
        const part = parts[i] || 'SV';
        let m;
        if ((m = /^DA(\d+)d$/.exec(part))) {
            const of = from(i + 1);
            return { kind: 'array', count: Number(m[1]), of, size: Number(m[1]) * of.size };
        }
        if (part === 'DF') return { kind: 'function', of: from(i + 1), size: 0 };
        if (/^D[A-Z]$/.test(part)) return { kind: 'pointer', of: from(i + 1), size: 2 };
        if ((m = /^ST(.+)$/.exec(part))) return { kind: 'struct', tag: m[1], module, size: 0 };
        if ((m = /^SB(\d+)\$(\d+)$/.exec(part))) return { kind: 'bits', shift: Number(m[1]), bits: Number(m[2]), signed, size: 1 };
        return { kind: part === 'SF' ? 'float' : part === 'SV' || !(part in BASIC) ? 'void' : 'int', code: part, signed, size: BASIC[part] || 0 };
    };
    return from(0);
}

// "({2}DF,SI:S),R,0,0,[l,h]" → {size, type, space, onStack, offset, registers}.
const PLACE = /^\(\{(\d+)\}([^)]*)\),([A-Z]),(-?\d+),(-?\d+)(?:,\[([^\]]*)\])?/;

function parsePlace(text, module) {
    const m = PLACE.exec(text);
    if (!m) return undefined;
    const type = parseType(m[2], module);
    if (type.kind === 'struct') type.size = Number(m[1]);
    return { type, size: Number(m[1]), space: m[3], onStack: m[4] === '1', offset: Number(m[5]),
             registers: m[3] === 'R' ? (m[6] || '').split(',').filter(Boolean) : undefined };
}

const FIELD = /\(\{(\d+)\}S:S\$([^$]+)\$[^(]*(\(\{\d+\}[^)]*\),Z,0,0)\)/g;

// ── The .cdb ────────────────────────────────────────────────────────────

function readCdb(file) {
    const functions = new Map(), variables = new Map(), structs = new Map(), addresses = new Map();
    const lines = [], asmLines = new Map();
    let module = '';
    for (const line of readText(file).split(/\r?\n/)) {
        let m;
        if ((m = /^M:(.+)$/.exec(line))) module = m[1];
        else if ((m = /^F:(G|F[^$]*)\$([^$]+)\$/.exec(line)))
            functions.set(`${m[1]}$${m[2]}`, { name: m[2], module, isStatic: m[1] !== 'G', key: `${m[1]}$${m[2]}`, lines: [] });
        else if ((m = /^S:(G|F[^$]*|L[^$]*)\$([^$]+)\$([^$(]+)\$([^$(]+)(\(.*)$/.exec(line))) {
            const place = parsePlace(m[5], module);
            if (!place || place.type.kind === 'function') continue;
            const local = m[1][0] === 'L' ? m[1].slice(1) : undefined;
            const key = `${m[1]}$${m[2]}${local ? `$${m[3]}$${m[4]}` : ''}`;
            if (!variables.has(key))
                variables.set(key, { name: m[2], module, key, block: Number(m[4]), isStatic: m[1][0] === 'F', ...place,
                                     ...(local !== undefined && { in: local.slice(local.indexOf('.') + 1), module: local.split('.')[0] }) });
        } else if ((m = /^T:F([^$]+)\$([^[]+)\[(.*)\]$/.exec(line)))
            structs.set(`${m[1]}$${m[2]}`, [...m[3].matchAll(FIELD)].map(f => ({ name: f[2], ...parsePlace(f[3], m[1]), offset: Number(f[1]) })));
        else if ((m = /^L:A\$(.+)\$(\d+):([0-9A-F]+)$/.exec(line))) {
            if (!asmLines.has(m[1])) asmLines.set(m[1], []);
            asmLines.get(m[1]).push([Number(m[2]), parseInt(m[3], 16)]);
        } else if ((m = /^L:C\$(.+)\$(\d+)\$[^$]+\$(\d+):([0-9A-F]+)$/.exec(line)))
            lines.push({ file: m[1], line: Number(m[2]), block: Number(m[3]), start: parseInt(m[4], 16) });
        else if ((m = /^L:(L[^$]+)\$([^$]+)\$([^$]+)\$([^$:]+):([0-9A-F]+)$/.exec(line)))
            addresses.set(`${m[1]}$${m[2]}$${m[3]}$${m[4]}`, parseInt(m[5], 16));
        else if ((m = /^L:(X?(?:G|F[^$]*))\$([^$]+)\$[^:]+:([0-9A-F]+)$/.exec(line)))
            addresses.set(`${m[1]}$${m[2]}`, parseInt(m[3], 16));
    }
    return { functions: [...functions.values()], variables: [...variables.values()], structs, addresses, lines, asmLines };
}

// ── Live ranges ─────────────────────────────────────────────────────────

// The registers an instruction of SDCC's assembly may write.
const PAIRS = { af: ['a'], bc: ['b', 'c'], de: ['d', 'e'], hl: ['h', 'l'], iy: ['iyh', 'iyl'], ix: [] };
function writes(instruction) {
    const m = /^\s*([a-z]+)\b\s*([^,\s]*)/.exec(instruction);
    if (!m) return [];
    const [, op, first] = m;
    if (['push', 'cp', 'bit', 'jp', 'jr', 'ret', 'out', 'nop', 'di', 'ei', 'scf', 'ccf'].includes(op)) return [];
    if (op === 'call' || op === 'rst' || op === 'exx' || /^(ld|cp|in|ot)[id]r?$/.test(op)) return ['a', 'b', 'c', 'd', 'e', 'h', 'l', 'iyh', 'iyl'];
    if (op === 'ex') return first === 'de' ? ['d', 'e', 'h', 'l'] : ['h', 'l'];
    if (op === 'djnz') return ['b'];
    if (first in PAIRS) return PAIRS[first];
    if (['sub', 'and', 'or', 'xor', 'rlca', 'rrca', 'rla', 'rra', 'cpl', 'neg', 'daa', 'rld', 'rrd'].includes(op)) return ['a'];
    return [first];
}

const isInstruction = line => /^\s+[a-z]/.test(line) && !/=/.test(line);

// Where the result of the intermediate instruction with the code `text[from]`
// to `text[to]` is in `registers`: after that code. When none of it writes
// them, the value was there before, or the peephole optimizer moved the load
// down: then after the last of the loads that follow at once.
function loaded(text, from, to, registers, addressFrom) {
    const loads = line => writes(line).some(r => registers.includes(r));
    let at = to;
    if (!text.slice(from, to).some(line => isInstruction(line) && loads(line)))
        for (let i = to; i < text.length; i++) {
            if (/^_\w+::?\s*$/.test(text[i]) || /\$:\s*$/.test(text[i])) break;
            if (!isInstruction(text[i])) continue;
            if (!/^\s*ld\b/.test(text[i])) break;
            if (loads(text[i])) at = i + 1;
        }
    return addressFrom(at + 1);
}

// The .cdb names one register for a variable's whole life, but SDCC moves it
// about. Its assembly with --i-code-in-asm tells each intermediate
// instruction's operands with their registers, and the source's name where
// one is still known ("{ sir@ _area_p_10000_8}[c b ]"). From it: name
// ("area_p") → [{from, to, registers}], the addresses at which the variable
// is in these registers: from after the instruction that writes it to the
// last that reads it, cut where another value goes into one of them. Within
// an intermediate instruction's code the registers are in use, so the ranges
// hold only at `points`, the addresses where one begins.
function liveRanges(asm, asmLines) {
    const ranges = new Map(), points = new Set();
    const address = new Map(asmLines), last = Math.max(0, ...address.keys());
    const addressFrom = n => { while (n <= last && !address.has(n)) n++; return address.get(n); };
    const OPERAND = /(iTemp\d+) \[k\d+ lr\d+:\d+[^\]]*\]\{[^}]*\}\{[^}]*\}(?:\{ sir@ _(\w+?)_\d+_\d+\})?\[([^\]]*)\]/g;
    const text = asm.split(/\r?\n/);
    let open = new Map(); // iTemp → {name, registers, from, to}
    const close = temp => {
        const r = open.get(temp);
        open.delete(temp);
        if (!r || r.to === undefined) return;
        if (!ranges.has(r.name)) ranges.set(r.name, []);
        ranges.get(r.name).push({ from: r.from, to: r.to, registers: r.registers });
    };
    const closeAll = () => [...open.keys()].forEach(close);
    for (let i = 0; i < text.length; i++) {
        if (/^_\w+::?\s*$/.test(text[i]) || /^\s*\.area\b/.test(text[i])) closeAll(); // the next function
        const ic = /^\s*;ic:\d+:\s*(.*)$/.exec(text[i]);
        if (!ic) continue;
        const here = addressFrom(i + 1);
        let next = i + 1;
        while (next < text.length && !/^\s*;ic:/.test(text[next])) next++;
        const after = addressFrom(next + 1);
        if (here === undefined) continue;
        points.add(here);
        const operands = [...ic[1].matchAll(OPERAND)].map(m => ({ at: m.index, temp: m[1], name: m[2], registers: m[3].trim().split(/\s+/).filter(Boolean) }));
        // The result stands first, before " = " or " := "; a write through a pointer ("*(…) = ") only reads.
        const target = operands.length && operands[0].at === 0 && /^iTemp\d+ .*?\] :?= /.test(ic[1]) ? operands[0] : undefined;
        for (const o of operands)
            if (o !== target && open.has(o.temp)) open.get(o.temp).to = here;
        if (!target) continue;
        for (const [temp, r] of [...open])
            if (temp === target.temp || r.registers.some(x => target.registers.includes(x))) close(temp);
        const from = after === undefined ? undefined : loaded(text, i + 1, next, target.registers, addressFrom);
        if (target.name && target.registers.length && from !== undefined && target.registers.every(r => /^(a|b|c|d|e|h|l|iyl|iyh)$/.test(r)))
            open.set(target.temp, { name: target.name, registers: target.registers, from, to: undefined });
    }
    closeAll();
    return { ranges, points };
}

// ── The program ─────────────────────────────────────────────────────────

// Reads the link `ihx`. `sources`: the C files' absolute paths; `includes`:
// the folders their headers are in; `asm`: module → its .asm file.
function load(ihx, { sources = [], includes = [], asm = new Map() } = {}) {
    const stem = ihx.slice(0, -path.extname(ihx).length);
    const program = readIhx(ihx);
    const { labels, areas } = readNoi(stem + '.noi');
    const cdb = readCdb(stem + '.cdb');
    const end = program.start + program.data.length;
    const byte = a => program.data[a - program.start];

    // Functions: `lo` to `hi`, its last byte. SDCC labels the end, the RET or
    // a last jump, but not of a function that takes its own arguments off the
    // stack or is __naked: those go up to the next name, of the linker's (the
    // global ones) or of a function.
    const compiled = cdb.functions.filter(f => cdb.addresses.has(f.key));
    labels.push(...compiled.map(f => cdb.addresses.get(f.key)));
    labels.sort((a, b) => a - b);
    const functions = compiled.map(f => {
        const lo = cdb.addresses.get(f.key), last = cdb.addresses.get('X' + f.key);
        const next = labels.find(a => a > lo);
        const hi = last !== undefined ? (byte(last) === RET ? last : byte(last) === JP ? last + 2 : last)
            : (next === undefined || next > end ? end : next) - 1;
        return { ...f, lo, hi };
    }).sort((a, b) => a.lo - b.lo);
    const functionAt = a => functions.find(f => a >= f.lo && a <= f.hi);

    for (const v of cdb.variables) {
        const a = cdb.addresses.get(v.key);
        if (a !== undefined && !['R', 'B', 'I', 'J'].includes(v.space)) v.address = a;
    }
    const points = new Set();
    for (const [module, file] of asm) {
        if (!fs.existsSync(file)) continue;
        const { ranges, points: at } = liveRanges(readText(file), cdb.asmLines.get(module) || []);
        at.forEach(a => points.add(a));
        for (const v of cdb.variables)
            if (v.registers && v.module === module) v.live = ranges.get(`${v.in}_${v.name}`) || [];
    }

    // Lines: each from its label up to the next label or the function's end.
    const paths = new Map(sources.map(p => [path.basename(p), p]));
    const find = name => {
        if (!paths.has(name)) paths.set(name, includes.map(d => path.join(d, name)).find(p => fs.existsSync(p)));
        return paths.get(name);
    };
    const files = [], lines = [];
    const starts = [...new Set([...cdb.lines.map(l => l.start), ...functions.map(f => f.lo)])].sort((a, b) => a - b);
    const byStart = new Map(cdb.lines.map(l => [l.start, l])); // of several at one address the last
    for (const [start, l] of [...byStart].sort((a, b) => a[0] - b[0])) {
        const f = functionAt(start), file = find(l.file);
        if (!f || !file) continue;
        const next = starts.find(a => a > start);
        const stop = Math.min(next === undefined ? f.hi + 1 : next, f.hi + 1);
        let source = files.indexOf(file);
        if (source < 0) source = files.push(file) - 1;
        f.lines.push({ start, end: stop, line: l.line, block: l.block, path: file });
        lines.push([0, start, stop - start, source, l.line, 1]);
    }

    // The first line of a function's body: one that sets up a frame has a
    // line of its own for that, the function's head.
    const bodyOf = f => {
        const first = f.lines[0], head = byte(f.lo);
        return first && first.start === f.lo && (head === 0xDD || head === 0xCD) && f.lines[1] ? f.lines[1] : first;
    };
    const main = functions.find(f => f.name === 'main' && !f.isStatic);
    const stop = main && bodyOf(main);

    const dir = path.dirname(path.resolve(ihx));
    const symbols = new Map();
    const symbol = (name, value, source = 0, line = 1) => {
        if (!symbols.has(name)) symbols.set(name, { name, value, bank: null, output: 0, kind: 'label', source, line });
    };
    for (const f of functions)
        if (f.lines.length) symbol(f.name, f.lo, files.indexOf(f.lines[0].path), f.lines[0].line);
    for (const v of cdb.variables)
        if (v.address !== undefined && !v.in && !v.name.startsWith('__')) symbol(v.name, v.address);

    const record = {
        format: 'calcu-asm-debug', version: 1, tool: 'sdcc', cpu: 'z80', machines: ['pc1600'], mem: {},
        entry: program.start, entry_bank: null, usage: [],
        breakpoints: stop ? [{ value: stop.start, bank: null }] : [],
        sources: files.map((p, id) => ({ id, path: path.relative(dir, p), md5: md5(fs.readFileSync(p)) })),
        outputs: [{ bank: null, number: null, file: path.basename(stem) + '.bin', start: program.start, size: program.data.length,
                    md5: md5(program.data), data: program.data.toString('base64') }],
        lines_fields: ['output', 'run_addr', 'len', 'source', 'line', 'col'], lines, phases: [],
        symbols: [...symbols.values()],
    };
    // A struct's size is told only where a variable has it as its type: from its fields else.
    const sizeOf = t => {
        if (t.kind === 'struct' && !t.size) t.size = (cdb.structs.get(`${t.module}$${t.tag}`) || []).reduce((n, f) => Math.max(n, f.offset + (sizeOf(f.type) || 0)), 0);
        if (t.kind === 'array') t.size = t.count * sizeOf(t.of);
        if (t.kind === 'pointer' && !t.sized) { t.sized = true; sizeOf(t.of); }
        return t.size;
    };
    for (const v of [...cdb.variables, ...[...cdb.structs.values()].flat()]) sizeOf(v.type);
    const ends = new Map(functions.map(f => [f.lo, f.hi]));
    return { record, dir, program, files, functions, functionAt, variables: cdb.variables, structs: cdb.structs, points,
             stack: new StackDepths(program, lo => ends.get(lo)), overlap: overlap(program, areas) };
}

module.exports = { load, parseType, liveRanges, overlap };
