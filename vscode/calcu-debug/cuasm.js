// cuasm in WebAssembly (Calc-U-Asm's cuasm-wasm), the assembler the
// extension runs in its own process: no cuasm program, no shell, the same
// files and diagnostics as `cuasm` gives (Calc-U-Asm proves it before each of
// its releases). Plain Node, no vscode: tools/check runs it too.
//
// The module is the .vsix's cuasm/ folder (package_vscode_extension.py),
// else the SDK's toolchain/wasm (install.sh), for the extension run from the
// SDK's checkout.
//
// assemble(file, {read, files, ...}) answers with
//   {ok, exit, error, diagnostics: [{severity, file, line, col, len,
//   message, notes}], rendered, sources, files: [{path, base64}]}
// (lines and columns 1-based, columns in bytes; Calc-U-Asm's
// crates/cuasm/src/request.rs documents the request and the answer).
// `read(path)` gives a file's text when the caller has a newer one than the
// disk (an open editor), else undefined; the disk is read then.
'use strict';
const fs = require('fs');
const path = require('path');

const FILES = ['cuasm_wasm.js', 'cuasm_wasm_bg.wasm'];

let loaded = null; // the module

// The first folder of `dirs` that holds the module; throws when none does.
function load(dirs) {
    if (loaded) return loaded;
    const dir = dirs.find(d => d && FILES.every(f => fs.existsSync(path.join(d, f))));
    if (!dir)
        throw new Error(`cuasm-wasm not found (looked in ${dirs.filter(Boolean).join(', ')}): run the SDK's ./install.sh`);
    loaded = require(path.join(dir, 'cuasm_wasm.js'));
    return loaded;
}

// The folders the module may be in: the extension's own, then the SDK's.
function folders(extensionPath, filesRoot) {
    return [path.join(extensionPath, 'cuasm'), path.join(filesRoot, 'toolchain', 'wasm')];
}

function readDisk(p) {
    try { return fs.readFileSync(p); } catch { return null; }
}

// The values a source's text gives a directive, in lower case, every line's list.
function directiveValues(text, name) {
    const lines = text.matchAll(new RegExp(`^[ \\t]*\\.${name}[ \\t]+([^;\\r\\n]*)`, 'gim'));
    return [...new Set([...lines].flatMap(m => m[1].split(',')).map(v => v.trim().toLowerCase()).filter(Boolean))];
}

// Assembles `file` (absolute) as `cuasm --debug file` would; `files: false`
// only assembles (diagnostics). Other request fields pass through.
function assemble(module, file, { read, files = true, debug = true, ...rest } = {}) {
    const request = { source: file, cwd: path.dirname(file), debug, files, ...rest };
    const reader = p => {
        const text = read && read(p);
        return text !== undefined && text !== null ? text : readDisk(p);
    };
    return JSON.parse(module.assemble(JSON.stringify(request), reader));
}

// Writes an answer's files; returns their paths.
function writeFiles(answer) {
    for (const f of answer.files) fs.writeFileSync(f.path, Buffer.from(f.base64, 'base64'));
    return answer.files.map(f => f.path);
}

// What the module assembles: {version, cpus, machines}.
function capabilities(module) {
    return JSON.parse(module.capabilities());
}

// An answer's program for a debug session, in memory (Calc-U's docs/DAP.md,
// Build & Load, *In memory*): {debugInfo, debugInfoDir}, the .dbg.json
// record with each output's bytes in `data`; nothing of it is written. The
// answer comes from a request with `debug`; undefined without a record.
function inMemoryProgram(answer) {
    const record = answer.files.find(f => f.path.endsWith('.dbg.json'));
    if (!record) return undefined;
    const debugInfoDir = path.dirname(record.path);
    const debugInfo = JSON.parse(Buffer.from(record.base64, 'base64').toString('utf8'));
    debugInfo.outputs = debugInfo.outputs.map(({ loadable, ...o }) => {
        const file = answer.files.find(f => f.path === path.resolve(debugInfoDir, o.file));
        if (!file) throw new Error(`cuasm: no bytes for the output ${o.file}`);
        return { ...o, data: file.base64 };
    });
    return { debugInfo, debugInfoDir };
}

// The line edits that turn `before` into `after` (texts), for `<p>/apply`'s
// `changes`: [{line, deleted, inserted}], `line` 1-based in `before`, in
// order and apart (a kept line between two).
function lineEdits(before, after) {
    const a = before.split(/\r?\n/), b = after.split(/\r?\n/);
    let head = 0;
    while (head < a.length && head < b.length && a[head] === b[head]) head++;
    let tail = 0;
    while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
    const n = a.length - head - tail, m = b.length - head - tail;
    if (!n && !m) return [];
    // The longest common subsequence of the middles; one edit when too large.
    if (n * m > 4e6) return [{ line: head + 1, deleted: n, inserted: m }];
    const lcs = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--)
        for (let j = m - 1; j >= 0; j--)
            lcs[i][j] = a[head + i] === b[head + j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    const edits = [];
    let i = 0, j = 0, open = null;
    const close = () => { if (open) edits.push(open); open = null; };
    while (i < n || j < m) {
        if (i < n && j < m && a[head + i] === b[head + j]) { close(); i++; j++; continue; }
        if (!open) open = { line: head + i + 1, deleted: 0, inserted: 0 };
        if (j < m && (i === n || lcs[i][j + 1] >= lcs[i + 1][j])) { open.inserted++; j++; }
        else { open.deleted++; i++; }
    }
    close();
    return edits;
}

// `<p>/apply`'s `changes` from the texts the last loaded program was
// assembled from to the new ones (Maps path → text or bytes): the files in
// both whose text differs.
function sourceChanges(before, after) {
    const text = v => (typeof v === 'string' ? v : Buffer.from(v).toString('utf8'));
    const changes = [];
    for (const [p, old] of before) {
        if (!after.has(p)) continue;
        const edits = lineEdits(text(old), text(after.get(p)));
        if (edits.length) changes.push({ path: p, edits });
    }
    return changes;
}

module.exports = { load, folders, assemble, writeFiles, capabilities, inMemoryProgram, sourceChanges, directiveValues };
