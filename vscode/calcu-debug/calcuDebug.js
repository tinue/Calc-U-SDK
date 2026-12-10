// The debugger glue for VS Code, one instance per Calc-U product
// (extension.js describes each and activates both). The debug adapter
// itself runs inside the emulator (a DAP server on 127.0.0.1); the
// extension connects to it and adds what makes it usable in any folder
// without copied files: ready-made configurations (debug the current
// file, reset and stop), the builds, the Build & Load / reset commands,
// user settings for the ROM listings, the SDK's ROM disassemblies as ROM
// sources, and "Create Debug Project…" (scaffold.js).
//
// A product is described by:
//   type         the debug type, also the settings' and commands' prefix
//   title        the product's name ("Calc-U-1403")
//   port         the app's default debug server port
//   machines     what "Debug current file" needs per machine: its label,
//                the presets that fit and the bundled default preset
//   sources      the source files "Debug current file" takes (a RegExp)
//   cuasm        the product's cuasm, running inside the extension
//                (cuasmCheck.js): cuasm.build(file) assembles, writes the
//                files and shows the diagnostics, returning {ok, rendered,
//                files}; cuasm.program(file) assembles for a debug session,
//                writing nothing, returning {answer, program, texts}: F5
//                then sends the program in memory and edits go into the
//                running machine (edit and continue, `<type>/apply`, on save
//                by the setting <type>.liveApply)
//   commands     the product's own commands: {name: session => …}, run on
//                the active session of this type
//   romMachines  the SDK machines whose disasm/ folders are this product's
//                ROM sources (machines/<machine>/disasm)
//   targets      what "Create Debug Project…" writes (scaffold.js)
//   minVersion   the oldest app this extension works with: the first that
//                sends the <type>/hello event after `initialized`
//   presetFormat the preset format the bundled presets and templates use
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const scaffold = require('./scaffold');
const sdk = require('./sdk');
const outdated = require('./outdated');
const { sourceChanges } = require('./cuasm');

// The assembler a configuration's `build` and the build tasks name.
const ASSEMBLER = 'cuasm';

// liveApply onEdit: how long after the last keystroke an edit goes in.
const APPLY_DELAY_MS = 500;

function setting(type, key) {
    return vscode.workspace.getConfiguration(type).get(key);
}

const { expandHome, isFile } = sdk;

const asQuotedList = values => values.map(v => `"${v}"`).join(' or ');

function expandEntry(e) {
    return typeof e === 'string' ? expandHome(e) : { ...e, path: expandHome(e.path || '') };
}

// Runs a task and resolves when it has finished; rejects on a non-zero exit.
async function runTask(task) {
    const execution = await vscode.tasks.executeTask(task);
    return new Promise((resolve, reject) => {
        const done = vscode.tasks.onDidEndTaskProcess(e => {
            if (e.execution !== execution) return;
            done.dispose();
            if (e.exitCode === 0) resolve();
            else reject(new Error(`"${task.name}" failed (exit ${e.exitCode}); see the Problems view`));
        });
    });
}

function debuggerExtension(product) {
    const { type, title } = product;
    const productSetting = key => setting(type, key);
    let extensionPath = '';

    // ── Building ────────────────────────────────────────────────────────

    const { cuasm } = product;

    // The source file in the editor, or undefined.
    function editorSource() {
        const doc = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document;
        return doc && doc.uri.scheme === 'file' && product.sources.test(doc.fileName) ? doc.fileName : undefined;
    }

    // The models the source in the editor names with `.machine` ("pc1500a"),
    // every line's list: in a source that picks them by `.if`, all of them.
    // Empty: it names none.
    function editorMachineNames() {
        const doc = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document;
        if (!doc || !editorSource()) return [];
        const names = new Set();
        for (const m of doc.getText().matchAll(/^[ \t]*\.machine[ \t]+([^;\r\n]*)/gim))
            for (const n of m[1].split(','))
                if (n.trim()) names.add(n.trim().toLowerCase());
        return [...names];
    }

    // The machines "Debug current file" offers for the source in the editor:
    // those its `.machine` names, all of them when it names none.
    function editorMachineIds() {
        const ids = Object.keys(product.machines);
        const names = editorMachineNames();
        return names.length ? ids.filter(id => names.includes(product.machines[id].machine)) : ids;
    }

    // Why the source in the editor has no machine here, or undefined.
    function noMachineForEditor() {
        const names = editorMachineNames();
        if (!names.length || editorMachineIds().length) return undefined;
        const label = n => n.toUpperCase().replace(/^PC(?=\d)/, 'PC-');
        const list = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0];
        return `${path.basename(editorSource())} is for the ${list(names.map(label))}; ${title} debugs it on the ` +
            `${list(Object.values(product.machines).map(m => m.label))}.`;
    }

    function editorFile(what) {
        const file = editorSource();
        if (!file) throw new Error(`Open the .asm file to ${what} in the editor first.`);
        return file;
    }

    // The error of a failed assembly of `file`.
    function failed(file, answer) {
        const n = answer.diagnostics.filter(d => d.severity === 'error').length;
        return new Error(`${path.basename(file)}: ${n} error${n === 1 ? '' : 's'}; see the Problems view`);
    }

    // Assembles `file` and writes the files; throws when it fails.
    function buildFile(file) {
        const answer = cuasm.build(file);
        if (!answer.ok) throw failed(file, answer);
        return answer;
    }

    // A build as a task: its terminal shows what `cuasm` prints.
    function buildExecution(file) {
        return new vscode.CustomExecution(async () => {
            const write = new vscode.EventEmitter(), close = new vscode.EventEmitter();
            const out = text => write.fire(text.replace(/\r?\n/g, '\r\n'));
            return {
                onDidWrite: write.event,
                onDidClose: close.event,
                open() {
                    let code = 1;
                    try {
                        const answer = cuasm.build(file || editorFile('build'));
                        out(answer.rendered);
                        if (answer.ok) out(answer.files.map(f => `wrote ${f.path}\n`).join(''));
                        code = answer.ok ? 0 : 1;
                    } catch (err) {
                        out(`${err.message || err}\n`);
                    }
                    close.fire(code);
                },
                close() {},
            };
        });
    }

    // A build task for one source file, or (file undefined) for the file in
    // the editor. cuasm writes its output into the source's folder.
    function assembleTask(file, scope) {
        const definition = { type, assembler: ASSEMBLER, ...(file && { file }) };
        const task = new vscode.Task(definition, scope || vscode.TaskScope.Workspace,
                                     file ? `${ASSEMBLER}: ${path.basename(file)}` : `${ASSEMBLER}: build current file`,
                                     type, buildExecution(file), []);
        task.group = vscode.TaskGroup.Build;
        task.presentationOptions = { reveal: vscode.TaskRevealKind.Silent, clear: true };
        return task;
    }

    // The texts each program in memory was assembled from, by its main
    // source: what `<type>/apply`'s `changes` are counted from. Set when the
    // program goes to the emulator (a session's start or restart, Build &
    // Load, an apply).
    const loaded = new Map();

    // Assembles `file` in memory for a debug session; throws on errors.
    function inMemory(file) {
        const result = cuasm.program(file);
        if (!result.program) throw failed(file, result.answer);
        return result;
    }

    // A configuration's build: `build` ({assembler, file, inMemory}), or a
    // named task (`buildTask`, from tasks.json or this extension). Nothing to
    // do without. With `inMemory`, nothing is written: resolves to the
    // program ({debugInfo, debugInfoDir}) and the texts it was made from.
    async function build(config) {
        if (config.build) {
            const { assembler, file } = config.build;
            if (assembler !== ASSEMBLER)
                throw new Error(`"build.assembler" is "${ASSEMBLER}", not "${assembler}"`);
            return config.build.inMemory ? inMemory(file) : buildFile(file);
        }
        if (config.buildTask) {
            const task = (await vscode.tasks.fetchTasks()).find(t => t.name === config.buildTask);
            if (!task) throw new Error(`No task named "${config.buildTask}"`);
            return runTask(task);
        }
    }

    // ── Configurations ──────────────────────────────────────────────────

    // `forEditor`: the machines only that the source in the editor names.
    function dynamicConfigurations(forEditor) {
        const ids = forEditor ? editorMachineIds() : Object.keys(product.machines);
        return [
            ...Object.entries(product.machines).filter(([id]) => ids.includes(id)).map(([id, m]) => (
                { type, request: 'attach', name: `${title}: Debug current file on ${m.label} (${ASSEMBLER})`,
                  sdkVersion: outdated.CONFIG_VERSION, currentFile: id })),
            { type, request: 'attach', name: `${title}: Reset and stop`, sdkVersion: outdated.CONFIG_VERSION, reset: 'reset', stopOnEntry: true },
        ];
    }

    // The project's own preset for "Debug current file", if it has one:
    // <name> with one of the machine's preset extensions next to the file,
    // else debug.<that extension> in the file's .calcu/ (Create Debug
    // Project writes it there), else in the workspace folder.
    function projectPresetFor(file, machine) {
        const stem = file.slice(0, file.length - path.extname(file).length);
        const folder = vscode.workspace.getWorkspaceFolder(vscode.Uri.file(file));
        const candidates = [
            ...machine.presets.map(ext => stem + ext),
            ...machine.presets.map(ext => path.join(path.dirname(file), '.calcu', 'debug' + ext)),
            ...(folder ? machine.presets.map(ext => path.join(folder.uri.fsPath, 'debug' + ext)) : []),
        ];
        return candidates.find(isFile);
    }

    // The preset for "Debug current file": the project's, else the bundled one.
    function presetFor(file, machine) {
        return projectPresetFor(file, machine) || path.join(extensionPath, 'presets', machine.preset);
    }

    // The machine F5 debugs the file in the editor on without asking: of
    // those its `.machine` names, the one whose preset the project has, else
    // the only one.
    function machineForEditor() {
        const file = editorSource();
        if (!file) return undefined;
        const ids = editorMachineIds();
        const own = ids.filter(id => projectPresetFor(file, product.machines[id]));
        return own.length === 1 ? own[0] : ids.length === 1 ? ids[0] : undefined;
    }

    // A preset's own debug: block decides what is loaded (a ROM extension
    // plugged into the bus): the configuration then names no program.
    function hasDebugBlock(preset) {
        try { return /^debug:/m.test(fs.readFileSync(preset, 'utf8')); } catch { return false; }
    }

    // Fills in a "Debug current file" configuration from the file in the editor.
    function currentFileConfiguration(config) {
        const machine = product.machines[config.currentFile];
        if (!machine)
            throw new Error(`"currentFile" is ${asQuotedList(Object.keys(product.machines))}, not "${config.currentFile}"`);
        const file = editorFile('debug');
        const stem = file.slice(0, file.length - path.extname(file).length);
        const preset = config.preset || presetFor(file, machine);
        if (hasDebugBlock(preset) && !config.program)
            return { ...config, build: { assembler: ASSEMBLER, file }, preset };
        // In memory: the resolver adds debugInfo after the build.
        if (!config.program)
            return { ...config, build: { assembler: ASSEMBLER, file, inMemory: true }, preset, program: { after: 'stopOnEntry' } };
        const program = { bin: stem + '.bin', listing: stem + '.dbg.json', after: 'stopOnEntry', ...config.program };
        return { ...config, build: { assembler: ASSEMBLER, file }, preset, program };
    }

    // The user's ROM listings and symbol tables join every session's own; the
    // folders of ROM sources -- the configuration's, the setting's, then the
    // SDK's disassemblies -- join the configuration's.
    function withRomListings(config) {
        const listings = productSetting('romListings') || [];
        const symbols = productSetting('romSymbols') || [];
        const asList = v => (v === undefined || v === null || v === '' ? [] : Array.isArray(v) ? v : [v]);
        const romSources = [...asList(config.romSources), ...asList(productSetting('romSources'))].map(expandHome);
        for (const m of product.romMachines || []) {
            const dir = sdk.machineDir(m, 'disasm');
            if (!romSources.includes(dir) && fs.existsSync(dir)) romSources.push(dir);
        }
        return {
            ...config,
            listings: [...(config.listings || []), ...listings.map(expandEntry)],
            symbols: [...(config.symbols || []), ...symbols.map(expandEntry)],
            ...(romSources.length ? { romSources } : {}),
        };
    }

    const resolver = {
        async resolveDebugConfiguration(folder, config) {
            // F5 without a launch.json: debug the file in the editor when its
            // machine is clear, else offer the ready-made configurations.
            const bare = !config.type && !config.request && !config.name;
            const none = bare && noMachineForEditor();
            if (none) {
                vscode.window.showErrorMessage(none);
                return undefined;
            }
            const machine = bare && machineForEditor();
            if (machine) config = dynamicConfigurations().find(c => c.currentFile === machine);
            else if (bare) {
                const pick = await vscode.window.showQuickPick(
                    dynamicConfigurations(true).map(c => ({ label: c.name.replace(`${title}: `, ''), config: c })),
                    { placeHolder: `${title}: what to debug` });
                if (!pick) return undefined;
                config = pick.config;
            }
            // One an older SDK wrote: delete and create again, no session.
            if (outdated.isOutdated(config)) {
                const f = folder || (vscode.workspace.workspaceFolders || [])[0];
                if (f) outdated.offer(f);
                return undefined;
            }
            if (!config.currentFile) return config;
            try {
                return currentFileConfiguration(config);
            } catch (err) {
                vscode.window.showErrorMessage(err.message);
                return undefined;
            }
        },
        async resolveDebugConfigurationWithSubstitutedVariables(folder, config) {
            // sdkVersion is the extension's: the app does not get it.
            const { sdkVersion, ...rest } = config;
            config = rest;
            if (config.port === undefined) config.port = productSetting('port');
            config = withRomListings(config);
            try {
                const built = await build(config);
                if (config.build && config.build.inMemory) {
                    config = { ...config, program: { ...config.program, ...built.program } };
                    loaded.set(config.build.file, built.texts);
                }
            } catch (err) {
                vscode.window.showErrorMessage(`Build: ${err.message || err}`);
                return undefined;
            }
            return config;
        },
    };

    // ── The app's version ───────────────────────────────────────────────

    // The app says who it is right after `initialized` (<type>/hello:
    // product, version, presetFormat). An app that says nothing is older
    // than the first that does.
    const greeted = new Set();
    function checkHello(hello) {
        if (outdated.older(hello.version, product.minVersion))
            vscode.window.showWarningMessage(`${title} ${hello.version} is older than ${product.minVersion}, which this extension needs: update the app.`);
        else if (product.presetFormat && hello.presetFormat !== product.presetFormat)
            vscode.window.showWarningMessage(`${title} ${hello.version} reads presets of format ${hello.presetFormat}; the extension's presets and templates are format ${product.presetFormat}.`);
    }
    function watchHello(context) {
        context.subscriptions.push(
            vscode.debug.onDidReceiveDebugSessionCustomEvent(e => {
                if (e.session.type !== type || e.event !== `${type}/hello`) return;
                greeted.add(e.session.id);
                checkHello(e.body || {});
            }),
            vscode.debug.onDidStartDebugSession(session => {
                if (session.type !== type) return;
                setTimeout(() => {
                    if (!greeted.has(session.id) && vscode.debug.activeDebugSession === session)
                        vscode.window.showWarningMessage(`${title} did not say its version: it is older than ${product.minVersion}, which this extension needs. Update the app.`);
                }, 5000);
            }),
            vscode.debug.onDidTerminateDebugSession(session => greeted.delete(session.id)));
    }

    // ── Commands ────────────────────────────────────────────────────────

    function activeCalcuSession() {
        const s = vscode.debug.activeDebugSession;
        return s && s.type === type ? s : undefined;
    }

    async function buildAndLoad() {
        const session = activeCalcuSession();
        if (!session) {
            vscode.window.showWarningMessage(`Build & Load needs a running ${title} debug session.`);
            return;
        }
        try {
            const config = session.configuration;
            const built = await build(config);
            // The app loads the configuration's program (maybe from the project
            // preset's debug: block), or without one sets the machine up again;
            // a program in memory goes with the request.
            const args = built && config.build.inMemory ? { program: { ...config.program, ...built.program } } : {};
            const result = await session.customRequest(`${type}/load`, args);
            if (args.program) loaded.set(config.build.file, built.texts);
            vscode.window.setStatusBarMessage(result && result.start ? `Loaded ${result.start}-${result.end}` : 'Reloaded', 4000);
        } catch (err) {
            vscode.window.showErrorMessage(`Build & Load: ${err.message || err}`);
        }
    }

    // ── Edit and continue ───────────────────────────────────────────────

    // The sessions of this type, for the edits to go to.
    const sessions = new Set();
    const timers = new Map(); // session → pending apply while typing
    const applying = new Map(); // session → the apply in flight

    // A session whose program is in memory, from `main`.
    const inMemoryMain = session => {
        const b = session.configuration.build;
        return b && b.inMemory ? b.file : undefined;
    };

    // Puts the edited program into the session's machine in place
    // (`<type>/apply`, Calc-U's docs/DAP.md, *Edit and continue*): the
    // changes are counted from the texts of the program loaded last. `how`:
    // `command` (says when nothing changed), `save` or `edit` (an error or a
    // refusal goes to the status bar only while typing).
    async function applyEdits(session, how) {
        const main = inMemoryMain(session);
        const before = main && loaded.get(main);
        if (!before) {
            if (how === 'command')
                vscode.window.showWarningMessage(`Apply Edits needs a session started with F5 on a ${ASSEMBLER} source.`);
            return;
        }
        const quiet = how === 'edit';
        const tell = (text, warn) => quiet || !warn ? vscode.window.setStatusBarMessage(text, 6000)
                                                    : vscode.window.showWarningMessage(text);
        let built;
        try {
            built = inMemory(main);
        } catch (err) {
            tell(`Not applied: ${err.message || err}`, true);
            return;
        }
        const changes = sourceChanges(before, built.texts);
        if (!changes.length) {
            if (how === 'command') tell(`${path.basename(main)}: nothing changed since it was loaded`, false);
            return;
        }
        try {
            const result = await session.customRequest(`${type}/apply`,
                { ...built.program, changes, movedLabels: productSetting('movedLabels') || 'apply' });
            loaded.set(main, built.texts);
            tell(`Applied ${path.basename(main)}` + (result && result.pc ? `, PC now ${result.pc}` : ''), false);
        } catch (err) {
            tell(err.message || String(err), true);
        }
    }

    // One apply at a time per session; one more waits, the latest.
    function queueApply(session, how) {
        const prev = applying.get(session) || Promise.resolve();
        const next = prev.then(() => applyEdits(session, how));
        applying.set(session, next.finally(() => { if (applying.get(session) === next) applying.delete(session); }));
        return next;
    }

    // The sessions an edit of `doc` goes to (by <type>.liveApply).
    function sessionsOf(doc, mode) {
        if (doc.uri.scheme !== 'file' || (productSetting('liveApply') || 'onSave') !== mode) return [];
        return [...sessions].filter(s => {
            const texts = loaded.get(inMemoryMain(s));
            return texts && texts.has(doc.uri.fsPath);
        });
    }

    function watchEdits(context) {
        context.subscriptions.push(
            vscode.debug.onDidStartDebugSession(s => { if (s.type === type) sessions.add(s); }),
            vscode.debug.onDidTerminateDebugSession(s => {
                sessions.delete(s);
                clearTimeout(timers.get(s));
                timers.delete(s);
            }),
            vscode.workspace.onDidSaveTextDocument(doc => {
                for (const s of sessionsOf(doc, 'onSave')) queueApply(s, 'save');
            }),
            vscode.workspace.onDidChangeTextDocument(e => {
                if (!e.contentChanges.length) return;
                for (const s of sessionsOf(e.document, 'onEdit')) {
                    clearTimeout(timers.get(s));
                    timers.set(s, setTimeout(() => { timers.delete(s); queueApply(s, 'edit'); }, APPLY_DELAY_MS));
                }
            }),
            { dispose: () => timers.forEach(t => clearTimeout(t)) });
    }

    function reset(kind) {
        const session = activeCalcuSession();
        if (!session) return;
        session.customRequest(`${type}/reset`, { kind, stop: true })
            .then(undefined, err => vscode.window.showErrorMessage(`Reset: ${err.message || err}`));
    }

    function activate(context) {
        extensionPath = context.extensionPath;
        sdk.init(extensionPath);
        cuasm.activate(context);
        if (product.minVersion) watchHello(context);
        watchEdits(context);
        context.subscriptions.push(
            vscode.debug.registerDebugAdapterDescriptorFactory(type, {
                createDebugAdapterDescriptor(session) {
                    // resolveDebugConfigurationWithSubstitutedVariables filled in the port.
                    return new vscode.DebugAdapterServer(session.configuration.port || product.port, '127.0.0.1');
                }
            }),
            vscode.debug.registerDebugConfigurationProvider(type, resolver),
            vscode.debug.registerDebugConfigurationProvider(type, { provideDebugConfigurations: dynamicConfigurations },
                                                            vscode.DebugConfigurationProviderTriggerKind.Dynamic),
            vscode.tasks.registerTaskProvider(type, {
                provideTasks: () => [assembleTask()],
                resolveTask(task) {
                    const { assembler, file } = task.definition;
                    if (assembler !== ASSEMBLER) return undefined;
                    const t = assembleTask(file, task.scope);
                    return new vscode.Task(task.definition, task.scope, task.name, type, t.execution, t.problemMatchers);
                },
            }),
            vscode.commands.registerCommand(`${type}.buildAndLoad`, buildAndLoad),
            vscode.commands.registerCommand(`${type}.applyEdits`, () => {
                const session = activeCalcuSession();
                if (session) queueApply(session, 'command');
            }),
            ...Object.entries(product.commands || {}).map(([name, run]) =>
                vscode.commands.registerCommand(`${type}.${name}`, () => {
                    const session = activeCalcuSession();
                    if (session) run(session);
                })),
            vscode.commands.registerCommand(`${type}.resetAndStop`, () => reset('reset')),
            vscode.commands.registerCommand(`${type}.allResetAndStop`, () => reset('allReset')),
            vscode.commands.registerCommand(`${type}.createProject`, () => scaffold.createProject(product))
        );
    }

    return { activate };
}

module.exports = { debuggerExtension };
