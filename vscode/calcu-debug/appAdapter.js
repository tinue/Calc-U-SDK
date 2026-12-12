// The debug adapter VS Code talks to: every message goes to the app's debug
// server (127.0.0.1) and back as it is, but `restart`. VS Code restarts a
// session with the configuration it started with, so with the program of
// then; here the program is built again first, and the request carries the
// new one. When the build fails, the app never sees the request: the error is
// shown, the machine stays as it is and the session goes on. The request is
// answered as done then, since VS Code drops a session whose restart fails.
'use strict';
const net = require('net');
const vscode = require('vscode');

const HOST = '127.0.0.1';

// `rebuild(configuration)`: builds, and resolves to {configuration, sent},
// `sent` called when the app has restarted with it; throws when it fails.
class AppAdapter {
    constructor(socket, rebuild) {
        this.socket = socket;
        this.rebuild = rebuild;
        this.messages = new vscode.EventEmitter();
        this.onDidSendMessage = this.messages.event;
        this.restarts = new Map(); // the seq of a restart under way → its `sent`
        this.buffer = Buffer.alloc(0);
        socket.on('data', data => this.receive(data));
        socket.on('error', () => {}); // `close` follows
        socket.on('close', () => this.messages.fire({ seq: 0, type: 'event', event: 'terminated' }));
    }

    receive(data) {
        this.buffer = Buffer.concat([this.buffer, data]);
        for (;;) {
            const end = this.buffer.indexOf('\r\n\r\n');
            if (end < 0) return;
            const length = Number(/Content-Length: *(\d+)/i.exec(this.buffer.toString('ascii', 0, end))[1]);
            const start = end + 4;
            if (this.buffer.length < start + length) return;
            const message = JSON.parse(this.buffer.toString('utf8', start, start + length));
            this.buffer = this.buffer.subarray(start + length);
            if (message.type === 'response' && this.restarts.has(message.request_seq)) {
                if (message.success) this.restarts.get(message.request_seq)();
                this.restarts.delete(message.request_seq);
            }
            this.messages.fire(message);
        }
    }

    send(message) {
        const body = Buffer.from(JSON.stringify(message), 'utf8');
        this.socket.write(Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, 'ascii'), body]));
    }

    async handleMessage(message) {
        if (message.type !== 'request' || message.command !== 'restart') return this.send(message);
        try {
            const { configuration, sent } = await this.rebuild((message.arguments || {}).arguments || {});
            this.restarts.set(message.seq, sent);
            this.send({ ...message, arguments: { ...message.arguments, arguments: configuration } });
        } catch (err) {
            vscode.window.showErrorMessage(`Build: ${err.message || err}`);
            this.messages.fire({ seq: 0, type: 'response', request_seq: message.seq, command: message.command, success: true });
        }
    }

    dispose() {
        this.socket.removeAllListeners('close');
        this.socket.end();
    }
}

// Connects to the app; rejects when no debug server listens on `port`.
function connect(port, rebuild) {
    return new Promise((resolve, reject) => {
        const socket = net.createConnection(port, HOST);
        socket.once('error', reject);
        socket.once('connect', () => {
            socket.removeListener('error', reject);
            resolve(new vscode.DebugAdapterInlineImplementation(new AppAdapter(socket, rebuild)));
        });
    });
}

module.exports = { connect };
