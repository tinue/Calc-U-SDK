// The debugger glue for VS Code (extension.js describes the product and
// activates it). The debug adapter itself runs inside the emulator (a DAP
// server on 127.0.0.1); the extension connects to it (appAdapter.js: a
// restart builds again) and adds what makes it usable in any folder without
// copied files: ready-made configurations (debug the current file, debug the
// ROM's reset), the builds, user settings for the ROM listings, the SDK's ROM
// disassemblies as ROM sources, and "Create Debug Project…" (scaffold.js).
//
// A product is described by:
//   type         the debug type, also the settings' and commands' prefix
//   title        the app's name ("Calc-U-1600")
//   machines     what "Debug current file" needs per machine, by its
//                `.machine` name: its label and the CPUs a source for it
//                names with `.cpu` (`sdk`, its folder in machines/, is for
//                tools/check); `source`, where it differs, the `.machine`
//                name its sources have (the PC-1350J takes the PC-1350's). The name is also its presets' extension, and
//                presets/debug-<name>.<name> the bundled one
//   sources      the source files "Debug current file" takes (a RegExp)
//   cuasm        the product's cuasm, running inside the extension
//                (cuasmCheck.js): cuasm.build(file, machine) assembles, writes the
//                files and shows the diagnostics, returning {ok, rendered,
//                files}; cuasm.program(file, machine) assembles for a debug session,
//                writing nothing, returning {answer, program, texts}: F5
//                then sends the program in memory and edits go into the
//                running machine (edit and continue, `<type>/apply`, on save
//                by the setting <type>.liveApply)
//   c            {machine}: C programs are debugged too, on this machine
//                (cPrograms.js)
//   targets      what "Create Debug Project…" writes (scaffold.js)
//   minVersion   the oldest app release this extension works with: the first
//                that sends the <type>/hello event after `initialized`. Which
//                app fits is told by the protocol's version (DAP_VERSION)
//   presetFormat the preset format the bundled presets and templates use
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const scaffold = require('./scaffold');
const sdk = require('./sdk');
const outdated = require('./outdated');
const appAdapter = require('./appAdapter');
const { sourceChanges, directiveValues } = require('./cuasm');
const { cPrograms } = require('./cPrograms');

// The assembler a configuration's `build` and the build tasks name.
const ASSEMBLER = 'cuasm';

// The version of the debug protocol this extension needs of the app
// (Calc-U docs/DAP.md, "Protocol version"): the app's has the same major and
// at least this minor.
const DAP_VERSION = '1.0';

// Which side to update when the app's protocol version does not fit: 'app',
// 'sdk', or undefined when it fits. An app that names none is too old.
function protocolMismatch(version) {
    const parts = /^(\d+)\.(\d+)$/.exec(version || '');
    if (!parts) return 'app';
    const [major, minor] = parts.slice(1).map(Number), [needMajor, needMinor] = DAP_VERSION.split('.').map(Number);
    if (major !== needMajor) return major < needMajor ? 'app' : 'sdk';
    return minor < needMinor ? 'app' : undefined;
}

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
    const c = cPrograms(type);

    // The file in the editor, as its document, or undefined.
    function editorDoc() {
        const doc = vscode.window.activeTextEditor && vscode.window.activeTextEditor.document;
        return doc && doc.uri.scheme === 'file' ? doc : undefined;
    }

    // The file in the editor if it is a cuasm source, or undefined.
    function editorAsm() {
        const doc = editorDoc();
        return doc && product.sources.test(doc.fileName) ? doc.fileName : undefined;
    }

    // The file in the editor if it is a C source or header, or undefined.
    function editorC() {
        const doc = editorDoc();
        return doc && c.isSource(doc.fileName) ? doc.fileName : undefined;
    }

    const editorSource = () => editorAsm() || editorC();

    // The values the source in the editor gives a directive, in lower case,
    // every line's list.
    function editorDirective(name) {
        if (!editorAsm()) return [];
        return directiveValues(editorDoc().getText(), name);
    }

    // The models the source in the editor names with `.machine` ("pc1500a"),
    // every line's list: in a source that picks them by `.if`, all of them.
    // Empty: it names none.
    function editorMachineNames() {
        return editorC() ? [product.c.machine] : editorDirective('machine');
    }

    // The machines "Debug current file" offers for the source in the editor:
    // those its `.machine` names; when it names none, those with a CPU its
    // `.cpu` names, else all of them.
    function editorMachineIds() {
        const ids = Object.keys(product.machines);
        const names = editorMachineNames();
        if (names.length) return ids.filter(id => names.includes(product.machines[id].source || id));
        const cpus = editorDirective('cpu');
        const fitting = ids.filter(id => product.machines[id].cpus.some(c => cpus.includes(c)));
        return fitting.length ? fitting : ids;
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
        const file = editorAsm();
        if (!file) throw new Error(`Open the .asm file to ${what} in the editor first.`);
        return file;
    }

    // The error of a failed assembly of `file`.
    function failed(file, answer) {
        const n = answer.diagnostics.filter(d => d.severity === 'error').length;
        return new Error(`${path.basename(file)}: ${n} error${n === 1 ? '' : 's'}; see the Problems view`);
    }

    // Assembles `file`, for the model `machine` if given, and writes the files;
    // throws when it fails.
    function buildFile(file, machine) {
        const answer = cuasm.build(file, machine);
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
    // program goes to the emulator (a session's start or restart, an apply).
    const loaded = new Map();

    // Assembles `file` in memory for a debug session, for the model `machine`
    // if given; throws on errors.
    function inMemory(file, machine) {
        const result = cuasm.program(file, machine);
        if (!result.program) throw failed(file, result.answer);
        return result;
    }

    // A configuration's build with cuasm: `build` ({assembler, file, machine, inMemory}), or a
    // named task (`buildTask`, from tasks.json or this extension). Nothing to
    // do without. With `inMemory`, nothing is written: resolves to the
    // program ({debugInfo, debugInfoDir}) and the texts it was made from.
    async function build(config) {
        if (config.build) {
            const { assembler, file, machine } = config.build;
            if (assembler !== ASSEMBLER)
                throw new Error(`"build.assembler" is "${ASSEMBLER}", not "${assembler}"`);
            return config.build.inMemory ? inMemory(file, machine) : buildFile(file, machine);
        }
        if (config.buildTask) {
            const task = (await vscode.tasks.fetchTasks()).find(t => t.name === config.buildTask);
            if (!task) throw new Error(`No task named "${config.buildTask}"`);
            return runTask(task);
        }
    }

    // Builds a configuration's program: resolves to the configuration to send,
    // with the program when it is in memory, `sent`, to call once it went, and
    // `info`, what the debugger knows of a C program (its `build` is {compiler,
    // makefile, target, variant}, cPrograms.js).
    async function withBuild(config) {
        if (c.isC(config)) {
            const { program, info, defaults } = await c.build(config.build);
            return { configuration: { ...config, program: { after: 'call', ...defaults, ...config.program, ...program } }, sent() {}, info };
        }
        const built = await build(config);
        if (!config.build || !config.build.inMemory) return { configuration: config, sent() {} };
        return { configuration: { ...config, program: { ...config.program, ...built.program } },
                 sent: () => loaded.set(config.build.file, built.texts) };
    }

    // ── Configurations ──────────────────────────────────────────────────

    // `forEditor`: the machines only that the source in the editor names.
    function dynamicConfigurations(forEditor) {
        const ids = forEditor ? editorMachineIds() : Object.keys(product.machines);
        return [...ids.map(editorConfiguration), romResetConfiguration()];
    }

    // Debugs the source in the editor, on the machine `id`.
    function editorConfiguration(id) {
        return { type, request: 'attach', name: `${title}: Debug current file on ${product.machines[id].label} (${editorC() ? 'SDCC' : ASSEMBLER})`,
                 sdkVersion: outdated.CONFIG_VERSION, currentFile: id };
    }

    // A cold boot, stopped at the ROM's first instruction, on the machine the app runs.
    function romResetConfiguration() {
        return { type, request: 'attach', name: `${title}: Debug ROM Reset`, sdkVersion: outdated.CONFIG_VERSION,
                 reset: 'allReset', stopOnEntry: true };
    }

    // The project's own preset for "Debug current file", if it has one:
    // <name>.<machine id> next to the file, else debug.<machine id> in the
    // file's .calcu/ (Create Debug Project writes it there), else in the
    // workspace folder.
    function projectPresetFor(file, id) {
        const stem = file.slice(0, file.length - path.extname(file).length);
        const folder = vscode.workspace.getWorkspaceFolder(vscode.Uri.file(file));
        const candidates = [
            `${stem}.${id}`,
            path.join(path.dirname(file), '.calcu', `debug.${id}`),
            ...(folder ? [path.join(folder.uri.fsPath, `debug.${id}`)] : []),
        ];
        return candidates.find(isFile);
    }

    // The preset for "Debug current file": the project's, else the bundled one.
    function presetFor(file, id) {
        return projectPresetFor(file, id) || path.join(extensionPath, 'presets', `debug-${id}.${id}`);
    }

    // The machine F5 debugs the file in the editor on without asking: of
    // those its `.machine` names, the one whose preset the project has, else
    // the only one that has such a name itself.
    function machineForEditor() {
        const file = editorSource();
        if (!file) return undefined;
        const ids = editorMachineIds();
        const own = ids.filter(id => projectPresetFor(file, id));
        if (own.length === 1) return own[0];
        const named = ids.filter(id => !product.machines[id].source);
        return named.length === 1 ? named[0] : undefined;
    }

    // A preset's own debug: block decides what is loaded (a ROM extension
    // plugged into the bus): the configuration then names no program.
    function hasDebugBlock(preset) {
        try { return /^debug:/m.test(fs.readFileSync(preset, 'utf8')); } catch { return false; }
    }

    // Fills in a "Debug current file" configuration from the file in the editor.
    function currentFileConfiguration(config) {
        if (!product.machines[config.currentFile])
            throw new Error(`"currentFile" is ${asQuotedList(Object.keys(product.machines))}, not "${config.currentFile}"`);
        if (editorC()) {
            if (config.currentFile !== product.c.machine)
                throw new Error(`C programs run on the ${product.machines[product.c.machine].label} only`);
            return { ...config, build: c.buildOf(editorC()) };
        }
        const file = editorFile('debug');
        const stem = file.slice(0, file.length - path.extname(file).length);
        // The session's model, whichever of several the source names.
        const machine = product.machines[config.currentFile].source || config.currentFile;
        const build = { assembler: ASSEMBLER, file, machine };
        const preset = config.preset || presetFor(file, config.currentFile);
        if (hasDebugBlock(preset) && !config.program)
            return { ...config, build, preset };
        // In memory: the resolver adds debugInfo after the build.
        if (!config.program)
            return { ...config, build: { ...build, inMemory: true }, preset, program: { after: 'stopOnEntry' } };
        const program = { bin: stem + '.bin', listing: stem + '.dbg.json', after: 'stopOnEntry', ...config.program };
        return { ...config, build, preset, program };
    }

    // The user's ROM listings and symbol tables join every session's own; the
    // folders of ROM sources -- the configuration's, the setting's, then the
    // SDK's disassemblies -- join the configuration's.
    function withRomListings(config) {
        const listings = productSetting('romListings') || [];
        const symbols = productSetting('romSymbols') || [];
        const asList = v => (v === undefined || v === null || v === '' ? [] : Array.isArray(v) ? v : [v]);
        const romSources = [...asList(config.romSources), ...asList(productSetting('romSources'))].map(expandHome);
        for (const m of sdk.machines()) {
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
        // What VS Code writes into a new launch.json: the source in the
        // editor, on a machine it names.
        provideDebugConfigurations() {
            const id = machineForEditor() || editorMachineIds()[0] || Object.keys(product.machines)[0];
            return [editorConfiguration(id)];
        },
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
            if (machine) config = editorConfiguration(machine);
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
                if (c.isC(config)) {
                    const target = await c.target(config.build);
                    if (!target) return undefined;
                    config = { ...config, build: { ...config.build, target } };
                    // The project's preset by the program's name, or debug.pc1600.
                    if (!config.preset) config.preset = presetFor(path.join(path.dirname(config.build.makefile), `${target}.c`), product.c.machine);
                }
                const built = await withBuild(config);
                config = built.configuration;
                if (built.info) c.starting(config.build, built.info);
                built.sent();
            } catch (err) {
                vscode.window.showErrorMessage(`Build: ${err.message || err}`);
                return undefined;
            }
            return config;
        },
    };

    // ── The app's version ───────────────────────────────────────────────

    // The app says who it is right after `initialized` (<type>/hello:
    // product, version, dapVersion, presetFormat). An app that says nothing
    // is older than the first that does. A session with an app whose protocol
    // does not fit ends.
    const greeted = new Set();
    function checkHello(session, hello) {
        const update = protocolMismatch(hello.dapVersion);
        if (update) {
            const speaks = hello.dapVersion ? `speaks debug protocol ${hello.dapVersion}` : 'names no debug protocol version';
            vscode.window.showErrorMessage(`${title} ${hello.version} ${speaks}; this extension needs ${DAP_VERSION}. Update ${update === 'app' ? 'the app (https://calc-u.org)' : 'the Calc-U SDK'}.`);
            vscode.debug.stopDebugging(session);
        } else if (hello.presetFormat !== product.presetFormat)
            vscode.window.showWarningMessage(`${title} ${hello.version} reads presets of format ${hello.presetFormat}; the extension's presets and templates are format ${product.presetFormat}.`);
    }
    function watchHello(context) {
        context.subscriptions.push(
            vscode.debug.onDidReceiveDebugSessionCustomEvent(e => {
                if (e.session.type !== type || e.event !== `${type}/hello`) return;
                greeted.add(e.session.id);
                checkHello(e.session, e.body || {});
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
    // `save` or `edit` (an error or a refusal goes to the status bar only
    // while typing).
    async function applyEdits(session, how) {
        const main = inMemoryMain(session);
        const before = main && loaded.get(main);
        if (!before) return;
        const quiet = how === 'edit';
        const tell = (text, warn) => quiet || !warn ? vscode.window.setStatusBarMessage(text, 6000)
                                                    : vscode.window.showWarningMessage(text);
        let built;
        try {
            built = inMemory(main, session.configuration.build.machine);
        } catch (err) {
            tell(`Not applied: ${err.message || err}`, true);
            return;
        }
        const changes = sourceChanges(before, built.texts);
        if (!changes.length) return;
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

    // The sessions an edit of `doc` goes to (by <type>.liveApply; any value but
    // onEdit, such as 0.9.5's "manual", is the default).
    function sessionsOf(doc, mode) {
        if (doc.uri.scheme !== 'file' || (productSetting('liveApply') === 'onEdit' ? 'onEdit' : 'onSave') !== mode) return [];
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

    // Step Into stops only outside the ROM's bank switching; this one stops in
    // it too (the DAP's stepIn with verbose). Where a machine has no such code
    // it is the same as Step Into.
    function stepInVerbose() {
        const session = activeCalcuSession();
        if (!session) return;
        const item = vscode.debug.activeStackItem;
        const threadId = item && item.session === session && item.threadId ? item.threadId : 1;
        session.customRequest('stepIn', { threadId, verbose: true })
            .then(undefined, err => vscode.window.showErrorMessage(`Step Into (Verbose): ${err.message || err}`));
    }

    // In a session: the cold boot there. Else one is started for it.
    async function debugRomReset() {
        const session = activeCalcuSession();
        try {
            if (session) await session.customRequest(`${type}/reset`, { kind: 'allReset', stop: true });
            else await vscode.debug.startDebugging((vscode.workspace.workspaceFolders || [])[0], romResetConfiguration());
        } catch (err) {
            vscode.window.showErrorMessage(`Debug ROM Reset: ${err.message || err}`);
        }
    }

    function activate(context) {
        extensionPath = context.extensionPath;
        sdk.init(extensionPath);
        cuasm.activate(context);
        c.activate(context);
        watchHello(context);
        watchEdits(context);
        context.subscriptions.push(
            vscode.debug.registerDebugAdapterDescriptorFactory(type, {
                createDebugAdapterDescriptor(session) {
                    // resolveDebugConfigurationWithSubstitutedVariables filled in the port.
                    return appAdapter.connect(session.configuration.port, withBuild, c.started(session.configuration.build));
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
            vscode.commands.registerCommand(`${type}.stepInVerbose`, stepInVerbose),
            vscode.commands.registerCommand(`${type}.debugRomReset`, debugRomReset),
            vscode.commands.registerCommand(`${type}.createProject`, () => scaffold.createProject(product))
        );
    }

    return { activate };
}

module.exports = { debuggerExtension };
