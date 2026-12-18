// A debug session of a C program, between VS Code and the app's debug server:
// the requests the C view (cView.js) answers instead of the app, steps that
// stay in C, and breakpoint conditions in C. All else goes through as it is.
// Plain Node, no vscode.
'use strict';
const path = require('path');
const { CView, UnknownName, FRAMES, REFERENCES, APP_FRAME, hex } = require('./cView');

const THREAD = 1; // the Z80's
const STEPS_AT_MOST = 1000; // of the app's, for one of the user's

// Whether a hit count meets a breakpoint's hitCondition (Calc-U's docs/DAP.md).
function hitsMeet(condition, hits) {
    const m = /^\s*(==|=|!=|>=|<=|>|<|%)?\s*(0x[0-9a-f]+|\d+)\s*$/i.exec(condition);
    if (!m) return true;
    const n = Number(m[2]);
    switch (m[1]) {
        case '!=': return hits !== n;
        case '>=': return hits >= n;
        case '<=': return hits <= n;
        case '>': return hits > n;
        case '<': return hits < n;
        case '%': return n > 0 && hits % n === 0;
        default: return hits === n;
    }
}

class CSession {
    // `info`: the program (sdccInfo.load). `ask(command, args)`: a request to
    // the app, resolves to its body. `output(text)`: a line for the Debug Console.
    constructor(info, ask, output) {
        this.ask = ask;
        this.output = output;
        this.rules = new Map(); // a breakpoint's id → {path, condition, hitCondition, logMessage, hits}
        this.load(info);
    }

    // The session has another program: after a restart.
    load(info) {
        this.info = info;
        this.view = new CView(info, this.ask);
        this.step = undefined;
        for (const rule of this.rules.values()) rule.hits = 0;
    }

    // ── Requests ────────────────────────────────────────────────────────

    // Resolves to the body of the answer; to undefined when the request is
    // the app's (its `args` may have been changed for it). Throws what to answer with.
    async request(command, args) {
        const handler = this[`on_${command}`];
        return handler ? handler.call(this, args) : undefined;
    }

    on_continue() { this.step = undefined; this.view.stopped(); }
    on_next(args) { return this.begin('next', args); }
    on_stepIn(args) { return this.begin('stepIn', args); }
    on_stepOut(args) { return this.begin('stepOut', args); }

    async on_stackTrace(args) {
        if (args.threadId !== THREAD) return undefined;
        const frames = await this.view.frames();
        if (!frames.length) return undefined;
        const shown = [];
        for (const [i, f] of frames.entries()) {
            if (f.native) {
                const { stackFrames } = await this.ask('stackTrace', { threadId: THREAD, startFrame: 0, levels: 1 });
                shown.push({ ...stackFrames[0], presentationHint: 'subtle' });
            } else
                shown.push({ id: FRAMES + i, name: f.function.name, line: f.line ? f.line.line : 0, column: f.line ? 1 : 0, instructionPointerReference: hex(f.pc),
                             ...(f.line && { source: { name: path.basename(f.line.path), path: f.line.path } }) });
        }
        const from = args.startFrame || 0;
        return { stackFrames: shown.slice(from, args.levels ? from + args.levels : undefined), totalFrames: shown.length };
    }

    async on_scopes(args) {
        const frame = await this.view.frame(args.frameId);
        if (!frame) return undefined;
        const { scopes } = frame.halves ? await this.ask('scopes', { frameId: APP_FRAME }) : { scopes: [] };
        return { scopes: [...this.view.scopes(frame), ...scopes] };
    }

    async on_variables(args) {
        if (args.variablesReference < REFERENCES) return undefined;
        const list = await this.view.list(args.variablesReference, args.start, args.count);
        return { variables: await Promise.all(list.map(([name, value]) => this.view.variable(name, value))) };
    }

    // The frame of a request; without one the innermost of C.
    async frameOf(args) {
        return args.frameId === undefined ? (await this.view.frames()).find(f => !f.native) : this.view.frame(args.frameId);
    }

    async on_evaluate(args) {
        // The app's `asm` command, and the lines of a block it starts.
        if (args.context === 'repl') {
            const text = args.expression.trim();
            if (this.asmBlock || /^asm\b/.test(text)) {
                this.asmBlock = this.asmBlock ? text !== '' && text !== '.' : /^asm\s+(?!undo\b)\S+$/.test(text);
                if (args.frameId >= FRAMES) args.frameId = APP_FRAME;
                return undefined;
            }
        }
        const frame = await this.frameOf(args);
        if (!frame) return undefined;
        try {
            const { value, ...rest } = await this.view.variable('', await this.known(args.expression, frame));
            return { ...rest, name: undefined, result: value };
        } catch (err) {
            if (!(err instanceof UnknownName)) throw err;
            args.frameId = APP_FRAME; // a register, a symbol of the ROM
            return undefined;
        }
    }

    // An expression's value; one that is not available is an error.
    async known(text, frame) {
        const v = await this.view.evaluate(text, frame);
        if (v.why) throw new Error(v.why);
        return v;
    }

    // The value called `name` in the list of a reference, or undefined. An
    // array's element is asked for by its index: the list has the first ones only.
    async child(reference, name) {
        const index = /^\[(\d+)\]$/.exec(name);
        const list = await (index ? this.view.list(reference, Number(index[1]), 1) : this.view.list(reference));
        return (list.find(([n]) => n === name) || [])[1];
    }

    async on_setVariable(args) {
        if (args.variablesReference < REFERENCES) { this.view.stack = undefined; return undefined; } // a register
        const target = await this.child(args.variablesReference, args.name);
        if (!target) throw new Error(`No variable ${args.name} here`);
        const { name, ...rest } = await this.view.assign(target, args.value, await this.frameOf({}));
        return rest;
    }

    async on_setExpression(args) {
        const frame = await this.frameOf(args);
        if (!frame) throw new Error('Only variables of the C program can be changed here');
        const { name, ...rest } = await this.view.assign(await this.known(args.expression, frame), args.value, frame);
        return rest;
    }

    async on_dataBreakpointInfo(args) {
        let target;
        if (args.variablesReference >= REFERENCES)
            target = await this.child(args.variablesReference, args.name);
        else if (!args.variablesReference) {
            const frame = await this.frameOf(args);
            try {
                target = frame && await this.view.evaluate(args.name, frame);
            } catch (err) {
                if (!(err instanceof UnknownName)) return { dataId: null, description: err.message };
            }
            if (args.frameId >= FRAMES) args.frameId = APP_FRAME;
        }
        if (!target) return undefined;
        if (target.address === undefined) return { dataId: null, description: 'It is not in memory here; only memory can be watched' };
        const bytes = Math.max(1, target.type.size);
        const info = await this.ask('dataBreakpointInfo', { name: hex(target.address), bytes });
        return { ...info, description: `${args.name} (${hex(target.address)}, ${bytes} byte${bytes === 1 ? '' : 's'})` };
    }

    // Conditions, hit counts and log messages of breakpoints in the program's
    // sources are C: the app gets the breakpoints without them, and they are
    // worked out here at each stop.
    async on_setBreakpoints(args) {
        const file = args.source && args.source.path;
        if (!file || !(this.info.files.includes(file) || /\.[ch]$/i.test(file))) return undefined;
        for (const [id, rule] of [...this.rules]) if (rule.path === file) this.rules.delete(id);
        const wanted = args.breakpoints || [];
        const body = await this.ask('setBreakpoints', { ...args, breakpoints: wanted.map(({ condition, hitCondition, logMessage, ...b }) => b) });
        body.breakpoints.forEach((b, i) => {
            const { condition, hitCondition, logMessage } = wanted[i] || {};
            if (condition || hitCondition || logMessage) this.rules.set(b.id, { path: file, condition, hitCondition, logMessage, hits: 0 });
        });
        return body;
    }

    // ── Stops ───────────────────────────────────────────────────────────

    // The machine stopped (the event's body): resolves to whether VS Code is
    // told, or the machine was sent on.
    async stopped({ reason, threadId, hitBreakpointIds = [] }) {
        this.view.stopped();
        if (threadId !== undefined && threadId !== THREAD) { this.step = undefined; return true; }
        try {
            let on;
            if (reason === 'breakpoint' && hitBreakpointIds.length && !await this.holds(hitBreakpointIds)) on = this.step ? await this.onward() : 'continue';
            else if (reason === 'step' && this.step) on = await this.onward();
            if (on) { await this.send(on); return false; }
        } catch (err) {
            this.output(`The C view: ${err.message}`);
        }
        this.step = undefined;
        return true;
    }

    send(command) {
        this.view.stopped();
        return this.ask(command, { threadId: THREAD });
    }

    // A step of the user's begins. One by instructions, Step Into (Verbose) and
    // one that starts outside C are the app's alone.
    async begin(command, args) {
        this.step = undefined;
        if (args.threadId === THREAD && args.granularity !== 'instruction' && !args.verbose) {
            const [frame] = await this.view.frames();
            if (frame && !frame.native && frame.entry !== undefined)
                this.step = { command, entry: frame.entry, line: frame.line && frame.line.line, left: STEPS_AT_MOST };
        }
        this.view.stopped();
        return undefined;
    }

    // What the app has to do to end the step, or undefined when it has ended:
    // the app's steps know lines, but neither which function the step began
    // in nor that code without a C source (the ROM, the library) is to be passed.
    async onward() {
        const { step } = this, frames = await this.view.frames(), [top] = frames;
        if (!top || !step.left--) return undefined;
        if (top.native) return 'stepOut';
        const depth = frames.findIndex(f => f.entry === step.entry);
        if (step.command === 'stepOut') return depth < 0 ? undefined : 'stepOut';
        if (depth > 0) {
            if (step.command === 'next') return 'stepOut';
            // In a function's head the arguments are not in their places yet.
            const { lines, lo } = top.function;
            return top.pc === lo && lines.length > 1 && lines[0].line !== lines[1].line && this.info.stack.usesIx(lo) ? 'next' : undefined;
        }
        // Back in the middle of the line the step began on.
        return depth === 0 && top.line && top.line.line === step.line && top.pc !== top.line.start ? step.command : undefined;
    }

    // Whether one of the breakpoints hit pauses; log messages are written.
    async holds(ids) {
        let pause = false;
        for (const id of ids) {
            const rule = this.rules.get(id);
            if (!rule) { pause = true; continue; }
            if (rule.condition) {
                try {
                    if (!await this.number(rule.condition)) continue;
                } catch (err) {
                    this.output(`Breakpoint condition '${rule.condition}': ${err.message}`);
                    pause = true;
                    continue;
                }
            }
            rule.hits++;
            if (rule.hitCondition && !hitsMeet(rule.hitCondition, rule.hits)) continue;
            if (rule.logMessage) this.output(await this.message(rule.logMessage));
            else pause = true;
        }
        return pause;
    }

    // What the app says an expression is.
    inApp(expression) { return this.ask('evaluate', { expression, frameId: APP_FRAME, context: 'watch' }); }

    // An expression's number: of C, else of the app (a register, a ROM symbol).
    async number(text) {
        const frame = await this.frameOf({});
        try {
            if (!frame) throw new UnknownName('');
            return Number(await this.view.number(await this.view.evaluate(text, frame)));
        } catch (err) {
            if (!(err instanceof UnknownName)) throw err;
            const { result } = await this.inApp(text);
            return Number(/^-?(0x[0-9A-Fa-f]+|\d+)/.exec(result)[0]);
        }
    }

    // A log message, its {expressions} filled in.
    async message(text) {
        const parts = text.split(/\{([^{}]*)\}/); // the odd ones are the expressions
        for (let i = 1; i < parts.length; i += 2) {
            const expression = parts[i];
            try {
                parts[i] = (await this.on_evaluate({ expression }) || await this.inApp(expression)).result;
            } catch (err) {
                parts[i] = `{${err.message}}`;
            }
        }
        return parts.join('');
    }
}

module.exports = { CSession, hitsMeet };
