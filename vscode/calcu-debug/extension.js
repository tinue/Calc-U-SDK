// The Calc-U debugger extension for VS Code: one table per product
// (Calc-U-1403 and Calc-U-1600: machines, presets, templates) and one shared
// code path, calcuDebug.js. Each product keeps its own debug type, port and
// settings (c1403.*, c1600.*). outdated.js offers to delete the launch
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

// ── Calc-U-1403: SC61860, cuasm ─────────────────────────────────────────

// cuasm runs inside the extension, in WebAssembly (cuasm.js, cuasmCheck.js):
// F5 sends the program to the emulator in memory and edits go into the
// running machine (edit and continue), writing nothing; the build task
// writes what `cuasm --debug` writes, <name>.bin, <name>.dbg.json (the
// listing) and, with `.machine pc1403` in the source, <name>.tap into the
// source's folder; nothing on an error. Its diagnostics go to the
// Problems view, also while typing. PC1403.inc comes from the SDK's
// machines/pc1403/include/, the project has no copy.
const cuasm1403 = cuasmChecker('c1403', { machines: ['pc1403'], cpus: ['sc61860'] });

const calcu1403 = debuggerExtension({
    type: 'c1403',
    title: 'Calc-U-1403',
    port: 32140,
    minVersion: '0.2.0',
    presetFormat: 2,
    machines: {
        pc1403h: { label: 'PC-1403H', assembler: 'cuasm', listing: '.dbg.json', presets: ['.pc1403h'], preset: 'debug-pc1403h.pc1403h' },
    },
    sources: /\.asm$/i,
    assemblers: ['cuasm'],
    inProcess: { cuasm: cuasm1403 },
    commands: { stepInVerbose },
    romMachines: ['pc1403'],
    targets: [
        { id: 'pc1403h-program', machine: 'pc1403', label: 'PC-1403H program', detail: 'SC61860 code loaded at &8030, BASIC moved behind it (cuasm)',
          assembler: 'cuasm' },
    ],
});

// ── Calc-U-1600: Z80, LH5801/LH5803, cuasm ──────────────────────────────

// cuasm as for Calc-U-1403: the PC-1600's Z80 (`.cpu z80`, `.machine
// pc1600`), LH5801 sources (`.cpu lh5801`, `.machine pc1500`) and the
// PC-1600's LH5803 (`.cpu lh5803`); with `.machine pc1600` the build also
// writes <name>.pc1600.bin, with `.machine pc1500` <name>.ce158.bin.
// PC1600.inc, PC1500.inc and the LH5803 includes come from the SDK's
// machines/pc1600/include/ and machines/pc1500/include/.
const cuasm1600 = cuasmChecker('c1600', { machines: ['pc1500', 'pc1600'], cpus: ['z80', 'lh5801', 'lh5803'] });

const calcu1600 = debuggerExtension({
    type: 'c1600',
    title: 'Calc-U-1600',
    port: 32168,
    minVersion: '1.0.0',
    presetFormat: 2,
    machines: {
        pc1600: { label: 'PC-1600', assembler: 'cuasm', listing: '.dbg.json', presets: ['.pc1600'], preset: 'debug-pc1600.pc1600' },
        pc1500a: { label: 'PC-1500A', assembler: 'cuasm', listing: '.dbg.json', presets: ['.pc1500a', '.pc1500'], preset: 'debug-pc1500a.pc1500a' },
    },
    sources: /\.asm$/i,
    assemblers: ['cuasm'],
    inProcess: { cuasm: cuasm1600 },
    commands: { stepInVerbose },
    romMachines: ['pc1600', 'pc1500'],
    targets: [
        { id: 'pc1600-program', machine: 'pc1600', label: 'PC-1600 program', detail: 'Z80 code loaded at C0C5H (cuasm)',
          assembler: 'cuasm' },
        { id: 'pc1500a-program', machine: 'pc1500', label: 'PC-1500A program', detail: 'LH5801 code loaded at &7C01 (cuasm)',
          assembler: 'cuasm' },
        { id: 'pc1600-bus-rom', machine: 'pc1600', label: 'PC-1600 ROM extension', detail: 'A ROM module in page 1, bank 6 of the 60-pin bus (cuasm)',
          assembler: 'cuasm' },
        { id: 'pc1500-bus-rom', machine: 'pc1500', label: 'PC-1500 ROM extension', detail: 'RENUM, a BASIC command in a ROM at &8800 on the 60-pin bus (cuasm)',
          assembler: 'cuasm' },
    ],
});

function activate(context) {
    calcu1403.activate(context);
    calcu1600.activate(context);
    outdated.activate(context);
}

module.exports = { activate, deactivate() {} };
