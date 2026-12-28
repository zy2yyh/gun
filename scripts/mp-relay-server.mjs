#!/usr/bin/env node
// Zero-dependency Node.js RFC 6455 WebSocket Room Relay Server for "gun" Red vs Blue Multiplayer.
// Usage: node scripts/mp-relay-server.mjs [port]   (default port: 8787)

import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.argv[2] || process.env.PORT || 8787);
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

const rooms = new Map(); // room -> Set<client>

function encodeFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function decodeFrames(buf) {
  const messages = [];
  let offset = 0;
  while (offset + 2 <= buf.length) {
    const b0 = buf[offset];
    const b1 = buf[offset + 1];
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let len = b1 & 0x7f;
    let pos = offset + 2;
    if (len === 126) {
      if (pos + 2 > buf.length) break;
      len = buf.readUInt16BE(pos);
      pos += 2;
    } else if (len === 127) {
      if (pos + 8 > buf.length) break;
      len = Number(buf.readBigUInt64BE(pos));
      pos += 8;
    }
    const maskBytes = masked ? 4 : 0;
    if (pos + maskBytes + len > buf.length) break;

    let payload = buf.subarray(pos + maskBytes, pos + maskBytes + len);
    if (masked) {
      const mask = buf.subarray(pos, pos + 4);
      const out = Buffer.alloc(len);
      for (let i = 0; i < len; i += 1) out[i] = payload[i] ^ mask[i & 3];
      payload = out;
    }
    offset = pos + maskBytes + len;
    if (opcode === 0x8) return { messages, rest: Buffer.alloc(0), closed: true };
    if (opcode === 0x1) messages.push(payload.toString('utf8'));
  }
  return { messages, rest: buf.subarray(offset), closed: false };
}

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('gun Red-vs-Blue WebSocket Relay Server running.\n');
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const room = (url.searchParams.get('room') || 'HELIOS-01').slice(0, 32);
  const peer = (url.searchParams.get('peer') || `p_${Math.random().toString(36).slice(2, 7)}`).slice(0, 32);
  const client = { socket, room, peer, buf: Buffer.alloc(0) };

  if (!rooms.has(room)) rooms.set(room, new Set());
  rooms.get(room).add(client);

  const broadcast = (rawText) => {
    const frame = encodeFrame(rawText);
    const set = rooms.get(room);
    if (!set) return;
    for (const other of set) {
      if (other !== client && !other.socket.destroyed) {
        other.socket.write(frame);
      }
    }
  };

  socket.on('data', (chunk) => {
    client.buf = Buffer.concat([client.buf, chunk]);
    const { messages, rest, closed } = decodeFrames(client.buf);
    client.buf = rest;
    for (const m of messages) broadcast(m);
    if (closed) socket.end();
  });

  const cleanup = () => {
    const set = rooms.get(room);
    if (set) {
      set.delete(client);
      if (set.size === 0) rooms.delete(room);
      else broadcast(JSON.stringify({ type: 'leave', from: peer, room }));
    }
  };
  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

server.listen(PORT, () => {
  console.log(`[gun-mp-relay] WebSocket PvP relay listening on ws://localhost:${PORT}`);
});
