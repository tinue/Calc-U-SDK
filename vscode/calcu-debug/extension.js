// The Calc-U debugger extension for VS Code: one table per product
// (Calc-U-1403 and Calc-U-1600: machines, assemblers, presets, templates)
// and one shared code path, calcuDebug.js. Each product keeps its own debug
// type, port and settings (c1403.*, c1600.*), so existing launch.json files
// keep working.
const vscode = require('vscode');
const path = require('path');
const { debuggerExtension, setting, shellQuote } = require('./calcuDebug');
const sdk = require('./sdk');

// Step Into stops only outside the ROM's bank switching; this one stops in
// it too (the DAP's stepIn with verbose). Where a product has no such code
// it is the same as Step Into.
function stepInVerbose(session) {
    const item = vscode.debug.activeStackItem;
    const threadId = item && item.session === session && item.threadId ? item.threadId : 1;
    session.customRequest('stepIn', { threadId, verbose: true })
        .then(undefined, err => vscode.window.showErrorMessage(`Step Into (Verbose): ${err.message || err}`));
}

// ── Calc-U-1403: SC61860, cuasm (sc61 for older projects) ───────────────

// cuasm --debug writes <name>.bin, <name>.dbg.json (the listing) and, with
// `.machine pc1403` in the source, <name>.tap into the source's folder. It
// runs as a process, without a shell, so it works on Windows too. Given
// the source's absolute path it names every file in its diagnostics
// (file:line:col: error|warning|note: text) by its absolute path; it exits
// 1 on an error and then writes nothing.
function cuasmCommand(assembler, { file }) {
    return {
        command: sdk.tool(sdk.exe('cuasm'), { setting: setting('c1403', 'cuasmPath'), env: 'CALCU_CUASM' }),
        args: ['--debug', file],
    };
}

// sc61 (until Calc-U-SDK 0.1.0) writes <name>.bin and <name>.lst into the source's folder.
//
// sc61's exit status says nothing (2 after a clean run, 0 after some
// errors), so the run counts as good only when it reports "NO ERRORS
// FOUND". It stops at the first error and prints it as "LINE:<n> ERROR
// CODE:<c> <text>", the line of the main source (an error in an INCLUDEd
// file names the INCLUDE line); the line gets the source's absolute path
// for the problem matcher. The old .bin goes first, as sc61 writes none
// after an error.
function sc61Command(assembler, { base, name }) {
    const q = shellQuote;
    const sc61 = q(sdk.tool('sc61', { setting: setting('c1403', 'sc61Path'), env: 'CALCU_SC61' }));
    return `command -v ${sc61} >/dev/null 2>&1 || { echo ${q('sc61 not found: run the SDK\'s install.sh, or set c1403.sc61Path to your sc61.')}; exit 1; }; ` +
        `rm -f ${q(name + '.bin')}; ` +
        `out=$(${sc61} ${q(base)} /b 2>&1); ` +
        `printf '%s\\n' "$out" | F="$PWD"/${q(base)} awk ` +
        q('/^LINE:[0-9]+ ERROR CODE:/ { n = substr($0, 6); i = index(n, " "); $0 = ENVIRON["F"] ":" substr(n, 1, i - 1) ":" substr(n, i) } { print }') +
        `; case "$out" in *"NO ERRORS FOUND"*) ;; *) exit 1 ;; esac`;
}

const calcu1403 = debuggerExtension({
    type: 'c1403',
    title: 'Calc-U-1403',
    port: 32140,
    minVersion: '0.2.0',
    presetFormat: 2,
    machines: {
        pc1403h: { label: 'PC-1403H', assembler: 'cuasm', listing: '.dbg.json', presets: ['.pc1403h'], preset: 'debug-pc1403h.pc1403h' },
    },
    sources: /\.(asm|s)$/i,
    assemblers: ['cuasm', 'sc61'],
    assembleCommand: (assembler, files) => (assembler === 'cuasm' ? cuasmCommand : sc61Command)(assembler, files),
    commands: { stepInVerbose },
    romMachines: ['pc1403'],
    targets: [
        { id: 'pc1403h-program', machine: 'pc1403', label: 'PC-1403H program', detail: 'SC61860 code loaded at &8030, BASIC moved behind it (cuasm)',
          assembler: 'cuasm', preset: 'debug.pc1403h', name: 'main', includes: ['PC1403.inc'] },
    ],
});

// ── Calc-U-1600: Z80 (zasm), LH5801/LH5803 (sdaslh5801) ─────────────────

// sdaslh5801, sdld and makebin; the setting names their folder.
function sdccTool(name) {
    const dir = setting('c1600', 'sdccBinPath');
    return sdk.tool(name, { setting: dir && path.join(dir, name), env: 'CALCU_SDCC_BIN', envIsDir: true });
}

// Paths are absolute so the problem matchers find the file whatever the
// task's folder.
function c1600Command(assembler, { file, name }) {
    const q = shellQuote;
    if (assembler === 'zasm') {
        const zasm = sdk.tool('zasm', { setting: setting('c1600', 'zasmPath'), env: 'CALCU_ZASM' });
        // The zasm matcher takes the file from the "in file x.asm:" line
        // before each error. zasm names files relative to the source's
        // folder (the task's cwd), so they are made absolute here; the echo
        // covers a zasm that prints no header for the main file.
        return `set -o pipefail; echo ${q(`in file ${file}:`)}; ${q(zasm)} -uwy ${q(file)} ${q(name + '.lst')} ${q(name + '.bin')} 2>&1` +
            ` | sed "s|^in file \\([^/].*\\):\$|in file $PWD/\\1:|"`;
    }
    // sdaslh5801 -> sdld (writes the .rst with linked addresses) -> makebin;
    // the .org of the source sets the address, -s covers code up to FFFFH.
    return `${q(sdccTool('sdaslh5801'))} -plosgff ${q(file)}` +
        ` && printf -- '-muwx\\n-i %s\\n%s.rel\\n\\n-e\\n' ${q(name)} ${q(name)} > ${q(name + '.lnk')}` +
        ` && ${q(sdccTool('sdld'))} -nf ${q(name)}` +
        ` && ${q(sdccTool('makebin'))} -p -s 65536 -o 0x$(head -1 ${q(name + '.ihx')} | cut -c4-7) ${q(name + '.ihx')} ${q(name + '.bin')}`;
}

const calcu1600 = debuggerExtension({
    type: 'c1600',
    title: 'Calc-U-1600',
    port: 32168,
    minVersion: '1.0.0',
    presetFormat: 2,
    machines: {
        pc1600: { label: 'PC-1600', assembler: 'zasm', listing: '.lst', presets: ['.pc1600'], preset: 'debug-pc1600.pc1600' },
        pc1500a: { label: 'PC-1500A', assembler: 'sdas', listing: '.rst', presets: ['.pc1500a', '.pc1500'], preset: 'debug-pc1500a.pc1500a' },
    },
    sources: /\.(asm|s|z80|a80)$/i,
    assemblers: ['zasm', 'sdas'],
    assembleCommand: c1600Command,
    commands: { stepInVerbose },
    romMachines: ['pc1600', 'pc1500'],
    targets: [
        { id: 'pc1600-program', machine: 'pc1600', label: 'PC-1600 program', detail: 'Z80 code loaded at C0C5H (zasm)',
          assembler: 'zasm', preset: 'debug.pc1600', name: 'main', includes: ['PC1600.inc'] },
        { id: 'pc1500a-program', machine: 'pc1500', label: 'PC-1500A program', detail: 'LH5801 code loaded at &7C01 (sdaslh5801)',
          assembler: 'sdas', preset: 'debug.pc1500a', name: 'main', includes: [] },
        { id: 'pc1600-bus-rom', machine: 'pc1600', label: 'PC-1600 ROM extension', detail: 'A ROM module in page 1, bank 6 of the 60-pin bus (zasm)',
          assembler: 'zasm', preset: 'debug.pc1600', name: 'rom', includes: [] },
        { id: 'pc1500-bus-rom', machine: 'pc1500', label: 'PC-1500 ROM extension', detail: 'RENUM, a BASIC command in a ROM at &8800 on the 60-pin bus (sdaslh5801)',
          assembler: 'sdas', preset: 'debug.pc1500a', name: 'rom', includes: ['PC1500.inc'] },
    ],
});

function activate(context) {
    calcu1403.activate(context);
    calcu1600.activate(context);
}

module.exports = { activate, deactivate() {} };
