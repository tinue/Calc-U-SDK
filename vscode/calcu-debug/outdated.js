// Launch configurations of an older format. Each configuration this
// extension writes (the snippets, the dynamic ones) carries "sdkVersion":
// the SDK version whose configuration format it is, CONFIG_VERSION. One of
// type c1403 or c1600 without it, or of an older format, no longer works:
// the extension offers to delete it and to create the project again. There
// is no conversion. CONFIG_VERSION is raised only by a release that changes
// the format.
const vscode = require('vscode');

const CONFIG_VERSION = '0.9.0';
const TYPES = { c1403: 'Calc-U-1403', c1600: 'Calc-U-1600' };

// a < b, for dotted versions.
function older(a, b) {
    const pa = String(a).split(/[.-]/).map(Number), pb = String(b).split(/[.-]/).map(Number);
    for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) < (pb[i] || 0);
    return false;
}

function isOutdated(config) {
    return !!config && config.type in TYPES && (!config.sdkVersion || older(config.sdkVersion, CONFIG_VERSION));
}

// The folder's outdated launch configurations (its launch.json).
function outdatedIn(folder) {
    const configurations = vscode.workspace.getConfiguration('launch', folder.uri).get('configurations') || [];
    return configurations.filter(isOutdated);
}

const asked = new Set();

// Offers to delete the folder's outdated configurations, then to create the
// project again. Resolves when the user has answered.
async function offer(folder) {
    const stale = outdatedIn(folder);
    if (stale.length === 0) return;
    asked.add(folder.uri.toString());
    const names = stale.map(c => `"${c.name}"`).join(', ');
    const answer = await vscode.window.showWarningMessage(
        `${folder.name}: the launch configuration${stale.length > 1 ? 's' : ''} ${names} ${stale.length > 1 ? 'were' : 'was'} ` +
        `made by an older Calc-U SDK and no longer work${stale.length > 1 ? '' : 's'}. Delete, then create the project again?`,
        'Delete', 'Later');
    if (answer !== 'Delete') return;
    const launch = vscode.workspace.getConfiguration('launch', folder.uri);
    const kept = (launch.get('configurations') || []).filter(c => !isOutdated(c));
    await launch.update('configurations', kept, vscode.ConfigurationTarget.WorkspaceFolder);
    const type = stale[0].type;
    const again = await vscode.window.showInformationMessage(
        `Deleted ${names}.`, `${TYPES[type]}: Create Debug Project…`);
    if (again) vscode.commands.executeCommand(`${type}.createProject`);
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
