#!/usr/bin/env node
// The debugging of C programs (vscode/calcu-debug/sdccInfo.js, z80Stack.js,
// cView.js, sdccBuild.js) on what SDCC wrote for tools/fixtures/c-demo, with
// a made-up machine in place of the emulator. tools/check runs it.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), EXTENSION = path.join(ROOT, 'vscode', 'calcu-debug');
const DEMO = path.join(ROOT, 'tools', 'fixtures', 'c-demo'), DEBUG = path.join(DEMO, 'debug');
const sdccInfo = require(path.join(EXTENSION, 'sdccInfo.js'));
const { length, StackDepths } = require(path.join(EXTENSION, 'z80Stack.js'));
const { CView } = require(path.join(EXTENSION, 'cView.js'));
const { hitsMeet } = require(path.join(EXTENSION, 'cSession.js'));
const { sdccCommands, diagnostics } = require(path.join(EXTENSION, 'sdccBuild.js'));

let failures = 0, passed = 0;
function check(what, got, wanted) {
    if (JSON.stringify(got) === JSON.stringify(wanted)) { passed++; return; }
    failures++;
    console.log(`FAIL C debugging, ${what}: ${JSON.stringify(got)}, not ${JSON.stringify(wanted)}`);
}

const info = sdccInfo.load(path.join(DEBUG, 'DEMO.ihx'), { sources: ['main.c', 'shapes.c'].map(f => path.join(DEMO, f)), includes: [DEMO],
    asm: new Map(['main', 'shapes'].map(m => [m, path.join(DEBUG, `${m}.asm`)])) });
const lineOf = (file, text) => fs.readFileSync(path.join(DEMO, file), 'utf8').split('\n').findIndex(l => l.includes(text)) + 1;
const fn = (name, module) => info.functions.find(f => f.name === name && (!module || f.module === module));
const atLine = (f, line) => f.lines.find(l => l.line === line).start;

function record() {
    const { record: r } = info;
    check('the functions', info.functions.map(f => `${f.module}.${f.name}`), ['main.twice', 'main.main', 'shapes.twice', 'shapes.area', 'shapes.fact', 'shapes.limit', 'shapes.visits']);
    check('functions do not overlap', info.functions.every((f, i, all) => !i || all[i - 1].hi < f.lo), true);
    check('the sources', r.sources.map(s => s.path), ['../main.c', '../shapes.c']);
    check('each line has bytes of the program', r.lines.every(([, a, n]) => n > 0 && a >= r.outputs[0].start && a + n <= r.outputs[0].start + r.outputs[0].size), true);
    const first = r.lines.find(l => l[1] === r.breakpoints[0].value);
    check('the stop in main is its first statement', [r.sources[first[3]].path, first[4]], ['../main.c', lineOf('main.c', 'int sum = 0')]);
    check('a symbol', r.symbols.find(s => s.name === 'total').value, info.variables.find(v => v.name === 'total').address);
    check('apart from its data', info.overlap, undefined);
    check('an overlap', sdccInfo.overlap({ start: 0xC0C5, data: Buffer.alloc(0x235C) }, new Map([['DATA', { start: 0xE3E0, size: 0x4EF }]])), { code: 0xE420, data: 0xE3E0 });
}

function stack() {
    const bytes = text => Buffer.from(text.replace(/ /g, ''), 'hex');
    for (const [code, n] of [['00', 1], ['3E01', 2], ['210000', 3], ['CD0000', 3], ['C20000', 3], ['FA0000', 3], ['E67F', 2], ['1805', 2], ['CB27', 2], ['ED53 0000', 4], ['EDB0', 2],
        ['DDE5', 2], ['DD210000', 4], ['DD7EFF', 3], ['DD36FF00', 4], ['DDCB0046', 4], ['FD39', 2], ['FD6E00', 3], ['FDE1', 2], ['DD34FF', 3], ['DD2E01', 3], ['E704 0040', 4], ['EB', 1], ['F9', 1]])
        check(`the length of ${code}`, length(a => bytes(code + '000000')[a], 0), n);
    const depths = code => new StackDepths({ start: 0x1000, data: bytes(code) }).routine(0x1000);
    check('ld hl / add hl,sp / ld sp,hl', depths('21F7FF 39 F9 00 C9').at.get(0x1005).depth, 9);
    check('a frame of IY', depths('FD21F8FF FD39 FDF9 00 C9').at.get(0x1008).depth, 8);
    check('arguments popped by the callee', depths('E1 33 E9').pops, 1);
    check('a caller of it', depths('C5 33 CD0810 00 C9 00 E1 33 E9').at.get(0x1005).depth, 0);
    check('a helper that sets IX up', (({ depth, ix }) => [depth, ix])(depths('CD0510 00 C9 E1 DDE5 DD210000 DD39 E9').at.get(0x1003)), [2, 2]);
    check('an unknown stack pointer', depths('310080 00 C9').at.get(0x1003).depth, undefined);
    for (const f of info.functions)
        check(`the stack in ${f.name}`, [...info.stack.routine(f.lo).at.values()].filter(s => s.depth === undefined).length, 0);
    check('what they pop', info.functions.map(f => info.stack.routine(f.lo).pops), [0, 0, 0, 0, 0, 1, 0]);
}

// A machine stopped in the demo: memory and registers made up.
async function view() {
    const memory = Buffer.alloc(0x10000), registers = { AF: 0, BC: 0, DE: 0, HL: 0, IX: 0, IY: 0, SP: 0xF000, PC: 0 };
    info.program.data.copy(memory, info.program.start);
    const word = (a, v) => memory.writeUInt16LE(v & 0xFFFF, a);
    const address = name => info.variables.find(v => v.name === name && !v.in).address;
    const c = new CView(info, async (command, args) => {
        if (command === 'readMemory') return { data: memory.subarray(Number(args.memoryReference), Number(args.memoryReference) + args.count).toString('base64') };
        if (command === 'writeMemory') { Buffer.from(args.data, 'base64').copy(memory, Number(args.memoryReference)); return {}; }
        if (command === 'scopes') return { scopes: [{ variablesReference: 1 }] };
        return { variables: Object.entries(registers).map(([name, v]) => ({ name, value: `0x${v.toString(16).padStart(4, '0')} (${v})` })) };
    });
    const stop = r => { Object.assign(registers, r); c.stopped(); return c.frames(); };
    const locals = async f => Object.fromEntries(await Promise.all(c.locals(f).map(async v => [v.name, (await c.variable(v.name, c.place(v, f))).value])));
    const value = async (text, f) => c.evaluate(text, f).then(v => c.variable('', v)).then(v => v.value, err => err.message);
    // The address after the CALL of `to` in `f`.
    const after = (f, to) => { for (let a = f.lo; a < f.hi; a++) if (memory[a] === 0xCD && memory.readUInt16LE(a + 1) === to.lo) return a + 3; };

    const main = fn('main'), area = fn('area'), limit = fn('limit'), fact = fn('fact');
    const call = lineOf('main.c', 'parts[i] = area');
    let [f] = await stop({ PC: atLine(main, call), SP: 0xF000, DE: 0xE01A });
    check('a variable whose register SDCC does not tell', (await locals(f)).sum, '<not available here>');
    check('sloc, SDCC\'s own, is hidden', Object.keys(await locals(f)), ['i', 'sum', 'parts']);

    // main calls area, which has pushed IX and `scale`.
    const point = address('pts');
    word(point + 2, -20);
    const body = atLine(area, lineOf('shapes.c', 'int a = p')), { depth } = info.stack.routine(area.lo).at.get(body);
    const entry = 0xEF80;
    word(entry, after(main, area));
    word(entry - 4, 3);
    const inArea = await stop({ PC: body, SP: entry - depth, BC: point });
    check('the call stack', inArea.map(x => [x.function.name, x.line.line]), [['area', lineOf('shapes.c', 'int a = p')], ['main', call]]);
    check('a register and a stack argument', [await value('p->weight', inArea[0]), await value('scale', inArea[0])], ['-20', '3']);
    check('a register in a caller', (await locals(inArea[1])).sum, '<not available here>');
    // `ld a,(bc)` is an operation of its own, the `ld l,c` after it only half of one.
    check('between two operations of a line', await stop({ PC: body + 1 }).then(([x]) => value('p->weight', x)), '-20');
    check('within an operation', await stop({ PC: body + 2 }).then(([x]) => value('p', x)), '<not available here>');

    // limit: an argument on the stack, no frame pointer.
    word(entry, after(main, limit));
    memory[entry + 2] = 20;
    [f] = await stop({ PC: limit.lo, SP: entry, HL: 0x00FD });
    check('an argument above the return address', await value('high', f), '20');
    check('an argument in its register', await value('low', f), '-3');
    check('one the optimizer loads later', await value('value', f), '<not available here>');

    // In the ROM, called from fact, with words on the stack that only look like returns.
    word(0xEF00, after(main, area) + 1);
    word(0xEF02, after(fact, fact));
    word(0xEF04, 5);
    word(0xEF06, after(main, limit));
    check('from the ROM', (await stop({ PC: 0x0AE3, SP: 0xEF00 })).map(x => (x.native ? 'ROM' : x.function.name)), ['ROM', 'fact', 'main']);

    memory.write('hello\0', address('label') + 4, 'latin1');
    memory.writeFloatLE(1.5, address('ratio'));
    memory.writeUInt32LE(4000000000, address('big'));
    memory[address('packed')] = 5 | 9 << 3;
    word(address('packed') + 1, 0x1234);
    word(address('handler'), fact.lo);
    [f] = await stop({ PC: atLine(main, call), SP: 0xF000 });
    for (const [text, wanted] of [['label.tag', '"hello"'], ['ratio * 2', '3'], ['big', '4000000000'], ['packed.low + packed.high * 10', '95'], ['packed.u.bytes[0]', "52 '4'"],
        ['handler == fact', '1'], ['&pts[2] - pts', '2'], ['-(1 + 2) * 3 % 5', '-4'], ['1 << 4 | 3', '19'], ["'A' + 1", '66'], ['!total || 0', '1'],
        ['7 / 0', 'division by zero'], ['pts[1', "missing ']'"], ['pts.x', "no member 'x'"], ['nope', "unknown name 'nope'"], ['1 2', "unexpected '2'"]])
        check(text, await value(text, f), wanted);
    check('the app\'s notation for memory goes to the app', await c.evaluate('[0xF000]', f).catch(err => err.constructor.name), 'UnknownName');
    const packed = await c.evaluate('packed.high', f);
    await c.assign(packed, '30', f);
    check('a bit field written', [await value('packed.high', f), await value('packed.low', f)], ['30', '5']);
    await c.assign(await c.evaluate('pts[2].weight', f), '-2', f);
    check('a member written', await value('pts[2].weight', f), '-2');
    check('names', [await c.variable('', await c.evaluate('pts', f)), await c.variable('', await c.evaluate('handler', f))].map(v => v.type), ['struct[3]', 'int (*)()']);
}

function build() {
    const text = "make[1]: Entering directory `/p/sub'\nmkdir -p build; sdcc -mz80 -DNAME=\"a b\" -I../inc -c -o build/a.rel a.c\npython3 gen.py sdcc.c\n"
        + "make[1]: Leaving directory `/p/sub'\n/opt/bin/sdcc --no-std-crt0 \\\n   -o build/A.ihx crt0.rel sub/build/a.rel\n";
    check('make\'s sdcc commands', sdccCommands(text, '/p'), [
        { dir: '/p/sub', args: ['-mz80', '-DNAME=a b', '-I../inc', '-c', '-o', 'build/a.rel', 'a.c'], output: '/p/sub/build/a.rel', sources: ['/p/sub/a.c'] },
        { dir: '/p', args: ['--no-std-crt0', '-o', 'build/A.ihx', 'crt0.rel', 'sub/build/a.rel'], output: '/p/build/A.ihx', sources: [] }]);
    check('SDCC\'s messages', diagnostics("main.c:12: error 20: Undefined identifier 'x'\nmain.c:5: syntax error: token -> '}' ; column 1\nx.h:3: warning 85: unused\n", '/p'), [
        { file: '/p/main.c', line: 12, severity: 'error', message: "Undefined identifier 'x'", code: 20 },
        { file: '/p/main.c', line: 5, severity: 'error', message: "syntax error: token -> '}' ; column 1" },
        { file: '/p/x.h', line: 3, severity: 'warning', message: 'unused', code: 85 }]);
    check('hit conditions', [hitsMeet('3', 3), hitsMeet('>= 3', 2), hitsMeet('%2', 4), hitsMeet('!=1', 1)], [true, false, true, false]);
    for (const { path: file } of JSON.parse(fs.readFileSync(path.join(EXTENSION, 'package.json'), 'utf8')).contributes.grammars)
        check(`${file} is a grammar`, typeof JSON.parse(fs.readFileSync(path.join(EXTENSION, file), 'utf8')).scopeName, 'string');
}

(async () => {
    record();
    stack();
    await view();
    build();
    if (!failures) console.log(`ok   C debugging: ${passed} checks on tools/fixtures/c-demo`);
    process.exit(failures ? 1 : 0);
})().catch(err => { console.log(`FAIL C debugging: ${err.stack}`); process.exit(1); });
