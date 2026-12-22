// Launch configurations of an older format. Each configuration this
// extension writes (the snippets, the dynamic ones) carries "sdkVersion":
// the SDK version whose configuration format it is, CONFIG_VERSION. One
// without it, of an older format, or of the type c1403 (the PC-14xx and the
// PC-1360 before SDK 1.2.0, now c1600 too) no longer works: the extension
// offers to delete it and to create the project again. There is no
// conversion. CONFIG_VERSION is raised only by a release that changes the
// format.
const vscode = require('vscode');

const CONFIG_VERSION = '0.9.0';
const TYPE = 'c1600', GONE = ['c1403'];

// a < b, for dotted versions.
function older(a, b) {
    const pa = String(a).split(/[.-]/).map(Number), pb = String(b).split(/[.-]/).map(Number);
    for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) < (pb[i] || 0);
    return false;
}

function isOutdated(config) {
    return !!config && (GONE.includes(config.type) ||
        config.type === TYPE && (!config.sdkVersion || older(config.sdkVersion, CONFIG_VERSION)));
}

// Where launch configurations that reach the folder are kept: its launch.json,
// the .code-workspace file, and the "launch" block of the user settings. Each
// place has its own list; the merged value would name an entry without saying
// which file it is in.
function places(folder) {
    const T = vscode.ConfigurationTarget;
    const found = vscode.workspace.getConfiguration(undefined, folder.uri).inspect('launch') || {};
    return [
        { target: T.WorkspaceFolder, launch: found.workspaceFolderValue, where: '' },
        // Without a .code-workspace file this is the folder's launch.json again.
        { target: T.Workspace, launch: vscode.workspace.workspaceFile && found.workspaceValue, where: ' (workspace file)' },
        { target: T.Global, launch: found.globalValue, where: ' (user settings)' },
    ].map(p => ({ ...p, all: (p.launch && p.launch.configurations) || [] }))
        .map(p => ({ ...p, stale: p.all.filter(isOutdated) }))
        .filter(p => p.stale.length > 0);
}

// Removes a place's outdated configurations; its other ones stay.
async function remove(folder, place) {
    const kept = place.all.filter(c => !isOutdated(c));
    if (place.target === vscode.ConfigurationTarget.Global) {
        // In settings.json "launch" is one setting: written whole, or removed
        // when nothing but its version is left.
        const launch = { ...place.launch, configurations: kept };
        const empty = !kept.length && Object.keys(launch).every(k => k === 'version' || k === 'configurations');
        await vscode.workspace.getConfiguration().update('launch', empty ? undefined : launch, place.target);
    } else {
        await vscode.workspace.getConfiguration('launch', folder.uri).update('configurations', kept, place.target);
    }
}

const asked = new Set();

// Offers to delete the outdated configurations that reach the folder, each
// where it is, then to create the project again. Resolves when the user has answered.
async function offer(folder) {
    const found = places(folder);
    const stale = found.flatMap(p => p.stale);
    if (stale.length === 0) return;
    asked.add(folder.uri.toString());
    const names = found.flatMap(p => p.stale.map(c => `"${c.name}"${p.where}`)).join(', ');
    const answer = await vscode.window.showWarningMessage(
        `${folder.name}: the launch configuration${stale.length > 1 ? 's' : ''} ${names} ${stale.length > 1 ? 'were' : 'was'} ` +
        `made by an older Calc-U SDK and no longer work${stale.length > 1 ? '' : 's'}. Delete, then create the project again?`,
        'Delete', 'Later');
    if (answer !== 'Delete') return;
    try {
        // Read again: the question may have been open for a while.
        for (const place of places(folder)) await remove(folder, place);
    } catch (err) {
        vscode.window.showErrorMessage(`Could not delete ${names}: ${err.message}`);
        return;
    }
    const again = await vscode.window.showInformationMessage(
        `Deleted ${names}.`, 'Calc-U-1600: Create Debug Project…');
    if (again) vscode.commands.executeCommand(`${TYPE}.createProject`);
}

// Each workspace folder once per session.
function checkFolders(folders) {
    for (const folder of folders || [])
        if (!asked.has(folder.uri.toString())) offer(folder);
}

function activate(context) {
    checkFolders(vscode.workspace.workspaceFolders);
    context.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(e => checkFolders(e.added)));
}

module.exports = { CONFIG_VERSION, older, isOutdated, offer, activate };
