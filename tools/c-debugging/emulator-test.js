#!/usr/bin/env node
// Debugs the C program of tools/fixtures/c-demo in the emulator, without
// VS Code: the extension's build (sdccBuild.js) and C session (cSession.js)
// against the debug server of Calc-U's harness. Run by hand; it needs SDCC,
// make, a checkout of pc1600-sdk and a `calcu` built with its tests (Calc-U's
// docs/formats/harness.md §8).
//
// Usage: emulator-test.js <pc1600-sdk> <calcu> [<Makefile> <program>]
//   With a Makefile: samples the call stacks of that program instead.
'use strict';
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const SDK = path.resolve(__dirname, '..', '..'), EXTENSION = path.join(SDK, 'vscode', 'calcu-debug');
const { SdccBuild } = require(path.join(EXTENSION, 'sdccBuild.js'));
const { CSession } = require(path.join(EXTENSION, 'cSession.js'));

const PORT = 33990;
const [pc1600Sdk, calcu, makefile, programName] = process.argv.slice(2);
if (!calcu) { console.error('Usage: emulator-test.js <pc1600-sdk> <calcu> [<Makefile> <program>]'); process.exit(2); }

const pause = ms => new Promise(r => setTimeout(r, ms));
let failures = 0;
function check(what, got, wanted) {
    const ok = JSON.stringify(got) === JSON.stringify(wanted);
    if (!ok) failures++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : `: ${JSON.stringify(got)}, not ${JSON.stringify(wanted)}`}`);
}

// What VS Code and appAdapter.js do: a client of the app with a C session.
class Client {
    constructor(socket, info) {
        this.socket = socket;
        this.seq = 1;
        this.waiting = new Map();
        this.stops = [];
        this.log = [];
        this.c = new CSession(info, (q, a) => this.ask(q, a), text => this.log.push(text));
        let buffer = Buffer.alloc(0);
        socket.on('data', data => {
            buffer = Buffer.concat([buffer, data]);
            for (let end; (end = buffer.indexOf('\r\n\r\n')) >= 0;) {
                const length = Number(/Length: *(\d+)/i.exec(buffer.toString('ascii', 0, end))[1]);
                if (buffer.length < end + 4 + length) return;
                const message = JSON.parse(buffer.toString('utf8', end + 4, end + 4 + length));
                buffer = buffer.subarray(end + 4 + length);
                if (message.type === 'response') {
                    const { resolve, reject } = this.waiting.get(message.request_seq);
                    if (message.success) resolve(message.body || {}); else reject(new Error(message.message));
                } else if (message.event === 'stopped') this.c.stopped(message.body).then(tell => tell && this.stops.push(message.body.reason));
            }
        });
    }
    ask(command, args = {}) {
        const seq = this.seq++, body = Buffer.from(JSON.stringify({ seq, type: 'request', command, arguments: args }));
        this.socket.write(`Content-Length: ${body.length}\r\n\r\n`);
        this.socket.write(body);
        return new Promise((resolve, reject) => this.waiting.set(seq, { resolve, reject }));
    }
    async request(command, args = {}) { return await this.c.request(command, args) || this.ask(command, args); }
    async stop(ms = 10000) {
        for (const until = Date.now() + ms; Date.now() < until; await pause(5)) if (this.stops.length) return this.stops.shift();
        throw new Error('no stop');
    }
    async go(command) { await this.request(command, { threadId: 1 }); return this.stop(); }
    async frames() { return (await this.request('stackTrace', { threadId: 1 })).stackFrames; }
    async where() { return (await this.frames()).map(f => `${f.name}:${f.line}`).join(' < '); }
    async locals(index = 0) {
        const { scopes } = await this.request('scopes', { frameId: (await this.frames())[index].id });
        return Object.fromEntries((await this.request('variables', { variablesReference: scopes[0].variablesReference })).variables.map(v => [v.name, v.value]));
    }
    async value(expression) {
        const frameId = (await this.frames())[0].id;
        return this.request('evaluate', { expression, frameId, context: 'watch' }).then(r => r.result, err => `error: ${err.message}`);
    }
    breakpoints(file, breakpoints) { return this.request('setBreakpoints', { source: { path: file }, breakpoints }); }
}

async function session(info, test) {
    const app = spawn(calcu, ['--product', 'c1600', 'serve', '--dap', String(PORT)], { stdio: ['pipe', 'ignore', 'inherit'] });
    try {
        let socket;
        for (let i = 0; i < 40 && !socket; i++)
            socket = await new Promise(r => { const s = net.createConnection(PORT, '127.0.0.1'); s.once('connect', () => r(s)); s.once('error', () => setTimeout(r, 250)); });
        if (!socket) throw new Error(`${calcu} opened no debug server`);
        const client = new Client(socket, info);
        await client.request('initialize', { adapterID: 'c1600' });
        await client.ask('attach', { preset: path.join(EXTENSION, 'presets', 'debug-pc1600.pc1600'), program: { debugInfo: info.record, debugInfoDir: info.dir, after: 'call' } });
        await client.ask('configurationDone');
        await client.stop();
        await test(client);
    } finally {
        app.kill();
        await new Promise(r => app.once('exit', r));
    }
}

async function demo(c, dir, variant) {
    const main = path.join(dir, 'main.c'), shapes = path.join(dir, 'shapes.c'), inMemory = variant === 'variables', gone = '<not available here>';
    const line = (file, text) => fs.readFileSync(file, 'utf8').split('\n').findIndex(l => l.includes(text)) + 1;
    const at = { packed: line(main, 'packed.low = 5'), call: line(main, 'parts[i] = area'), sum: line(main, 'sum += parts'), handler: line(main, 'sum = handler'),
                 limit: line(main, 'limit(50'), last: line(main, 'twice(visits'), loop: line(main, 'for (i'),
                 a: line(shapes, 'int a = p'), weight: line(shapes, 'a += p->weight'), one: line(shapes, 'return 1'), fact: line(shapes, 'return n * fact'),
                 low: line(shapes, 'if (value < low)'), count: line(shapes, 'count++'), twice: line(shapes, 'return v + v') };
    await c.breakpoints(main, [{ line: at.call }]);
    await c.go('continue');
    check('stops on the line', await c.where(), `main:${at.call}`);
    check('sum', (await c.locals()).sum, inMemory ? '0' : gone);
    check('struct', await c.value('pts[1]'), '{x=4, y=5, weight=-20, name=0x' + (await c.value('pts[1].name')).slice(2) + '}');
    check('string', (await c.value('pts[2].name')).split(' ')[1], '"three"');
    check('char array', await c.value('label.tag'), '"hello"');
    check('long', await c.value('label.id'), '100000');
    check('unsigned long', await c.value('big'), '4000000000');
    check('float', await c.value('ratio * 2'), '3');
    check('bitfields', [await c.value('packed.low'), await c.value('packed.high')], ['5', '9']);
    check('union', await c.value('packed.u.bytes[1]'), '18');
    check('function pointer', /fact$/.test(await c.value('handler')), true);
    check('arithmetic', await c.value('(&pts[2] - pts) * 10 + i + 1'), '21');
    check('an unknown name', /unknown name/.test(await c.value('nope')), true);
    check('a register', /^0x/.test(await c.value('SP')), true);
    await c.go('stepIn');
    check('Step Into stops in the body', await c.where(), `area:${at.a} < main:${at.call}`);
    check('arguments', [await c.value('scale'), await c.value('p->weight')], ['1', '10']);
    await c.go('next');
    await c.go('next');
    check('a after a = 2 * 3', (await c.locals()).a, inMemory ? '6' : gone);
    check('the caller\'s i', (await c.locals(1)).i, '0');
    await c.go('stepOut');
    check('Step Out', await c.where(), `main:${at.call}`);
    await c.go('next');
    check('Step Over', await c.where(), `main:${at.sum}`);
    await c.breakpoints(main, []);
    await c.breakpoints(shapes, [{ line: at.weight, condition: 'p->weight == 30 && calls > 9' }]);
    await c.go('continue');
    check('a condition in C', [await c.value('p->name[0]'), await c.value('scale')], ["116 't'", '3']);
    await c.breakpoints(shapes, [{ line: at.fact, logMessage: 'fact {n + 0}' }, { line: at.one }]);
    await c.go('continue');
    check('recursion', await c.where(), [`fact:${at.one}`, ...Array(4).fill(`fact:${at.fact}`), `main:${at.handler}`].join(' < '));
    check('log messages', c.log.splice(0), ['fact 5', 'fact 4', 'fact 3', 'fact 2']);
    await c.breakpoints(shapes, []);
    await c.go('stepOut');
    check('Step Out of a recursion', (await c.frames()).length, 5);
    await c.go('next');
    check('Step Over ends in the same activation or its caller', (await c.frames()).length >= 4, true);
    await c.breakpoints(shapes, [{ line: at.low }]);
    await c.go('continue');
    check('an argument on the stack, popped by the callee', [await c.where(), await c.value('high'), await c.value('low')], [`limit:${at.low} < main:${at.limit}`, '20', '-3']);
    check('an argument in a register', await c.value('value'), inMemory ? "50 '2'" : `error: not available here`);
    await c.breakpoints(shapes, [{ line: at.count }]);
    await c.go('continue');
    check('a static local', [await c.value('count'), await c.where()], ['40', `visits:${at.count} < main:${at.last}`]);
    const frameId = (await c.frames())[0].id;
    await c.request('setExpression', { expression: 'count', value: '2 * 50', frameId });
    check('a changed variable', await c.value('count'), '100');
    const watch = await c.request('dataBreakpointInfo', { name: 'total', frameId });
    check('a watch on a variable', /^total \(0x[0-9A-F]{4}, 2 bytes\)$/.test(watch.description), true);
    await c.breakpoints(shapes, []);
    await c.request('setDataBreakpoints', { breakpoints: [{ dataId: watch.dataId, accessType: 'write' }] });
    check('the watch stops', await c.go('continue'), 'data breakpoint');
    // 232 + 120 + 20 + 0 + 2 * 2 * 101, its low byte or all of it written.
    await c.request('setDataBreakpoints', { breakpoints: [] });
    await c.go('next');
    check('total', await c.value('total'), String(16 + 0 + 216 + 120 + 20 + 0 + 2 * 202));
}

async function sample(c) {
    const { info } = c.c, byFile = new Map();
    for (const f of info.functions) if (f.name !== 'main' && f.lines.length > 1) byFile.set(f.lines[1].path, [...byFile.get(f.lines[1].path) || [], { line: f.lines[1].line }]);
    for (const [file, list] of byFile) await c.breakpoints(file, list);
    const seen = new Map();
    let stops = 0, whole = 0;
    for (; stops < 200; stops++) {
        await c.request('continue', { threadId: 1 });
        if (!await c.stop(3000).catch(() => undefined)) { await c.request('pause', { threadId: 1 }); await c.stop(); }
        if (!(await c.c.view.frames()).length) break; // the program has ended
        const names = (await c.frames()).map(f => f.name.replace(/^[0-9A-F]{4} .*/, '(ROM)')), text = names.join(' < ');
        if (names[names.length - 1] === 'main') whole++;
        seen.set(text, (seen.get(text) || 0) + 1);
        if (seen.get('(ROM)') > 3 || (names[0] === '(ROM)' && seen.get(text) > 2)) { stops++; break; }
    }
    for (const text of seen.keys()) console.log('    ', text);
    check(`of ${stops} stacks those that reach main`, whole, stops);
}

(async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'c-debugging-'));
    try {
        let file = makefile && path.resolve(makefile);
        if (!file) {
            fs.cpSync(path.join(SDK, 'tools', 'fixtures', 'c-demo'), path.join(dir, 'demo'), { recursive: true });
            file = path.join(dir, 'demo', 'Makefile');
        }
        const build = new SdccBuild({ makefile: file, storage: path.join(dir, 'debug'), variables: makefile ? {} : { PC1600_SDK: path.resolve(pc1600Sdk) } });
        await build.make();
        const programs = await build.programs(), program = programs.find(p => !programName || p.name === programName);
        for (const variant of ['variables', 'shipping']) {
            const built = await build.build(program, variant);
            console.log(`── ${program.name}, ${variant}${built.note ? `: ${built.note}` : ''}`);
            await session(built.info, c => (makefile ? sample(c) : demo(c, path.dirname(file), built.variant)));
        }
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
    console.log(`${failures} failure(s)`);
    process.exit(failures ? 1 : 0);
})().catch(err => { console.error(err); process.exit(1); });
