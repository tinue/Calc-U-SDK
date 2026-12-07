// "Create Debug Project…" of the debugger extension: writes a starting
// point for a new program (or ROM extension) into a workspace folder --
// the source, the project preset (machine + debug: block) and a .gitignore
// from the SDK's machines/<machine>/templates/<target>/, the machine's
// include files (machines/<machine>/include/), so the project stands
// alone, and one launch configuration. Never overwrites a file; the launch
// configuration is added to any that exist.
// "Create Debug Project Here…" (the Explorer's context menu on a folder)
// writes into that folder instead; the launch configuration stays in the
// workspace folder's launch.json, with paths into the subfolder.
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const sdk = require('./sdk');

async function pickFolder() {
    const folders = vscode.workspace.workspaceFolders || [];
    if (folders.length === 0) {
        vscode.window.showWarningMessage('Open the folder for the project first (File ▸ Open Folder…).');
        return undefined;
    }
    if (folders.length === 1) return folders[0];
    return vscode.window.showWorkspaceFolderPick({ placeHolder: 'The folder for the project' });
}

// `product`: its debug type (`type`) and what can be written (`targets`,
// each {id, machine, label, detail, assembler, preset, name, includes}:
// `machine` the SDK folder of its template and includes, `name` the
// source's default name, `includes` the include files it uses).
async function createProject(product, extensionPath, uri) {
    // `uri`: the folder clicked in the Explorer; else the workspace folder.
    const folder = uri ? vscode.workspace.getWorkspaceFolder(uri) : await pickFolder();
    if (!folder) {
        if (uri) vscode.window.showWarningMessage('The folder must be inside the workspace.');
        return;
    }
    const dir = uri ? uri.fsPath : folder.uri.fsPath;
    const sub = path.relative(folder.uri.fsPath, dir).split(path.sep).join('/');
    const inWorkspace = '${workspaceFolder}/' + (sub ? sub + '/' : '');
    const target = await vscode.window.showQuickPick(product.targets, { placeHolder: 'What are you going to write?' });
    if (!target) return;
    const name = await vscode.window.showInputBox({
        prompt: 'Name of the source file (without .asm)',
        value: target.name,
        validateInput: v => /^[A-Za-z_][A-Za-z0-9_-]*$/.test(v) ? undefined : 'Letters, digits, _ and -',
    });
    if (!name) return;

    const templateDir = sdk.machineDir(target.machine, 'templates');
    const includeDir = sdk.machineDir(target.machine, 'include');
    const files = [
        ...fs.readdirSync(path.join(templateDir, target.id)).map(f => [path.join(templateDir, target.id, f),
                                                                        f === 'gitignore' ? '.gitignore' : f.replace('NAME', name), true]),
        ...(target.includes || []).map(f => [path.join(includeDir, f), f, false]),
    ];
    const written = [], kept = [];
    for (const [from, outName, fill] of files) {
        const out = path.join(dir, outName);
        if (fs.existsSync(out)) {
            kept.push(outName);
            continue;
        }
        const text = fs.readFileSync(from, 'utf8');
        fs.writeFileSync(out, fill ? text.split('{{name}}').join(name) : text);
        written.push(outName);
    }

    // The launch configuration: the project preset, and the build of this
    // one source. Added next to any that exist (VS Code edits launch.json).
    const launch = vscode.workspace.getConfiguration('launch', folder.uri);
    const configurations = launch.get('configurations') || [];
    // One of the same name and type that builds the same file is this
    // project's, written before (e.g. for sc61 before cuasm): it gets this
    // template's project and build. Any other of that name stays as it is.
    const configName = sub ? `Debug ${sub}/${name}` : `Debug ${name}`;
    const wanted = {
        type: product.type,
        request: 'attach',
        name: configName,
        project: inWorkspace + target.preset,
        build: { assembler: target.assembler, file: inWorkspace + name + '.asm' },
    };
    const at = configurations.findIndex(c => c.name === configName);
    const old = configurations[at];
    const ours = old && old.type === product.type && old.build && old.build.file === wanted.build.file;
    const stale = ours && (old.build.assembler !== wanted.build.assembler || old.project !== wanted.project);
    if (at < 0 || stale) {
        if (at < 0) configurations.push(wanted);
        else configurations[at] = { ...old, project: wanted.project, build: wanted.build };
        await launch.update('configurations', configurations, vscode.ConfigurationTarget.WorkspaceFolder);
        if (!launch.get('version')) await launch.update('version', '0.2.0', vscode.ConfigurationTarget.WorkspaceFolder);
        written.push(`.vscode/launch.json ("${configName}"${at < 0 ? '' : `, now built with ${target.assembler}`})`);
    } else if (!ours) {
        kept.push(`launch configuration "${configName}" (not this project's: check its build)`);
    }

    const source = path.join(dir, name + '.asm');
    if (fs.existsSync(source)) await vscode.window.showTextDocument(vscode.Uri.file(source));
    vscode.window.showInformationMessage(
        `Created ${written.join(', ') || 'nothing new'}` + (kept.length ? `; kept the existing ${kept.join(', ')}` : '') +
        `. Press F5 with "${configName}" to debug.`);
}

module.exports = { createProject };
