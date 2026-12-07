// The debugger glue for VS Code, one instance per Calc-U product
// (extension.js describes each and activates both). The debug adapter
// itself runs inside the emulator (a DAP server on 127.0.0.1); the
// extension connects to it and adds what makes it usable in any folder
// without copied files: ready-made configurations (debug the current
// file, reset and stop), the assembler builds, the Build & Load / reset
// commands, user settings for the tool paths and ROM listings, the SDK's
// ROM disassemblies as ROM sources, and "Create Debug Project…"
// (scaffold.js).
//
// A product is described by:
//   type         the debug type, also the settings' and commands' prefix
//   title        the product's name ("Calc-U-1403")
//   port         the app's default debug server port
//   machines     what "Debug current file" needs per machine: its label,
//                assembler, the listing's extension that assembler writes,
//                the presets that fit and the bundled default preset
//   sources      the source files "Debug current file" takes (a RegExp)
//   assemblers   the assemblers the product builds with
//   inProcess    {assembler: builder} for the assemblers that run inside the
//                extension (cuasm, cuasmCheck.js): builder.build(file)
//                assembles, writes the files and shows the diagnostics,
//                returning {ok, rendered, files}; builder.program(file)
//                (optional) assembles for a debug session, writing nothing,
//                returning {answer, program, texts} (cuasmCheck.js): F5 then
//                sends the program in memory and edits go into the running
//                machine (edit and continue, `<type>/apply`, on save by the
//                setting <type>.liveApply)
//   assembleCommand(assembler, {file, base, name})
//                what assembles the source (`file` its absolute path,
//                `base` its file name; run in its folder) into <name>.bin
//                plus the listing: a shell command (a string), or
//                {command, args} for a process run without a shell. Each
//                may be a ${…} variable that VS Code substitutes first.
//                (only for the assemblers not inProcess)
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
const { sourceChanges: cuasmChanges } = require('./cuasm');

// liveApply onEdit: how long after the last keystroke an edit goes in.
const APPLY_DELAY_MS = 500;

function setting(type, key) {
    return vscode.workspace.getConfiguration(type).get(key);
}

const { expandHome } = sdk;

const shellQuote = s => `'${String(s).replace(/'/g, `'\\''`)}'`;

const asQuotedList = values => values.map(v => `"${v}"`).join(' or ');

function exists(p) {
    try { return fs.statSync(p).isFile(); } catch { return false; }
}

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

    const builderOf = assembler => (product.inProcess || {})[assembler];

    function editorFile() {
        const doc = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document;
        if (!doc || doc.uri.scheme !== 'file' || !product.sources.test(doc.fileName))
            throw new Error('Open the .asm file to build in the editor first.');
        return doc.fileName;
    }

    // Runs an in-process build; throws when it fails.
    function buildInProcess(builder, file) {
        const answer = builder.build(file);
        if (!answer.ok) {
            const n = answer.diagnostics.filter(d => d.severity === 'error').length;
            throw new Error(`${path.basename(file)}: ${n} error${n === 1 ? '' : 's'}; see the Problems view`);
        }
        return answer;
    }

    // An in-process build as a task: its terminal shows what `cuasm` prints.
    function inProcessExecution(builder, file) {
        return new vscode.CustomExecution(async () => {
            const write = new vscode.EventEmitter(), close = new vscode.EventEmitter();
            const out = text => write.fire(text.replace(/\r?\n/g, '\r\n'));
            return {
                onDidWrite: write.event,
                onDidClose: close.event,
                open() {
                    let code = 1;
                    try {
                        const answer = builder.build(file || editorFile());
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
    // the editor. The assembler runs in the source's folder, where it
    // writes its output.
    function assembleTask(assembler, file, scope) {
        const current = !file;
        const builder = builderOf(assembler);
        if (builder) {
            const definition = current ? { type, assembler } : { type, assembler, file };
            const task = new vscode.Task(definition, scope || vscode.TaskScope.Workspace,
                                         current ? `${assembler}: build current file` : `${assembler}: ${path.basename(file)}`,
                                         type, inProcessExecution(builder, file), []);
            task.group = vscode.TaskGroup.Build;
            task.presentationOptions = { reveal: vscode.TaskRevealKind.Silent, clear: true };
            return task;
        }
        const cmd = product.assembleCommand(assembler, current
            ? { file: '${file}', base: '${fileBasename}', name: '${fileBasenameNoExtension}' }
            : { file, base: path.basename(file), name: path.basename(file, path.extname(file)) });
        const options = { cwd: current ? '${fileDirname}' : path.dirname(file) };
        const execution = typeof cmd === 'string'
            ? new vscode.ShellExecution(cmd, options)
            : new vscode.ProcessExecution(cmd.command, cmd.args, options);
        const definition = current ? { type, assembler } : { type, assembler, file };
        const task = new vscode.Task(definition, scope || vscode.TaskScope.Workspace,
                                     current ? `${assembler}: build current file` : `${assembler}: ${path.basename(file)}`,
                                     type, execution, [`$${type}-${assembler}`]);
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
    function inMemory(file, assembler) {
        const result = builderOf(assembler).program(file);
        if (!result.program) {
            const n = result.answer.diagnostics.filter(d => d.severity === 'error').length;
            throw new Error(`${path.basename(file)}: ${n} error${n === 1 ? '' : 's'}; see the Problems view`);
        }
        return result;
    }

    // A configuration's build: `build` ({assembler, file, inMemory}), or a
    // named task (`buildTask`, from tasks.json or this extension). Nothing to
    // do without. With `inMemory`, nothing is written: resolves to the
    // program ({debugInfo, debugInfoDir}) and the texts it was made from.
    async function build(config) {
        if (config.build) {
            const { assembler, file } = config.build;
            if (!product.assemblers.includes(assembler))
                throw new Error(`"build.assembler" is ${asQuotedList(product.assemblers)}, not "${assembler}"`);
            if (config.build.inMemory) return inMemory(file, assembler);
            if (builderOf(assembler)) return buildInProcess(builderOf(assembler), file);
            const folder = vscode.workspace.getWorkspaceFolder(vscode.Uri.file(file));
            return runTask(assembleTask(assembler, file, folder));
        }
        if (config.buildTask) {
            const task = (await vscode.tasks.fetchTasks()).find(t => t.name === config.buildTask);
            if (!task) throw new Error(`No task named "${config.buildTask}"`);
            return runTask(task);
        }
    }

    // ── Configurations ──────────────────────────────────────────────────

    function dynamicConfigurations() {
        return [
            ...Object.entries(product.machines).map(([id, m]) => (
                { type, request: 'attach', name: `${title}: Debug current file on ${m.label} (${m.assembler})`,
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
        return candidates.find(exists);
    }

    // The preset for "Debug current file": the project's, else the bundled one.
    function presetFor(file, machine) {
        return projectPresetFor(file, machine) || path.join(extensionPath, 'presets', machine.preset);
    }

    // The machine F5 debugs the file in the editor on without asking: the one
    // whose preset the project has, else the product's only machine.
    function machineForEditor() {
        const doc = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document;
        if (!doc || doc.uri.scheme !== 'file' || !product.sources.test(doc.fileName)) return undefined;
        const ids = Object.keys(product.machines);
        const own = ids.filter(id => projectPresetFor(doc.fileName, product.machines[id]));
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
        const doc = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document;
        if (!doc || doc.uri.scheme !== 'file' || !product.sources.test(doc.fileName))
            throw new Error('Open the .asm file to debug in the editor first.');
        const file = doc.fileName;
        const stem = file.slice(0, file.length - path.extname(file).length);
        const preset = config.preset || presetFor(file, machine);
        if (hasDebugBlock(preset) && !config.program)
            return { ...config, build: { assembler: machine.assembler, file }, preset };
        // In memory, where the assembler runs in the extension: the resolver
        // adds debugInfo after the build.
        const builder = builderOf(machine.assembler);
        if (builder && builder.program && !config.program)
            return { ...config, build: { assembler: machine.assembler, file, inMemory: true }, preset, program: { after: 'stopOnEntry' } };
        const program = { bin: stem + '.bin', listing: stem + machine.listing, after: 'stopOnEntry', ...(config.program || {}) };
        return { ...config, build: { assembler: machine.assembler, file }, preset, program };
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
            const machine = !config.type && !config.request && !config.name && machineForEditor();
            if (machine) config = dynamicConfigurations().find(c => c.currentFile === machine);
            else if (!config.type && !config.request && !config.name) {
                const pick = await vscode.window.showQuickPick(
                    dynamicConfigurations().map(c => ({ label: c.name.replace(`${title}: `, ''), config: c })),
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
    const newer = (a, b) => {
        const pa = String(a).split(/[.-]/).map(Number), pb = String(b).split(/[.-]/).map(Number);
        for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
        return false;
    };
    const greeted = new Set();
    function checkHello(hello) {
        if (newer(product.minVersion, hello.version))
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
                vscode.window.showWarningMessage(`Apply Edits needs a session started with F5 on a ${product.assemblers.filter(a => builderOf(a) && builderOf(a).program).join(' or ')} source.`);
            return;
        }
        const quiet = how === 'edit';
        const tell = (text, warn) => quiet || !warn ? vscode.window.setStatusBarMessage(text, 6000)
                                                    : vscode.window.showWarningMessage(text);
        let built;
        try {
            built = inMemory(main, session.configuration.build.assembler);
        } catch (err) {
            tell(`Not applied: ${err.message || err}`, true);
            return;
        }
        const changes = cuasmChanges(before, built.texts);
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
        for (const builder of new Set(Object.values(product.inProcess || {}))) builder.activate(context);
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
                provideTasks: () => product.assemblers.map(a => assembleTask(a)),
                resolveTask(task) {
                    const { assembler, file } = task.definition;
                    if (!product.assemblers.includes(assembler)) return undefined;
                    const t = assembleTask(assembler, file, task.scope);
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

    return { activate, deactivate() {} };
}

module.exports = { debuggerExtension, setting, expandHome, shellQuote };
