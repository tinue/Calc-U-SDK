// cuasm in the editor: builds and diagnostics while typing, through
// cuasm.js (the WebAssembly assembler). Every assembly reads open editors
// first, so what is checked and built is what is on the screen, saved or
// not.
//
// - build(file, machine): assembles `file` and writes what `cuasm --debug file`
//   writes (<name>.bin and <name>.dbg.json; no loadable file: sde adds the
//   header the .machine loads); the diagnostics go to the
//   Problems view (source "cuasm"). The Build task's way.
//   `machine`, here and below: the model to assemble for, in place of the
//   source's `.machine` (`cuasm --machine`); undefined: the source's.
// - program(file, machine): assembles `file` for a debug session, writing nothing:
//   {answer, program: {debugInfo, debugInfoDir} (the record with its bytes,
//   cuasm.js inMemoryProgram; undefined after an error), texts: Map of each
//   file read → the text or bytes the assembly read}. F5, Restart and
//   edit and continue go this way (calcuDebug.js).
// - While typing (the setting <type>.checkWhileTyping, default on): shortly
//   after an edit, each main source the edited file belongs to is assembled
//   again, nothing written. A main source with SC61860.inc, which takes
//   one model, is checked for the first its `.machine` names. A file belongs to the main sources whose last
//   assembly read it (an include); a source no assembly has read yet is
//   checked as a main source of its own when it names a CPU or machine that
//   cuasm has, so other assemblers' sources are left alone.
// - Includes are found beside the including file, then in the SDK's include
//   folder of each machine (machines/<m>/include/): a project needs no copy
//   of PC1403.inc, and a copy beside the source wins.
//   No other folder is searched: the emulators assemble a dropped source
//   with its own folder and their built-in includes only, so a project keeps
//   all its files in one folder.
// - Language features from the last assembly that read the file (the check
//   while typing's, or a build's; one now when there is none): go to
//   definition (Cmd-click, F12), find all references and hover on a label,
//   local label, constant, macro, macro parameter or macro body's label
//   (and the editor's highlighting of the name's places in the file),
//   across the program's files; the file of each .include/.incbin is a link.
//   cuasmIndex.js reads the answer. A name of the SDK's machine include
//   (PC1403.inc) goes on to where the machine's commented ROM sources
//   (machines/<m>/disasm/, cuasm sources) define it: they are assembled
//   once, the first time (those that name a CPU or machine cuasm has).
// - The language `cuasm` (highlighting, breakpoints) goes to every .asm by
//   its extension (package.json); a file of another extension gets it when
//   an assembly reads it (an include), when it is opened or the assembly
//   runs.
'use strict';
const vscode = require('vscode');
const path = require('path');
const fs = require('fs');
const cuasm = require('./cuasm');
const { buildIndex, describe, romNames, romPlace, pushTo } = require('./cuasmIndex');
const sdk = require('./sdk');

const DELAY_MS = 250;
// Every file: which are cuasm sources only the assemblies know (an include
// may have any extension).
const SELECTOR = { scheme: 'file' };
// What any cuasm main source has (a .cpu or .machine line): tested before
// the module is loaded for the exact names it has.
const CPU_OR_MACHINE = /^[ \t]*\.(cpu|machine)[ \t]/im;

// `type`: the debug type, the prefix of the settings.
function cuasmChecker(type) {
    let extensionPath = '';
    let collection;
    // main source → {sources: the files its last assembly read, index}; the
    // most recent assembly last.
    const answers = new Map();
    const timers = new Map(); // main source → pending check
    let ownSource = null; // RegExp: a source that names a CPU or machine the module has

    let loadedModule = null;
    const module = () => loadedModule ??= cuasm.load(cuasm.folders(extensionPath, sdk.filesRoot()));

    function includeDirs() {
        return sdk.machines().map(m => sdk.machineDir(m, 'include'));
    }

    function openText(p) {
        const doc = vscode.workspace.textDocuments.find(d => d.uri.scheme === 'file' && d.uri.fsPath === p);
        return doc ? doc.getText() : undefined;
    }

    // Each file's lines, kept until the current task ends: a publish or a
    // provider places many ranges in the same files.
    const fileLines = new Map();
    function lineText(file, line) {
        let lines = fileLines.get(file);
        if (!lines) {
            if (!fileLines.size) setImmediate(() => fileLines.clear());
            const text = openText(file) ?? (() => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } })();
            lines = text.split(/\r?\n/);
            fileLines.set(file, lines);
        }
        return lines[line - 1] || '';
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
        const before = answers.get(main);
        const files = new Set([main, ...(before ? before.sources : []), ...(answer.sources || [])]);
        if (answer.sources && answer.sources.length) {
            answers.delete(main);
            answers.set(main, { sources: answer.sources, index: buildIndex(answer) });
        }
        const byFile = new Map([...files].map(f => [f, []]));
        for (const d of answer.diagnostics) {
            const file = d.file || main;
            const diag = new vscode.Diagnostic(range(file, d.line, d.col, d.len), d.message, SEVERITY[d.severity]);
            diag.source = 'cuasm';
            diag.relatedInformation = d.notes.filter(n => n.file).map(n => new vscode.DiagnosticRelatedInformation(
                new vscode.Location(vscode.Uri.file(n.file), range(n.file, n.line, n.col, n.len)), n.message));
            const unplaced = d.notes.filter(n => !n.file).map(n => n.message);
            if (unplaced.length) diag.message += `\n${unplaced.join('\n')}`;
            pushTo(byFile, file, diag);
        }
        for (const [file, diags] of byFile) collection.set(vscode.Uri.file(file), diags);
        for (const doc of vscode.workspace.textDocuments)
            if (doc.uri.scheme === 'file' && (answer.sources || []).includes(doc.uri.fsPath)) claim(doc);
    }

    // Gives `doc` the cuasm language (VS Code opens it again with it).
    function claim(doc) {
        if (doc.languageId === 'cuasm' || doc.isClosed) return;
        vscode.languages.setTextDocumentLanguage(doc, 'cuasm').then(undefined, err =>
            console.error(`cuasm language for ${doc.uri.fsPath}: ${err.message || err}`));
    }

    function onOpen(doc) {
        if (readByAssembly(doc)) claim(doc);
        onDocument(doc);
    }

    // Whether an assembly read `doc`.
    function readByAssembly(doc) {
        return doc.uri.scheme === 'file' && [...answers.values()].some(a => a.sources.includes(doc.uri.fsPath));
    }

    // Assembles `file`, shows the diagnostics and writes the files; resolves
    // to the answer (ok false: nothing written).
    function build(file, machine) {
        const answer = cuasm.assemble(module(), file, { read: openText, machine, include_dirs: includeDirs() });
        publish(file, answer);
        if (answer.exit === 2) throw new Error(answer.error);
        if (answer.ok) cuasm.writeFiles(answer);
        return answer;
    }

    function program(file, machine) {
        const texts = new Map();
        const read = p => {
            let v = openText(p);
            if (v === undefined) try { v = fs.readFileSync(p); } catch { return undefined; }
            texts.set(p, v);
            return v;
        };
        const answer = cuasm.assemble(module(), file, { read, machine, formats: 'bin', include_dirs: includeDirs() });
        publish(file, answer);
        if (answer.exit === 2) throw new Error(answer.error);
        return { answer, program: answer.ok ? cuasm.inMemoryProgram(answer) : undefined, texts };
    }

    // Assembles `main` for the diagnostics. SC61860.inc takes one model: a
    // source that reads it is assembled for the first its `.machine` names.
    function assembleToCheck(main) {
        const request = { read: openText, files: false, debug: false, include_dirs: includeDirs() };
        const answer = cuasm.assemble(module(), main, request);
        if (!(answer.sources || []).some(f => path.basename(f) === 'SC61860.inc')) return answer;
        const names = cuasm.directiveValues(openText(main) ?? fs.readFileSync(main, 'utf8'), 'machine');
        return names.length > 1 ? cuasm.assemble(module(), main, { ...request, machine: names[0] }) : answer;
    }

    function check(main) {
        timers.delete(main);
        try {
            publish(main, assembleToCheck(main));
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
        const mains = [...answers].filter(([, a]) => a.sources.includes(p)).map(([m]) => m);
        if (mains.length) return mains;
        // Only a .asm is a main source by its text: a Markdown file whose code
        // blocks start lines with `.cpu z80` is not.
        return /\.asm$/i.test(p) && isOwnSource(doc.getText()) ? [p] : [];
    }

    // Whether `text` names a CPU or machine cuasm has (false without the
    // module: the build reports that).
    function isOwnSource(text) {
        if (!CPU_OR_MACHINE.test(text)) return false;
        if (!ownSource) {
            try {
                const c = cuasm.capabilities(module());
                const names = list => list.map(n => n.replace(/[^\w]/g, '')).join('|') || '(?!)';
                ownSource = new RegExp(`^[ \\t]*\\.(cpu[ \\t]+(${names(c.cpus)})|machine[ \\t]+(${names(c.machines)}))\\b`, 'im');
            } catch { return false; }
        }
        return ownSource.test(text);
    }

    // ── Language features ───────────────────────────────────────────────

    // The index of the last assembly that read `doc`; for a source of this
    // module that none has read yet, of an assembly made now.
    function indexFor(doc) {
        if (doc.uri.scheme !== 'file') return undefined;
        const p = doc.uri.fsPath;
        let found;
        for (const a of answers.values()) if (a.sources.includes(p)) found = a.index;
        if (found) return found;
        if (!mainsOf(doc).includes(p)) return undefined;
        clearTimeout(timers.get(p));
        check(p);
        return answers.has(p) ? answers.get(p).index : undefined;
    }

    // The name under the cursor: {index, entry}.
    function nameAt(doc, pos) {
        const index = indexFor(doc);
        if (!index) return undefined;
        const col = Buffer.byteLength(doc.lineAt(pos.line).text.slice(0, pos.character), 'utf8') + 1;
        const entry = index.at(doc.uri.fsPath, pos.line + 1, col);
        return entry && { index, entry };
    }

    const location = p => new vscode.Location(vscode.Uri.file(p.file), range(p.file, p.line, p.col, p.len));

    // The machine whose SDK include folder holds `file`, if any.
    function machineOfInclude(file) {
        return sdk.machines().find(m => path.dirname(file) === sdk.machineDir(m, 'include'));
    }

    const romCache = new Map(); // machine → its ROM sources' names
    function romNamesOf(machine) {
        if (romCache.has(machine)) return romCache.get(machine);
        const dir = sdk.machineDir(machine, 'disasm');
        let files = [];
        try {
            files = fs.readdirSync(dir, { recursive: true }).filter(f => /\.asm$/i.test(f)).map(f => path.join(dir, f));
        } catch { /* no ROM sources */ }
        const answers = [];
        for (const f of files) {
            try {
                if (!isOwnSource(fs.readFileSync(f, 'latin1'))) continue;
                answers.push(cuasm.assemble(module(), f, { files: false, debug: false }));
            } catch (err) {
                console.error(`cuasm: ROM source ${f}: ${err.message || err}`);
            }
        }
        const names = romNames(answers);
        romCache.set(machine, names);
        return names;
    }

    // Where a name defined in the SDK's machine include is in the ROM sources.
    function romDefinition(def, s) {
        const machine = def && machineOfInclude(def.file);
        return machine && s && romPlace(romNamesOf(machine), s.name, s.value);
    }

    const providers = {
        definition: {
            provideDefinition(doc, pos) {
                const n = nameAt(doc, pos);
                const def = n && n.index.definition(n.entry.symbol);
                if (!def) return undefined;
                const rom = romDefinition(def, n.index.symbol(n.entry.symbol));
                return location(rom || def);
            },
        },
        references: {
            provideReferences(doc, pos, context) {
                const n = nameAt(doc, pos);
                if (!n) return undefined;
                const def = n.index.definition(n.entry.symbol);
                const uses = n.index.uses(n.entry.symbol).map(location);
                return context.includeDeclaration && def ? [location(def), ...uses] : uses;
            },
        },
        // The name's places in this file, its definition marked as the write:
        // in place of VS Code's textual highlighting, which also marks words
        // in comments and strings.
        highlights: {
            provideDocumentHighlights(doc, pos) {
                const n = nameAt(doc, pos);
                if (!n) return undefined;
                const file = doc.uri.fsPath;
                const mark = (p, kind) => new vscode.DocumentHighlight(range(file, p.line, p.col, p.len), kind);
                const def = n.index.definition(n.entry.symbol);
                const uses = n.index.uses(n.entry.symbol).filter(u => u.file === file)
                    .map(u => mark(u, vscode.DocumentHighlightKind.Read));
                return def && def.file === file ? [mark(def, vscode.DocumentHighlightKind.Write), ...uses] : uses;
            },
        },
        hover: {
            provideHover(doc, pos) {
                const n = nameAt(doc, pos);
                if (!n) return undefined;
                const def = n.index.definition(n.entry.symbol);
                const s = n.index.symbol(n.entry.symbol);
                const link = p => `[${path.basename(p.file)}:${p.line}](${vscode.Uri.file(p.file).toString()}#L${p.line})`;
                const rom = romDefinition(def, s);
                const where = def && link(def) + (rom ? `, in the ROM ${link(rom)}` : '');
                const e = n.entry;
                return new vscode.Hover(new vscode.MarkdownString(describe(s, where)),
                    range(doc.uri.fsPath, e.line, e.col, e.len));
            },
        },
        links: {
            provideDocumentLinks(doc) {
                const index = indexFor(doc);
                if (!index) return [];
                return index.includes(doc.uri.fsPath).map(i =>
                    new vscode.DocumentLink(range(doc.uri.fsPath, i.line, i.col, i.len), vscode.Uri.file(i.path)));
            },
        },
    };

    function onDocument(doc) {
        if (!vscode.workspace.getConfiguration(type).get('checkWhileTyping', true)) return;
        for (const m of mainsOf(doc)) schedule(m);
    }

    function activate(context) {
        extensionPath = context.extensionPath;
        collection = vscode.languages.createDiagnosticCollection('cuasm');
        context.subscriptions.push(
            collection,
            vscode.workspace.onDidOpenTextDocument(onOpen),
            vscode.workspace.onDidChangeTextDocument(e => e.contentChanges.length && onDocument(e.document)),
            vscode.languages.registerDefinitionProvider(SELECTOR, providers.definition),
            vscode.languages.registerReferenceProvider(SELECTOR, providers.references),
            vscode.languages.registerHoverProvider(SELECTOR, providers.hover),
            vscode.languages.registerDocumentHighlightProvider(SELECTOR, providers.highlights),
            vscode.languages.registerDocumentLinkProvider(SELECTOR, providers.links),
            { dispose: () => timers.forEach(t => clearTimeout(t)) });
        vscode.workspace.textDocuments.forEach(onOpen);
    }

    return { activate, build, program };
}

module.exports = { cuasmChecker };
