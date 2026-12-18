// A connection to the app's debug server: the DAP's framing, and requests of
// our own with their answers. Plain Node, no vscode.
'use strict';

// Requests of our own are numbered from here, above VS Code's.
const OWN_SEQ = 0x40000000;

class DapConnection {
    // `received(message)`: called for every message but the answers to `ask`.
    // `closed()`: called when the app closed the connection.
    constructor(socket, received, closed = () => {}) {
        this.socket = socket;
        this.received = received;
        this.asked = new Map(); // the seq of a request of our own → its {resolve, reject}
        this.nextSeq = OWN_SEQ;
        this.buffer = Buffer.alloc(0);
        socket.on('data', data => this.receive(data));
        socket.on('error', () => {}); // `close` follows
        socket.on('close', () => {
            for (const { reject } of this.asked.values()) reject(new Error('The app closed the connection'));
            this.asked.clear();
            closed();
        });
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
            const own = message.type === 'response' && this.asked.get(message.request_seq);
            if (!own) { this.received(message); continue; }
            this.asked.delete(message.request_seq);
            if (message.success) own.resolve(message.body || {});
            else own.reject(new Error(message.message));
        }
    }

    send(message) {
        const body = Buffer.from(JSON.stringify(message), 'utf8');
        this.socket.write(Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, 'ascii'), body]));
    }

    // Resolves to the body of the app's answer; rejects when it refuses.
    ask(command, args) {
        const seq = this.nextSeq++;
        return new Promise((resolve, reject) => {
            this.asked.set(seq, { resolve, reject });
            this.send({ seq, type: 'request', command, arguments: args });
        });
    }

    dispose() {
        this.socket.removeAllListeners('close');
        this.socket.end();
    }
}

module.exports = { DapConnection };
