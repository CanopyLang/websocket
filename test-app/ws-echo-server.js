// Minimal WebSocket echo server using only Node.js built-ins.
// Implements just enough of RFC 6455 to support the Canopy test suite.

const http = require('http');
const crypto = require('crypto');

const PORT = 19876;

function acceptKey(key) {
    return crypto
        .createHash('sha1')
        .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
        .digest('base64');
}

function decodeFrame(buf) {
    if (buf.length < 2) return null;
    const opcode = buf[0] & 0x0f;
    const masked = (buf[1] & 0x80) !== 0;
    let payloadLen = buf[1] & 0x7f;
    let offset = 2;

    if (payloadLen === 126) {
        if (buf.length < 4) return null;
        payloadLen = buf.readUInt16BE(2);
        offset = 4;
    } else if (payloadLen === 127) {
        if (buf.length < 10) return null;
        payloadLen = Number(buf.readBigUInt64BE(2));
        offset = 10;
    }

    let mask = null;
    if (masked) {
        if (buf.length < offset + 4) return null;
        mask = buf.slice(offset, offset + 4);
        offset += 4;
    }

    if (buf.length < offset + payloadLen) return null;

    let payload = buf.slice(offset, offset + payloadLen);
    if (mask) {
        for (let i = 0; i < payload.length; i++) {
            payload[i] ^= mask[i % 4];
        }
    }

    return { opcode, payload, totalLen: offset + payloadLen };
}

function encodeFrame(opcode, payload) {
    const buf = Buffer.from(payload);
    let header;
    if (buf.length < 126) {
        header = Buffer.alloc(2);
        header[0] = 0x80 | opcode;
        header[1] = buf.length;
    } else if (buf.length < 65536) {
        header = Buffer.alloc(4);
        header[0] = 0x80 | opcode;
        header[1] = 126;
        header.writeUInt16BE(buf.length, 2);
    } else {
        header = Buffer.alloc(10);
        header[0] = 0x80 | opcode;
        header[1] = 127;
        header.writeBigUInt64BE(BigInt(buf.length), 2);
    }
    return Buffer.concat([header, buf]);
}

function sendClose(socket, code, reason) {
    const reasonBuf = Buffer.from(reason || '');
    const payload = Buffer.alloc(2 + reasonBuf.length);
    payload.writeUInt16BE(code, 0);
    reasonBuf.copy(payload, 2);
    try {
        socket.write(encodeFrame(8, payload));
    } catch (e) {}
}

const server = http.createServer((req, res) => {
    res.writeHead(200);
    res.end('WebSocket echo server');
});

server.on('upgrade', (req, socket, head) => {
    const key = req.headers['sec-websocket-key'];
    if (!key) {
        socket.destroy();
        return;
    }

    const protocol = req.headers['sec-websocket-protocol'] || '';
    const chosenProtocol = protocol.split(',').map(s => s.trim())[0] || '';

    let responseHeaders = [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        'Sec-WebSocket-Accept: ' + acceptKey(key),
    ];
    if (chosenProtocol) {
        responseHeaders.push('Sec-WebSocket-Protocol: ' + chosenProtocol);
    }

    socket.write(responseHeaders.join('\r\n') + '\r\n\r\n');

    let buf = Buffer.alloc(0);

    socket.on('data', (data) => {
        buf = Buffer.concat([buf, data]);

        while (true) {
            const frame = decodeFrame(buf);
            if (!frame) break;
            buf = buf.slice(frame.totalLen);

            if (frame.opcode === 1) {
                // Text frame - echo it back
                socket.write(encodeFrame(1, frame.payload));
            } else if (frame.opcode === 2) {
                // Binary frame - echo it back
                socket.write(encodeFrame(2, frame.payload));
            } else if (frame.opcode === 8) {
                // Close frame
                let code = 1000;
                let reason = '';
                if (frame.payload.length >= 2) {
                    code = frame.payload.readUInt16BE(0);
                    reason = frame.payload.slice(2).toString('utf8');
                }
                sendClose(socket, code, reason);
                socket.end();
            } else if (frame.opcode === 9) {
                // Ping - respond with pong
                socket.write(encodeFrame(10, frame.payload));
            }
        }
    });

    socket.on('error', () => {});
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`WS echo server on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => { server.close(); process.exit(0); });
process.on('SIGINT', () => { server.close(); process.exit(0); });
