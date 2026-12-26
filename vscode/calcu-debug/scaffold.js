// "Create Debug Project…" of the debugger extension: asks what to write and
// the project's name, and makes the folder <name>/ in the workspace folder
// with the starting point from the SDK's machines/<machine>/templates/<target>/:
//
// - main.asm, the source (the template's NAME.asm, {{name}} filled with
//   "main"); the user may rename it later. One template serves every model
//   of a CPU (a target with `askModel`): the model is asked, and its
//   `.machine` name fills {{machine}}.
// - .gitignore, for the build outputs beside the source.
// - The template's preset, if it has one, in .calcu/: only targets whose
//   machine differs from the bundled clean start have one (a ROM extension
//   plugged into the bus). Its paths are relative to .calcu/ (`../main.bin`).
//   A program has none: F5 is "Debug current file" with the bundled preset.
// - No include: cuasm finds the SDK's include folder itself (cuasmCheck.js).
//
// A C program (a target with `c`) gets main.c, the Makefile with the name and
// the checkout of pc1600-sdk filled in, and .gitignore; and the workspace
// folder's .vscode/, where it has none yet, the files that tell Microsoft's
// C/C++ extension SDCC's keywords and the library's headers.
//
// No launch configuration is written: "Debug current file" builds and
// debugs the source in the editor, finding the project's preset in .calcu/.
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const sdk = require('./sdk');

const SOURCE = 'main';
const PROJECT_DIR = '.calcu';
const EDITOR_FILES = ['c_cpp_properties.json', 'sdcc-keywords.h'];

// The checkout of pc1600-sdk: the setting's, else the user shows it, which
// sets the setting. Undefined when they don't.
async function pc1600Sdk(type) {
    const settings = vscode.workspace.getConfiguration(type);
    const isCheckout = dir => sdk.isFile(path.join(dir, 'sdk', 'mk', 'pc1600.mk'));
    const set = sdk.expandHome(settings.get('pc1600SdkPath') || '');
    if (set && isCheckout(set)) return set;
    const [picked] = await vscode.window.showOpenDialog({ canSelectFolders: true, canSelectFiles: false, openLabel: 'Use this checkout',
        title: 'The checkout of pc1600-sdk (github.com/spellbound42/pc1600-sdk)' }) || [];
    if (!picked) return undefined;
    if (!isCheckout(picked.fsPath)) {
        vscode.window.showErrorMessage(`${picked.fsPath} is no checkout of pc1600-sdk: it has no sdk/mk/pc1600.mk`);
        return undefined;
    }
    await settings.update('pc1600SdkPath', picked.fsPath, vscode.ConfigurationTarget.Global);
    return picked.fsPath;
}

async function pickFolder() {
    const folders = vscode.workspace.workspaceFolders || [];
    if (folders.length === 0) {
        vscode.window.showWarningMessage('Open a folder first (File ▸ Open Folder…): the project is made in it.');
        return undefined;
    }
    if (folders.length === 1) return folders[0];
    return vscode.window.showWorkspaceFolderPick({ placeHolder: 'The folder to make the project in' });
}

// The `.machine` name of the model to write for, asked of those with `cpu`;
// undefined when none is chosen.
async function pickModel(machines, cpu) {
    const models = Object.entries(machines).filter(([, m]) => m.cpus.includes(cpu))
        .map(([id, m]) => ({ label: m.label, description: m.source === id ? undefined : `written as .machine ${m.source}`, machine: m.source }));
    const picked = await vscode.window.showQuickPick(models, { placeHolder: 'For which model? The .machine line changes it later' });
    return picked && picked.machine;
}

// `product.targets`: each {id, machine, label, detail, c, askModel},
// `machine` the SDK folder of its template, `askModel` the CPU of the models
// it is for, when it is for several.
async function createProject(product) {
    const folder = await pickFolder();
    if (!folder) return;
    const target = await vscode.window.showQuickPick(product.targets, { placeHolder: 'What are you going to write?' });
    if (!target) return;
    const model = target.askModel && await pickModel(product.machines, target.askModel);
    if (target.askModel && !model) return;
    const root = folder.uri.fsPath, extension = target.c ? '.c' : '.asm';
    const library = target.c && await pc1600Sdk(product.type);
    if (target.c && !library) return;
    if (/\s/.test(library || '')) {
        vscode.window.showErrorMessage(`${library}: make can't use a path with spaces in it. Move the checkout of pc1600-sdk`);
        return;
    }
    const name = await vscode.window.showInputBox({
        prompt: `Name of the project: its folder in ${folder.name}, with ${SOURCE}${extension} in it`,
        validateInput: v => !/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(v) ? 'Letters, digits, _, . and -'
            : fs.existsSync(path.join(root, v)) ? `${v} exists already` : undefined,
    });
    if (!name) return;

    const dir = path.join(root, name);
    const templateDir = path.join(sdk.machineDir(target.machine, 'templates'), target.id);
    // A program's file on the PC-1600 has at most 8 characters.
    const fill = { '{{name}}': target.c ? name.replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase() || 'MAIN' : SOURCE,
                   '{{sdk}}': library, '{{machine}}': model };
    const place = f => {
        if (f === 'gitignore') return path.join(dir, '.gitignore');
        if (target.c) return EDITOR_FILES.includes(f) ? path.join(root, '.vscode', f) : path.join(dir, f);
        return f.endsWith('.asm') ? path.join(dir, f.replace('NAME', SOURCE)) : path.join(dir, PROJECT_DIR, f);
    };
    for (const f of fs.readdirSync(templateDir)) {
        const out = place(f);
        if (EDITOR_FILES.includes(f) && fs.existsSync(out)) continue;
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, Object.entries(fill).reduce((text, [key, value]) => text.split(key).join(value), fs.readFileSync(path.join(templateDir, f), 'utf8')));
    }

    const source = path.join(dir, SOURCE + extension);
    await vscode.window.showTextDocument(vscode.Uri.file(source));
    vscode.window.showInformationMessage(`Created ${name}/ with ${SOURCE}${extension}. Press F5 to debug it.`);
}

module.exports = { createProject };
