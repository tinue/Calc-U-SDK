// The Calc-U debugger extension for VS Code. Calc-U-1600 runs every model it
// debugs, from the PC-1403H to the PC-1600, so there is one debug type, c1600,
// with one set of commands and settings (c1600.*). models.json has the models
// and the starting points of "Create Debug Project…" (tools/check compares it
// with the SDK's files); calcuDebug.js does the work; outdated.js offers to
// delete the launch configurations of an older format.
const { debuggerExtension } = require('./calcuDebug');
const outdated = require('./outdated');
const { cuasmChecker } = require('./cuasmCheck');
const { machines, targets } = require('./models.json');

// The `.machine` name of each model's sources: its own, where models.json gives no other.
for (const [id, m] of Object.entries(machines)) m.source ??= id;

const calcu1600 = debuggerExtension({
    type: 'c1600',
    title: 'Calc-U-1600',
    minVersion: '1.1.0',
    presetFormat: 2,
    machines,
    sources: /\.asm$/i,
    // cuasm runs inside the extension, in WebAssembly (cuasm.js, cuasmCheck.js):
    // F5 sends the program to the emulator in memory and edits go into the
    // running machine (edit and continue), writing nothing; the build task
    // writes what `cuasm --debug` writes, <name>.bin and <name>.dbg.json (the
    // listing), into the source's folder; nothing on an error. cuasm writes no
    // tape or header: `sde put <name>.asm` sends the source in the form its
    // `.machine` loads. Its diagnostics go to the Problems view, also while
    // typing. The includes (PC1403.inc, PC1600.inc, …) come from the SDK's
    // machines/<machine>/include/; the project has no copy.
    cuasm: cuasmChecker('c1600'),
    // C programs: SDCC and a Makefile on pc1600-sdk (cPrograms.js).
    c: { machine: 'pc1600' },
    targets,
});

function activate(context) {
    calcu1600.activate(context);
    outdated.activate(context);
}

module.exports = { activate, deactivate() {} };
