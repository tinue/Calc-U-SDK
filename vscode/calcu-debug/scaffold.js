// "Create Debug Project…" of the debugger extension: asks what to write and
// the project's name, and makes the folder <name>/ in the workspace folder
// with the starting point from the SDK's machines/<machine>/templates/<target>/:
//
// - main.asm, the source (the template's NAME.asm, {{name}} filled with
//   "main"); the user may rename it later.
// - .gitignore, for the build outputs beside the source.
// - The template's preset, if it has one, in .calcu/: only targets whose
//   machine differs from the bundled clean start have one (a ROM extension
//   plugged into the bus). Its paths are relative to .calcu/ (`../main.bin`).
//   A program has none: F5 is "Debug current file" with the bundled preset.
// - The machine's include files a target lists (`includes`), for the
//   assemblers that have no search path of their own here (zasm, sdas); cuasm
//   finds the SDK's include folder itself (cuasmCheck.js).
//
// No launch configuration is written: "Debug current file" builds and
// debugs the source in the editor, finding the project's preset in .calcu/.
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const sdk = require('./sdk');

const SOURCE = 'main';
const PROJECT_DIR = '.calcu';

async function pickFolder() {
    const folders = vscode.workspace.workspaceFolders || [];
    if (folders.length === 0) {
        vscode.window.showWarningMessage('Open a folder first (File ▸ Open Folder…): the project is made in it.');
        return undefined;
    }
    if (folders.length === 1) return folders[0];
    return vscode.window.showWorkspaceFolderPick({ placeHolder: 'The folder to make the project in' });
}

// `product.targets`: each {id, machine, label, detail, assembler, includes},
// `machine` the SDK folder of its template and includes.
async function createProject(product) {
    const folder = await pickFolder();
    if (!folder) return;
    const target = await vscode.window.showQuickPick(product.targets, { placeHolder: 'What are you going to write?' });
    if (!target) return;
    const root = folder.uri.fsPath;
    const name = await vscode.window.showInputBox({
        prompt: `Name of the project: its folder in ${folder.name}, with ${SOURCE}.asm in it`,
        validateInput: v => !/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(v) ? 'Letters, digits, _, . and -'
            : fs.existsSync(path.join(root, v)) ? `${v} exists already` : undefined,
    });
    if (!name) return;

    const dir = path.join(root, name);
    const templateDir = path.join(sdk.machineDir(target.machine, 'templates'), target.id);
    const includeDir = sdk.machineDir(target.machine, 'include');
    const files = [
        ...fs.readdirSync(templateDir).map(f => [path.join(templateDir, f),
            f === 'gitignore' ? '.gitignore' : f.endsWith('.asm') ? f.replace('NAME', SOURCE) : path.join(PROJECT_DIR, f)]),
        ...(target.includes || []).map(f => [path.join(includeDir, f), f]),
    ];
    for (const [from, to] of files) {
        const out = path.join(dir, to);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, fs.readFileSync(from, 'utf8').split('{{name}}').join(SOURCE));
    }

    const source = path.join(dir, SOURCE + '.asm');
    await vscode.window.showTextDocument(vscode.Uri.file(source));
    vscode.window.showInformationMessage(`Created ${name}/ with ${SOURCE}.asm. Press F5 to debug it.`);
}

module.exports = { createProject };
