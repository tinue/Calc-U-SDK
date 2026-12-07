// What a cuasm assembly knows about names, for the editor (go to
// definition, references, hover, include links): built from one answer of
// cuasm-wasm (its symbols, references, includes and sources; Calc-U-Asm's
// crates/cuasm-wasm/src/lib.rs documents them). Plain Node, no vscode.
//
// Places are as cuasm gives them: absolute file, 1-based line, 1-based
// column and length in bytes.
'use strict';

// A symbol's place, made by an expansion (`NAME#N.x`, defined at the call):
// not a place to click on, the call's names are.
const fromExpansion = s => s.name.includes('#');

function buildIndex(answer) {
    const sources = answer.sources || [];
    const symbols = answer.symbols || [];
    const byFile = new Map(); // file → [{line, col, len, symbol, def}]
    const uses = new Map();   // symbol → [{file, line, col, len}]
    const add = (place, symbol, def) => {
        const file = sources[place.source];
        if (!file) return;
        const entry = { file, line: place.line, col: place.col, len: place.len, symbol, def };
        if (!byFile.has(file)) byFile.set(file, []);
        byFile.get(file).push(entry);
        return entry;
    };
    symbols.forEach((s, i) => { if (!fromExpansion(s)) add(s, i, true); });
    for (const r of answer.references || []) {
        const e = add(r, r.symbol, false);
        if (!e) continue;
        if (!uses.has(r.symbol)) uses.set(r.symbol, []);
        uses.get(r.symbol).push(e);
    }
    const includes = new Map(); // file → [{line, col, len, path, binary}]
    for (const i of answer.includes || []) {
        const file = sources[i.source];
        if (!file) continue;
        if (!includes.has(file)) includes.set(file, []);
        includes.get(file).push({ line: i.line, col: i.col, len: i.len, path: i.path, binary: i.binary });
    }

    // The name at a place (`col` a byte column): a use before a definition,
    // the narrowest first.
    function at(file, line, col) {
        const hits = (byFile.get(file) || []).filter(e => e.line === line && col >= e.col && col < e.col + e.len);
        hits.sort((a, b) => (a.def - b.def) || (a.len - b.len));
        return hits[0];
    }

    // Where a symbol is defined: {file, line, col, len}, or undefined.
    function definition(symbol) {
        const s = symbols[symbol];
        const file = s && sources[s.source];
        return file ? { file, line: s.line, col: s.col, len: s.len } : undefined;
    }

    return {
        at,
        definition,
        symbol: i => symbols[i],
        uses: symbol => uses.get(symbol) || [],
        includes: file => includes.get(file) || [],
        reads: file => sources.includes(file),
    };
}

// A value as the source writes it, with its decimal value: 0x7C01 (31745);
// below 10 (and negative) only the decimal.
function formatValue(v) {
    if (v === null || v === undefined) return '';
    if (v < 10) return String(v);
    return `0x${v.toString(16).toUpperCase().padStart(v > 0xFF ? 4 : 2, '0')} (${v})`;
}

// The hover's text, in Markdown: what the name is, its value and bank, where
// it is defined (`where`: the place as the caller shows it).
function describe(s, where) {
    const code = t => '`' + t + '`';
    let head;
    switch (s.kind) {
    case 'macro':
        head = `macro ${code(['.macro', s.name, (s.params || []).join(', ')].filter(Boolean).join(' '))}`;
        break;
    case 'param':
        head = `parameter ${code(s.name)} of macro ${code(s.macro)}`;
        break;
    case 'macro-local':
        head = `local label ${code(s.name)} of macro ${code(s.macro)}: each expansion has its own`;
        break;
    default: {
        const what = { label: 'label', local: 'local label', const: 'constant' }[s.kind] || s.kind;
        head = `${what} ${code(s.name)} = ${code(formatValue(s.value))}`;
        if (s.bank !== null && s.bank !== undefined) head += `, bank ${s.bank}`;
    }
    }
    return where ? `${head}\n\ndefined at ${where}` : head;
}

// The names of a machine's ROM sources, from their assemblies' answers:
// name → [{file, line, col, len, kind, value}].
function romNames(answers) {
    const names = new Map();
    for (const a of answers)
        for (const s of a.symbols || []) {
            if (!['label', 'const'].includes(s.kind) || !a.sources[s.source]) continue;
            if (!names.has(s.name)) names.set(s.name, []);
            names.get(s.name).push({ file: a.sources[s.source], line: s.line, col: s.col, len: s.len, kind: s.kind, value: s.value });
        }
    return names;
}

// Where the ROM sources define an include's name: its label (the one of
// the include's value, when several banks have one: the value may also be
// a far call's slot, the label then sits on the routine in its bank), else
// a constant of that value (system RAM, I/O). Undefined when none has it.
function romPlace(names, name, value) {
    const all = names.get(name) || [];
    const labels = all.filter(e => e.kind === 'label');
    return labels.find(e => e.value === value) || labels[0] || all.find(e => e.value === value);
}

module.exports = { buildIndex, formatValue, describe, romNames, romPlace };
