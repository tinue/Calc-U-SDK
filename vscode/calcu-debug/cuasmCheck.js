// cuasm in the editor: builds and diagnostics while typing, through
// cuasm.js (the WebAssembly assembler). Every assembly reads open editors
// first, so what is checked and built is what is on the screen, saved or
// not.
//
// - build(file): assembles `file` and writes what `cuasm --debug file`
//   writes (<name>.bin, <name>.dbg.json and, with .machine, <name>.tap);
//   the diagnostics go to the Problems view (source "cuasm").
// - While typing (the setting <type>.checkWhileTyping, default on): shortly
//   after an edit, each main source the edited file belongs to is assembled
//   again, nothing written. A file belongs to the main sources whose last
//   assembly read it (an include); a source no assembly has read yet is
//   checked as a main source of its own when it names a .cpu or .machine
//   the module has, so sources of other assemblers (zasm, sdas) are left
//   alone.
// - Includes are found beside the including file, then in the folders of
//   the setting <type>.includeDirs, then in the SDK's include folder of each
//   of the product's machines (machines/<m>/include/): a project needs no
//   copy of PC1403.inc, and a copy beside the source wins.
'use strict';
const vscode = require('vscode');
const path = require('path');
const fs = require('fs');
const cuasm = require('./cuasm');
const sdk = require('./sdk');

const DELAY_MS = 250;

// `machines`: the SDK machines whose include folders are searched.
function cuasmChecker(type, machines = []) {
    let extensionPath = '';
    let collection;
    const sourcesOf = new Map(); // main source → the files its last assembly read
    const timers = new Map(); // main source → pending check
    let ownSource = null; // RegExp: a source that names this module's .cpu or .machine

    const module = () => cuasm.load(cuasm.folders(extensionPath, sdk.sdkRoot()));

    function includeDirs() {
        const own = vscode.workspace.getConfiguration(type).get('includeDirs') || [];
        return [...own.map(sdk.expandHome), ...machines.map(m => sdk.machineDir(m, 'include'))];
    }

    function openText(p) {
        const doc = vscode.workspace.textDocuments.find(d => d.uri.scheme === 'file' && d.uri.fsPath === p);
        return doc ? doc.getText() : undefined;
    }

    function lineText(file, line) {
        const text = openText(file) ?? (() => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } })();
        return text.split(/\r?\n/)[line - 1] || '';
    }

    // cuasm counts columns in bytes, VS Code in UTF-16 units.
    function range(file, line, col, len) {
        if (!line) return new vscode.Range(0, 0, 0, 0);
        const bytes = Buffer.from(lineText(file, line), 'utf8');
        const units = n => bytes.subarray(0, Math.max(0, n)).toString('utf8').length;
        const start = units((col || 1) - 1);
        const end = Math.max(units((col || 1) - 1 + (len || 0)), start + 1);
        return new vscode.Range(line - 1, start, line - 1, end);
    }

    const SEVERITY = { error: vscode.DiagnosticSeverity.Error, warning: vscode.DiagnosticSeverity.Warning,
                       note: vscode.DiagnosticSeverity.Information };

    // Replaces the diagnostics of every file the assembly of `main` read (and
    // of those its previous assembly read) with the answer's.
    function publish(main, answer) {
        const files = new Set([main, ...(sourcesOf.get(main) || []), ...(answer.sources || [])]);
        if (answer.sources && answer.sources.length) sourcesOf.set(main, answer.sources);
        const byFile = new Map([...files].map(f => [f, []]));
        for (const d of answer.diagnostics) {
            const file = d.file || main;
            const diag = new vscode.Diagnostic(range(file, d.line, d.col, d.len), d.message, SEVERITY[d.severity]);
            diag.source = 'cuasm';
            diag.relatedInformation = d.notes.filter(n => n.file).map(n => new vscode.DiagnosticRelatedInformation(
                new vscode.Location(vscode.Uri.file(n.file), range(n.file, n.line, n.col, n.len)), n.message));
            const unplaced = d.notes.filter(n => !n.file).map(n => n.message);
            if (unplaced.length) diag.message += `\n${unplaced.join('\n')}`;
            if (!byFile.has(file)) byFile.set(file, []);
            byFile.get(file).push(diag);
        }
        for (const [file, diags] of byFile) collection.set(vscode.Uri.file(file), diags);
    }

    // Assembles `file`, shows the diagnostics and writes the files; resolves
    // to the answer (ok false: nothing written).
    function build(file) {
        const answer = cuasm.assemble(module(), file, { read: openText, include_dirs: includeDirs() });
        publish(file, answer);
        if (answer.exit === 2) throw new Error(answer.error);
        if (answer.ok) cuasm.writeFiles(answer);
        return answer;
    }

    function check(main) {
        timers.delete(main);
        try {
            const request = { read: openText, files: false, debug: false, include_dirs: includeDirs() };
            publish(main, cuasm.assemble(module(), main, request));
        } catch (err) {
            console.error(`cuasm check of ${main}: ${err.message || err}`);
        }
    }

    function schedule(main) {
        clearTimeout(timers.get(main));
        timers.set(main, setTimeout(() => check(main), DELAY_MS));
    }

    // The main sources to check again after `doc` changed.
    function mainsOf(doc) {
        if (doc.uri.scheme !== 'file') return [];
        const p = doc.uri.fsPath;
        const mains = [...sourcesOf].filter(([, srcs]) => srcs.includes(p)).map(([m]) => m);
        if (mains.length) return mains;
        if (!ownSource) {
            try {
                const c = cuasm.capabilities(module());
                const names = list => list.filter(n => n !== 'none').map(n => n.replace(/[^\w]/g, '')).join('|');
                ownSource = new RegExp(`^[ \\t]*\\.(cpu[ \\t]+(${names(c.cpus)})|machine[ \\t]+(${names(c.machines)}))\\b`, 'im');
            } catch { return []; } // no module: the build reports that
        }
        return ownSource.test(doc.getText()) ? [p] : [];
    }

    function onDocument(doc) {
        if (!vscode.workspace.getConfiguration(type).get('checkWhileTyping', true)) return;
        for (const m of mainsOf(doc)) schedule(m);
    }

    function activate(context) {
        extensionPath = context.extensionPath;
        collection = vscode.languages.createDiagnosticCollection('cuasm');
        context.subscriptions.push(
            collection,
            vscode.workspace.onDidOpenTextDocument(onDocument),
            vscode.workspace.onDidChangeTextDocument(e => e.contentChanges.length && onDocument(e.document)),
            { dispose: () => timers.forEach(t => clearTimeout(t)) });
        vscode.workspace.textDocuments.forEach(onDocument);
    }

    return { activate, build };
}

module.exports = { cuasmChecker };
