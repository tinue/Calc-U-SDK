// The debug adapter VS Code talks to: every message goes to the app's debug
// server (127.0.0.1) and back as it is, but two. `restart`: VS Code restarts a
// session with the configuration it started with, so with the program of
// then; here the program is built again first, and the request carries the
// new one. When the build fails, the app never sees the request: the error is
// shown, the machine stays as it is and the session goes on. The request is
// answered as done then, since VS Code drops a session whose restart fails.
// And in a session of a C program, what its C session answers or holds back
// (cSession.js).
'use strict';
const net = require('net');
const vscode = require('vscode');
const { CSession } = require('./cSession');
const { DapConnection } = require('./dapConnection');

const HOST = '127.0.0.1';

// `rebuild(configuration)`: builds, and resolves to {configuration, sent, info},
// `sent` called when the app has restarted with it, `info` the C program;
// throws when it fails. `info`: the C program the session starts with, if it is one.
class AppAdapter {
    constructor(socket, rebuild, info) {
        this.rebuild = rebuild;
        this.messages = new vscode.EventEmitter();
        this.onDidSendMessage = this.messages.event;
        this.restarts = new Map(); // the seq of a restart under way → what its build gave
        this.app = new DapConnection(socket, message => this.received(message),
                                     () => this.messages.fire({ seq: 0, type: 'event', event: 'terminated' }));
        this.setProgram(info);
    }

    setProgram(info) {
        if (!info) this.c = undefined;
        else if (this.c) this.c.load(info);
        else this.c = new CSession(info, (command, args) => this.app.ask(command, args), text => this.output(text));
    }

    // A line for the Debug Console.
    output(text) {
        this.messages.fire({ seq: 0, type: 'event', event: 'output', body: { category: 'console', output: `${text}\n` } });
    }

    received(message) {
        if (message.type === 'response') {
            const restart = this.restarts.get(message.request_seq);
            if (restart) {
                this.restarts.delete(message.request_seq);
                if (message.success) {
                    restart.sent();
                    this.setProgram(restart.info);
                }
            }
            if (this.c && message.command === 'initialize' && message.success)
                message = { ...message, body: { ...message.body, supportsSetExpression: true } };
            if (this.c && (restart || message.command === 'initialize') && message.success) this.output(this.c.info.title);
        } else if (this.c && message.event === 'stopped') {
            this.c.stopped(message.body || {}).then(tell => { if (tell) this.messages.fire(message); });
            return;
        }
        this.messages.fire(message);
    }

    answer(request, fields) {
        this.messages.fire({ seq: 0, type: 'response', request_seq: request.seq, command: request.command, ...fields });
    }

    async handleMessage(message) {
        if (message.type !== 'request') return this.app.send(message);
        if (message.command === 'restart') return this.restart(message);
        if (!this.c) return this.app.send(message);
        const args = { ...message.arguments };
        try {
            const body = await this.c.request(message.command, args);
            if (body) this.answer(message, { success: true, body });
            else this.app.send({ ...message, arguments: args });
        } catch (err) {
            this.answer(message, { success: false, message: err.message || String(err) });
        }
    }

    async restart(message) {
        try {
            const built = await this.rebuild((message.arguments || {}).arguments || {});
            this.restarts.set(message.seq, built);
            this.app.send({ ...message, arguments: { ...message.arguments, arguments: built.configuration } });
        } catch (err) {
            vscode.window.showErrorMessage(`Build: ${err.message || err}`);
            this.answer(message, { success: true });
        }
    }

    dispose() {
        this.app.dispose();
    }
}

// Connects to the app; rejects when no debug server listens on `port`.
function connect(port, rebuild, info) {
    return new Promise((resolve, reject) => {
        const socket = net.createConnection(port, HOST);
        socket.once('error', reject);
        socket.once('connect', () => {
            socket.removeListener('error', reject);
            resolve(new vscode.DebugAdapterInlineImplementation(new AppAdapter(socket, rebuild, info)));
        });
    });
}

module.exports = { connect };
