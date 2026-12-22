// Where the extension finds Calc-U-SDK's files.
//
// machines/<machine>/{disasm,include,templates} and cuasm/ (cuasm in
// WebAssembly, cuasm.js): packaged into the .vsix beside this file
// (tools/package_vscode_extension.py), so they are always there. Run from
// the SDK's own folder (vscode/calcu-debug), the files are the checkout's,
// two folders up, with cuasm-wasm in its toolchain/wasm (install.sh).
const fs = require('fs');
const os = require('os');
const path = require('path');

function expandHome(p) {
    return p === '~' || p.startsWith('~/') ? path.join(os.homedir(), p.slice(1)) : p;
}

const isDir = p => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
const isFile = p => { try { return fs.statSync(p).isFile(); } catch { return false; } };

let extensionPath = '';

function init(extPath) {
    extensionPath = extPath;
}

// The folder holding machines/: the extension's own, else the checkout's.
function filesRoot() {
    if (isDir(path.join(extensionPath, 'machines'))) return extensionPath;
    return path.resolve(extensionPath, '..', '..');
}

function machineDir(machine, kind) {
    return path.join(filesRoot(), 'machines', machine, kind);
}

// The SDK's machines: the folders of machines/.
function machines() {
    const root = path.join(filesRoot(), 'machines');
    return fs.readdirSync(root).filter(m => isDir(path.join(root, m))).sort();
}

module.exports = { init, machines, machineDir, filesRoot, expandHome, isFile };
