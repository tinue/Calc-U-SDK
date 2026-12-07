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
// crates/cuasm-wasm/src/lib.rs documents the request and the answer).
// `read(path)` gives a file's text when the caller has a newer one than the
// disk (an open editor), else undefined; the disk is read then.
'use strict';
const fs = require('fs');
const path = require('path');

const FILES = ['cuasm_wasm.js', 'cuasm_wasm_bg.wasm'];

let loaded = null; // {module, dir}

// The first folder of `dirs` that holds the module; throws when none does.
function load(dirs) {
    if (loaded) return loaded.module;
    const dir = dirs.find(d => d && FILES.every(f => fs.existsSync(path.join(d, f))));
    if (!dir)
        throw new Error(`cuasm-wasm not found (looked in ${dirs.filter(Boolean).join(', ')}): run the SDK's ./install.sh`);
    loaded = { module: require(path.join(dir, 'cuasm_wasm.js')), dir };
    return loaded.module;
}

// The folders the module may be in: the extension's own, then the SDK's.
function folders(extensionPath, sdkRoot) {
    return [path.join(extensionPath, 'cuasm'), sdkRoot && path.join(sdkRoot, 'toolchain', 'wasm')];
}

function readDisk(p) {
    try { return fs.readFileSync(p); } catch { return null; }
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

module.exports = { load, folders, assemble, writeFiles, capabilities };
