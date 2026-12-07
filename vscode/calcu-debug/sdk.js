// Where the extension finds Calc-U-SDK's files.
//
// machines/<machine>/{disasm,include,templates}: packaged into the .vsix
// beside this file (tools/package_vscode_extension.py), so they are always
// there; run from the SDK's own folder (vscode/calcu-debug) they are the
// checkout's, two folders up.
//
// toolchain/bin, the assemblers install.sh builds: only in an SDK folder on
// disk, which is the calcu.sdkPath setting, else the folder the .vsix was
// packaged from by tools/install_vscode_extension.sh (sdk.json), else the
// checkout this extension runs from.
const vscode = require('vscode');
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

// The SDK folder on disk with a toolchain/, or '' when none is known.
function sdkRoot() {
    const set = vscode.workspace.getConfiguration('calcu').get('sdkPath');
    if (set) return expandHome(set);
    try {
        const baked = JSON.parse(fs.readFileSync(path.join(extensionPath, 'sdk.json'), 'utf8')).root;
        if (baked && isDir(baked)) return baked;
    } catch { /* a released .vsix has none */ }
    const checkout = path.resolve(extensionPath, '..', '..');
    return isDir(path.join(checkout, 'machines')) && !isDir(path.join(extensionPath, 'machines')) ? checkout : '';
}

// An assembler tool: the user's setting, else the SDK's toolchain/bin, else
// the environment variable's folder or file, else the bare name for the PATH.
function tool(name, { setting, env, envIsDir } = {}) {
    if (setting) return expandHome(setting);
    const root = sdkRoot();
    if (root) {
        const p = path.join(root, 'toolchain', 'bin', name);
        if (isFile(p)) return p;
    }
    const e = env && process.env[env];
    if (e) return envIsDir ? path.join(expandHome(e), name) : expandHome(e);
    return name;
}

// A program's file name on this platform (cuasm.exe on Windows).
function exe(name) {
    return process.platform === 'win32' ? name + '.exe' : name;
}

module.exports = { init, machineDir, sdkRoot, tool, exe, expandHome };
