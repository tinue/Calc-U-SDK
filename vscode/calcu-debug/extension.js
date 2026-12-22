// The Calc-U debugger extension for VS Code: one table per family
// of Calc-U-1600's models (the PC-14xx and the PC-1360; the PC-1500 and the
// PC-1600: machines, presets, templates) and one shared code path,
// calcuDebug.js. Each family has its own debug type and settings (c1403.*,
// c1600.*); the app and its port are the same. outdated.js offers to delete the launch
// configurations of an older format.
const vscode = require('vscode');
const { debuggerExtension } = require('./calcuDebug');
const outdated = require('./outdated');
const { cuasmChecker } = require('./cuasmCheck');

// Step Into stops only outside the ROM's bank switching; this one stops in
// it too (the DAP's stepIn with verbose). Where a product has no such code
// it is the same as Step Into.
function stepInVerbose(session) {
    const item = vscode.debug.activeStackItem;
    const threadId = item && item.session === session && item.threadId ? item.threadId : 1;
    session.customRequest('stepIn', { threadId, verbose: true })
        .then(undefined, err => vscode.window.showErrorMessage(`Step Into (Verbose): ${err.message || err}`));
}

// ── The PC-14xx and the PC-1360: SC61860, cuasm ─────────────────────────────────────────

// cuasm runs inside the extension, in WebAssembly (cuasm.js, cuasmCheck.js):
// F5 sends the program to the emulator in memory and edits go into the
// running machine (edit and continue), writing nothing; the build task
// writes what `cuasm --debug` writes, <name>.bin and <name>.dbg.json (the
// listing), into the source's folder; nothing on an error. cuasm writes no
// tape or header: `sde put <name>.asm` sends the source in the form its
// `.machine` loads. Its diagnostics go to the
// Problems view, also while typing. PC1403.inc (and PC1401.inc, PC1421.inc,
// PC1360.inc) come from the SDK's machines/<machine>/include/, the project
// has no copy.
const cuasm1403 = cuasmChecker('c1403', { machines: ['pc1360', 'pc1401', 'pc1402', 'pc1403', 'pc1403h', 'pc1421'], cpus: ['sc61860'] });

const calcu1403 = debuggerExtension({
    type: 'c1403',
    title: 'Calc-U-1600',
    label: 'Calc-U-1600 (PC-14xx/1360)',
    port: 32168,
    minVersion: '1.1.0',
    presetFormat: 2,
    machines: {
        // By the source's `.machine` name.
        pc1403h: { label: 'PC-1403H', presets: ['.pc1403h'], preset: 'debug-pc1403h.pc1403h' },
        pc1403: { label: 'PC-1403', presets: ['.pc1403'], preset: 'debug-pc1403.pc1403' },
        pc1401: { label: 'PC-1401', presets: ['.pc1401'], preset: 'debug-pc1401.pc1401' },
        pc1402: { label: 'PC-1402', presets: ['.pc1402'], preset: 'debug-pc1402.pc1402' },
        pc1360: { label: 'PC-1360', presets: ['.pc1360'], preset: 'debug-pc1360.pc1360' },
    },
    sources: /\.asm$/i,
    cuasm: cuasm1403,
    commands: { stepInVerbose },
    targets: [
        { id: 'pc1403h-program', machine: 'pc1403', label: 'PC-1403H program', detail: 'SC61860 code loaded at &8030, BASIC moved behind it (cuasm)' },
    ],
});

// ── The PC-1500 and the PC-1600: Z80, LH5801/LH5803, cuasm ──────────────────────────────

// cuasm as for the PC-14xx: the PC-1600's Z80 (`.cpu z80`, `.machine
// pc1600`), LH5801 sources (`.cpu lh5801`, `.machine pc1500a`) and the
// PC-1600's LH5803 (`.cpu lh5803`); the build writes the plain bytes, as
// there (sde adds the PC-1600 or CE-158 header).
// PC1600.inc, PC1500.inc and the LH5803 includes come from the SDK's
// machines/pc1600/include/ and machines/pc1500/include/.
const cuasm1600 = cuasmChecker('c1600', { machines: ['pc1500', 'pc1500a', 'pc1600'], cpus: ['z80', 'lh5801', 'lh5803'] });

const calcu1600 = debuggerExtension({
    type: 'c1600',
    title: 'Calc-U-1600',
    port: 32168,
    minVersion: '1.0.0',
    presetFormat: 2,
    machines: {
        // By the source's `.machine` name.
        pc1600: { label: 'PC-1600', presets: ['.pc1600'], preset: 'debug-pc1600.pc1600' },
        pc1500a: { label: 'PC-1500A', presets: ['.pc1500a'], preset: 'debug-pc1500a.pc1500a' },
        pc1500: { label: 'PC-1500', presets: ['.pc1500'], preset: 'debug-pc1500.pc1500' },
    },
    sources: /\.asm$/i,
    // C programs: SDCC and a Makefile on pc1600-sdk (cPrograms.js).
    c: { machine: 'pc1600' },
    cuasm: cuasm1600,
    commands: { stepInVerbose },
    targets: [
        { id: 'pc1600-program', machine: 'pc1600', label: 'PC-1600 program', detail: 'Z80 code loaded at C0C5H (cuasm)' },
        { id: 'pc1600-c-program', machine: 'pc1600', c: true, label: 'PC-1600 program in C', detail: 'Z80 code loaded at D000H (SDCC, make, pc1600-sdk)' },
        { id: 'pc1500a-program', machine: 'pc1500', label: 'PC-1500A program', detail: 'LH5801 code loaded at &7C01 (cuasm)' },
        { id: 'pc1600-bus-rom', machine: 'pc1600', label: 'PC-1600 ROM extension', detail: 'A ROM module in page 1, bank 6 of the 60-pin bus (cuasm)' },
        { id: 'pc1500-bus-rom', machine: 'pc1500', label: 'PC-1500 ROM extension', detail: 'RENUM, a BASIC command in a ROM at &8800 on the 60-pin bus (cuasm)' },
    ],
});

function activate(context) {
    calcu1403.activate(context);
    calcu1600.activate(context);
    outdated.activate(context);
}

module.exports = { activate, deactivate() {} };
