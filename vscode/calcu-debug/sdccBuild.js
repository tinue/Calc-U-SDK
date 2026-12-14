// Builds a C program (SDCC, a Makefile on pc1600-sdk's mk/pc1600.mk) for the
// debugger. The project's own `make` runs first, as the user would run it.
// Then its compile and link commands, which `make -n` tells, run once more
// with SDCC's debug output, writing into a folder of the extension's: what
// is in the project is always the program as the Makefile makes it.
//
// Two variants: `shipping`, the same code as the project's, and `variables`,
// in which SDCC keeps the variables in memory (it has no -O0; volatile does
// it), so that the debugger can show them. Plain Node, no vscode.
'use strict';
const { execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sdccInfo = require('./sdccInfo');

const DEBUG = ['--debug', '--i-code-in-asm', '--fverbose-asm'];
const IN_MEMORY = [...['char', 'int', 'long'].map(t => `-D${t}=volatile ${t}`), '--disable-warning', '361'];

// Where programs are besides the PATH: a VS Code started from the Dock has
// not the shell's PATH.
const FOLDERS = ['/opt/homebrew/bin', '/usr/local/bin'];

const isFile = p => { try { return fs.statSync(p).isFile(); } catch { return false; } };

// SDCC's folder: `setting` (the program or its folder), else from the PATH.
function sdccFolder(setting) {
    if (setting) {
        const dir = [setting, path.join(setting, 'bin'), path.dirname(setting)].find(d => isFile(path.join(d, 'sdcc')));
        if (!dir) throw new Error(`No sdcc at ${setting} (the setting c1600.sdccPath)`);
        return dir;
    }
    const dir = [...(process.env.PATH || '').split(path.delimiter), ...FOLDERS].find(d => d && isFile(path.join(d, 'sdcc')));
    if (!dir) throw new Error('SDCC not found. Install it (macOS: brew install sdcc), or set c1600.sdccPath to its folder');
    return dir;
}

// Runs a program: {code, output}, both outputs in one text.
function run(program, args, cwd, env) {
    return new Promise((resolve, reject) => {
        execFile(program, args, { cwd, env, maxBuffer: 64 << 20 }, (err, stdout, stderr) => {
            if (err && err.code === 'ENOENT') reject(new Error(`${program} not found`));
            else resolve({ code: err ? (typeof err.code === 'number' ? err.code : 1) : 0, stdout, output: stdout + stderr });
        });
    });
}

// ── What make runs ──────────────────────────────────────────────────────

// A shell line's simple commands, each its words.
function shellCommands(line) {
    const commands = [[]];
    const TOKEN = /\s+|(&&|\|\||[;|&()<>])|((?:[^\s;|&()<>"'\\]|\\.|"(?:[^"\\]|\\.)*"|'[^']*')+)|./gy;
    for (const [, operator, word] of line.matchAll(TOKEN)) {
        if (operator) commands.push([]);
        else if (word)
            commands[commands.length - 1].push(word.replace(/"((?:[^"\\]|\\.)*)"|'([^']*)'|\\(.)/g,
                (_, double, single, escaped) => double !== undefined ? double.replace(/\\(["\\$`])/g, '$1') : single !== undefined ? single : escaped));
    }
    return commands.filter(c => c.length);
}

// The sdcc commands in make's output: [{dir, args, output, sources}], the
// paths absolute.
function sdccCommands(text, dir) {
    const dirs = [dir], found = [];
    for (const line of text.replace(/\\\r?\n/g, ' ').split(/\r?\n/)) {
        let m;
        if ((m = /^\S*make\S*: Entering directory [`'"](.*)['"]$/.exec(line))) { dirs.push(m[1]); continue; }
        if (/^\S*make\S*: Leaving directory /.test(line)) { dirs.pop(); continue; }
        for (const words of shellCommands(line)) {
            if (path.basename(words[0]) !== 'sdcc') continue;
            const at = dirs[dirs.length - 1], args = words.slice(1), o = args.indexOf('-o');
            found.push({ dir: at, args, output: o < 0 ? undefined : path.resolve(at, args[o + 1]),
                         sources: args.filter((a, i) => /\.c$/.test(a) && args[i - 1] !== '-o').map(a => path.resolve(at, a)) });
        }
    }
    return found;
}

const isLink = c => c.output && /\.ihx$/.test(c.output);

// ── Messages ────────────────────────────────────────────────────────────

// SDCC's diagnostics: [{file, line, severity, message}].
function diagnostics(text, dir) {
    const found = [];
    for (const m of text.matchAll(/^(.+?\.[ch]):(\d+): (?:(error|warning) (\d+): (.*)|(syntax error: .*))$/gm))
        found.push({ file: path.resolve(dir, m[1]), line: Number(m[2]), severity: m[3] || 'error', message: m[5] || m[6], ...(m[4] && { code: Number(m[4]) }) });
    return found;
}

class BuildError extends Error {
    constructor(message, result) {
        super(message);
        Object.assign(this, result);
    }
}

// ── The build ───────────────────────────────────────────────────────────

// `makefile` (absolute); `sdccPath`: the setting; `storage`: the folder for
// the debugger's own files.
class SdccBuild {
    constructor({ makefile, sdccPath, storage, variables = {} }) {
        if (process.platform === 'win32') throw new Error('C programs can be debugged on macOS and Linux only');
        this.makefile = makefile;
        this.dir = path.dirname(makefile);
        this.storage = storage;
        const sdcc = sdccFolder(sdccPath);
        this.sdcc = path.join(sdcc, 'sdcc');
        this.env = { ...process.env, LC_ALL: 'C', PATH: [sdcc, process.env.PATH, ...FOLDERS].filter(Boolean).join(path.delimiter) };
        this.args = ['-f', path.basename(makefile), ...Object.entries(variables).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`)];
    }

    // Runs the project's make: {output, diagnostics, compiled: the sources}.
    // Throws a BuildError with the same when it fails.
    async make() {
        const { code, output } = await run('make', this.args, this.dir, this.env);
        const result = { output, diagnostics: diagnostics(output, this.dir), compiled: sdccCommands(output, this.dir).flatMap(c => c.sources) };
        if (code) {
            const n = result.diagnostics.filter(d => d.severity === 'error').length;
            const why = /^.*?(?:\*\*\*|\?ASlink-(?:Error|Warning)-)\s*(.*)$/m.exec(output);
            throw new BuildError(n ? `make: ${n} error${n === 1 ? '' : 's'}; see the Problems view` : `make: ${why ? why[1] : `exit status ${code}`}`, result);
        }
        return result;
    }

    // The programs the Makefile links: [{name, output, link, compiles}].
    async programs() {
        const { code, stdout, output } = await run('make', ['-n', '-B', '-o', 'sdk', ...this.args], this.dir, this.env);
        if (code) throw new Error(`make -n: ${output.trim().split('\n').pop()}`);
        const commands = sdccCommands(stdout, this.dir);
        const links = new Map(commands.filter(isLink).map(c => [c.output, c]));
        if (!links.size) throw new Error(`${this.makefile} links no .ihx file with sdcc`);
        return [...links.values()].map(link => {
            const inputs = new Set(link.args.map(a => path.resolve(link.dir, a)));
            const compiles = new Map(commands.filter(c => !isLink(c) && c.sources.length && inputs.has(c.output)).map(c => [c.output, c]));
            return { name: path.basename(link.output, '.ihx'), output: link.output, link, compiles };
        });
    }

    // Compiles and links `program` once more as `variant`; resolves to the
    // program as sdccInfo.load gives it. Throws a BuildError when SDCC fails.
    async debugBuild(program, variant) {
        const id = crypto.createHash('md5').update(program.output).digest('hex').slice(0, 8);
        const dir = path.join(this.storage, `${program.name}-${id}`, variant);
        fs.rmSync(dir, { recursive: true, force: true });
        fs.mkdirSync(dir, { recursive: true });
        const extra = [...DEBUG, ...(variant === 'variables' ? IN_MEMORY : [])];
        const objects = new Map(), asm = new Map(), queue = [];
        for (const [object, command] of program.compiles) {
            // Each in its own folder: two may have the same name.
            const out = path.join(dir, String(objects.size), path.basename(object));
            fs.mkdirSync(path.dirname(out));
            objects.set(object, out);
            asm.set(path.basename(command.sources[0], '.c'), out.replace(/\.[^.]*$/, '.asm'));
            queue.push({ command, args: [...this.redirect(command, out), ...extra] });
        }
        const sdcc = async (command, args) => {
            const { code, output } = await run(this.sdcc, args, command.dir, this.env);
            if (code) throw new BuildError(`sdcc failed: ${output.trim().split('\n')[0]}`, { output, diagnostics: diagnostics(output, command.dir) });
        };
        await Promise.all(Array.from({ length: Math.max(1, os.cpus().length) }, async () => {
            for (let job; (job = queue.shift());) await sdcc(job.command, job.args);
        }));
        const { link } = program, ihx = path.join(dir, `${program.name}.ihx`);
        const args = this.redirect(link, ihx).map(a => objects.get(path.resolve(link.dir, a)) || a);
        await sdcc(link, [...args, '--debug']);
        const compiles = [...program.compiles.values()];
        const includes = new Set(compiles.flatMap(c => [...c.sources.map(s => path.dirname(s)), ...c.args.flatMap((a, i) =>
            a === '-I' ? [path.resolve(c.dir, c.args[i + 1])] : a.startsWith('-I') ? [path.resolve(c.dir, a.slice(2))] : [])]));
        return sdccInfo.load(ihx, { sources: compiles.flatMap(c => c.sources), includes: [...includes], asm });
    }

    redirect(command, out) {
        return command.args.map((a, i) => (command.args[i - 1] === '-o' ? out : a));
    }

    // The debugger's program, as `variant`: {info, variant, note}. A
    // `variables` build that does not fit, or that SDCC refuses though the
    // project's own went through, gives the shipping one, and `note` why.
    async build(program, variant) {
        if (variant === 'shipping') return { info: await this.debugBuild(program, variant), variant };
        const hex = a => a.toString(16).toUpperCase().padStart(4, '0');
        let why;
        try {
            const info = await this.debugBuild(program, variant);
            if (!info.overlap) return { info, variant };
            why = `does not fit (code to ${hex(info.overlap.code)}, data from ${hex(info.overlap.data)})`;
        } catch (err) {
            if (!(err instanceof BuildError)) throw err;
            why = `failed (${err.message})`;
        }
        return { info: await this.debugBuild(program, 'shipping'), variant: 'shipping',
                 note: `${program.name}: the build that keeps the variables in memory ${why}. Debugging the shipping code; some variables are not available.` };
    }
}

// The Makefile of a C source: in its folder or above it, up to `root`.
function findMakefile(file, root) {
    for (let dir = path.dirname(file); ; dir = path.dirname(dir)) {
        const found = ['GNUmakefile', 'makefile', 'Makefile'].map(n => path.join(dir, n)).find(isFile);
        if (found) return fs.readdirSync(dir).includes(path.basename(found)) ? found : path.join(dir, 'Makefile');
        if (dir === root || dir === path.dirname(dir)) return undefined;
    }
}

module.exports = { SdccBuild, findMakefile, shellCommands, sdccCommands, diagnostics };
