// C programs in the extension: what a launch configuration's `build` with
// "compiler": "sdcc" names ({makefile, target, variant}) is built by
// sdccBuild.js and goes to the app in memory, as a cuasm source does
// (calcuDebug.js); SDCC's messages go to the Problems view.
'use strict';
const path = require('path');
const vscode = require('vscode');
const { SdccBuild, findMakefile } = require('./sdccBuild');
const { expandHome } = require('./sdk');

const COMPILER = 'sdcc';

// `type`: the product's debug type, also the settings' prefix.
function cPrograms(type) {
    const setting = key => vscode.workspace.getConfiguration(type).get(key) || '';
    let storage = '', problems;

    // The programs of the sessions about to start: their Makefile and name → info.
    const programs = new Map();
    const key = build => JSON.stringify([build.makefile, build.target]);

    const isSource = file => /\.[ch]$/i.test(file);
    const isC = config => !!(config.build && config.build.compiler);

    // The `build` for a C source in the editor: its Makefile's.
    function buildOf(file) {
        const folder = vscode.workspace.getWorkspaceFolder(vscode.Uri.file(file));
        const makefile = findMakefile(file, folder ? folder.uri.fsPath : path.dirname(file));
        if (!makefile) throw new Error(`No Makefile for ${path.basename(file)}, in its folder or above it: a C program is built with make`);
        return { compiler: COMPILER, makefile };
    }

    function builder({ compiler, makefile }) {
        if (compiler !== COMPILER) throw new Error(`"build.compiler" is "${COMPILER}", not "${compiler}"`);
        if (!makefile) throw new Error('"build.makefile" is missing');
        const sdk = setting('pc1600SdkPath');
        return new SdccBuild({ makefile, sdccPath: expandHome(setting('sdccPath')), storage, variables: sdk ? { PC1600_SDK: expandHome(sdk) } : {} });
    }

    // The program's name: `target`, the only one of the Makefile, or the one
    // the user picks; undefined when they pick none.
    async function target(build) {
        const names = (await builder(build).programs()).map(p => p.name);
        if (build.target) {
            if (!names.includes(build.target)) throw new Error(`"build.target": ${build.makefile} links ${names.join(', ')}, not ${build.target}`);
            return build.target;
        }
        return names.length === 1 ? names[0] : vscode.window.showQuickPick(names, { placeHolder: 'The program to debug' });
    }

    // The messages of the sources just compiled replace their old ones; an
    // error is shown wherever it is.
    function show({ diagnostics = [], compiled = [] }) {
        const files = new Map(compiled.map(f => [f, []]));
        for (const d of diagnostics) {
            if (!files.has(d.file)) files.set(d.file, []);
            const line = Math.max(0, d.line - 1);
            const shown = new vscode.Diagnostic(new vscode.Range(line, 0, line, Number.MAX_SAFE_INTEGER), d.message,
                d.severity === 'error' ? vscode.DiagnosticSeverity.Error : vscode.DiagnosticSeverity.Warning);
            shown.source = COMPILER;
            if (d.code !== undefined) shown.code = d.code;
            files.get(d.file).push(shown);
        }
        for (const [file, list] of files) problems.set(vscode.Uri.file(file), list);
    }

    // Builds for a session: {program: {debugInfo, debugInfoDir}, info, defaults}.
    // `defaults`, for what the configuration's `program` leaves out: code in
    // page 2 (8000-BFFF) is in the extension memory S0, bank 0. The ROM has
    // another bank there while the app loads, and without the bank named the
    // app takes the program's lines for another build's.
    async function build(configured) {
        const sdcc = builder(configured);
        // make reads the disk: what is on the screen goes there first.
        for (const doc of vscode.workspace.textDocuments)
            if (doc.isDirty && doc.uri.scheme === 'file' && !path.relative(sdcc.dir, doc.uri.fsPath).startsWith('..')) await doc.save();
        try {
            show(await sdcc.make());
        } catch (err) {
            show(err);
            throw err;
        }
        const program = (await sdcc.programs()).find(p => p.name === configured.target);
        if (!program) throw new Error(`${configured.makefile} links no ${configured.target}.ihx`);
        const { info, variant, note } = await sdcc.build(program, configured.variant || setting('cBuild') || 'variables');
        if (note) vscode.window.showWarningMessage(note);
        info.title = `${program.name}: the ${variant} build` + (variant === 'variables' ? ' (variables in memory; larger than the program as make builds it)' : '');
        const { start } = info.program;
        return { program: { debugInfo: info.record, debugInfoDir: info.dir }, info, defaults: start >= 0x8000 && start < 0xC000 ? { bank: 0 } : {} };
    }

    return {
        isSource, isC, buildOf, target, build,
        starting: (configured, info) => programs.set(key(configured), info),
        started: configured => (configured && configured.compiler ? programs.get(key(configured)) : undefined),
        activate(context) {
            storage = path.join(context.globalStorageUri.fsPath, 'c');
            problems = vscode.languages.createDiagnosticCollection(COMPILER);
            context.subscriptions.push(problems);
        },
    };
}

module.exports = { cPrograms };
