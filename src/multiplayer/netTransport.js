// Unified Zero-Dependency Real-Time Transport for Multiplayer Red vs Blue PvP:
// 1. 'local'     -> BroadcastChannel (instant same-browser multi-tab PvP on GitHub Pages / localhost, zero server)
// 2. 'webrtc'    -> Native RTCPeerConnection DataChannel with copy-paste Base64 Offer/Answer room codes (serverless P2P)
// 3. 'websocket' -> Standard WebSocket relay (pairs with scripts/mp-relay-server.mjs)
// 4. 'memory'    -> Deterministic in-memory bus for automated headless Node tests

export class MemoryNetBus {
  constructor() {
    this.rooms = new Map();
  }

  subscribe(room, peerId, handler) {
    if (!this.rooms.has(room)) this.rooms.set(room, new Map());
    this.rooms.get(room).set(peerId, handler);
  }

  unsubscribe(room, peerId) {
    this.rooms.get(room)?.delete(peerId);
  }

  broadcast(room, senderId, message) {
    const members = this.rooms.get(room);
    if (!members) return;
    const cloned = JSON.parse(JSON.stringify(message));
    for (const [id, fn] of members.entries()) {
      if (id !== senderId) fn(cloned);
    }
  }
}

function encodeSignal(obj) {
  const json = JSON.stringify(obj);
  if (typeof btoa === 'function') {
    return btoa(unescape(encodeURIComponent(json)));
  }
  return Buffer.from(json, 'utf8').toString('base64');
}

function decodeSignal(code) {
  const clean = String(code || '').trim();
  const json =
    typeof atob === 'function'
      ? decodeURIComponent(escape(atob(clean)))
      : Buffer.from(clean, 'base64').toString('utf8');
  return JSON.parse(json);
}

export class NetTransport {
  constructor({ mode = 'local', room = 'HELIOS-01', peerId, wsUrl = '', memoryBus = null, onMessage, onStatus } = {}) {
    this.mode = mode;
    this.room = String(room || 'HELIOS-01').trim() || 'HELIOS-01';
    this.peerId = peerId || `op_${Math.random().toString(36).slice(2, 9)}`;
    this.wsUrl = wsUrl;
    this.memoryBus = memoryBus;
    this.onMessage = onMessage || (() => {});
    this.onStatus = onStatus || (() => {});

    this.connected = false;
    this._bc = null;
    this._ws = null;
    this._pc = null;
    this._dc = null;
  }

  connect() {
    if (this.mode === 'memory' && this.memoryBus) {
      this.memoryBus.subscribe(this.room, this.peerId, (msg) => this.onMessage(msg));
      this.connected = true;
      this.onStatus('connected');
      return;
    }

    if (this.mode === 'local') {
      if (typeof BroadcastChannel === 'undefined') {
        this.onStatus('error');
        return;
      }
      this._bc = new BroadcastChannel(`gun_mp_room_${this.room}`);
      this._bc.onmessage = (ev) => {
        const msg = ev.data;
        if (msg && msg.from !== this.peerId) {
          this.onMessage(msg);
        }
      };
      this.connected = true;
      this.onStatus('connected');
      return;
    }

    if (this.mode === 'websocket') {
      if (typeof WebSocket === 'undefined' || !this.wsUrl) {
        this.onStatus('error');
        return;
      }
      try {
        const sep = this.wsUrl.includes('?') ? '&' : '?';
        this._ws = new WebSocket(`${this.wsUrl}${sep}room=${encodeURIComponent(this.room)}&peer=${encodeURIComponent(this.peerId)}`);
        this._ws.onopen = () => {
          this.connected = true;
          this.onStatus('connected');
        };
        this._ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            if (msg && msg.from !== this.peerId) this.onMessage(msg);
          } catch {
            // Ignore malformed packets
          }
        };
        this._ws.onerror = () => this.onStatus('error');
        this._ws.onclose = () => {
          this.connected = false;
          this.onStatus('disconnected');
        };
      } catch {
        this.onStatus('error');
      }
      return;
    }

    if (this.mode === 'webrtc') {
      this.onStatus('waiting_signal');
    }
  }

  // Serverless WebRTC P2P Host Step 1: create copy-pasteable Base64 Offer code
  async createWebRTCOfferCode() {
    if (typeof RTCPeerConnection === 'undefined') {
      throw new Error('WebRTC unsupported in this browser');
    }
    this._pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    this._dc = this._pc.createDataChannel('gun_pvp', { ordered: false, maxRetransmits: 0 });
    this._wireDataChannel(this._dc);
    const offer = await this._pc.createOffer();
    await this._pc.setLocalDescription(offer);
    await this._waitIceComplete(this._pc, 2200);
    return encodeSignal({ sdp: this._pc.localDescription });
  }

  // Serverless WebRTC P2P Guest Step 2: paste Host's Offer code -> returns Answer code
  async acceptWebRTCOfferAndCreateAnswer(offerCode) {
    if (typeof RTCPeerConnection === 'undefined') {
      throw new Error('WebRTC unsupported in this browser');
    }
    const { sdp } = decodeSignal(offerCode);
    this._pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    this._pc.ondatachannel = (ev) => {
      this._dc = ev.channel;
      this._wireDataChannel(this._dc);
    };
    await this._pc.setRemoteDescription(new RTCSessionDescription(sdp));
    const answer = await this._pc.createAnswer();
    await this._pc.setLocalDescription(answer);
    await this._waitIceComplete(this._pc, 2200);
    return encodeSignal({ sdp: this._pc.localDescription });
  }

  // Serverless WebRTC P2P Host Step 3: paste Guest's Answer code -> channel opens!
  async acceptWebRTCAnswerCode(answerCode) {
    if (!this._pc) throw new Error('Create WebRTC Offer first');
    const { sdp } = decodeSignal(answerCode);
    await this._pc.setRemoteDescription(new RTCSessionDescription(sdp));
  }

  _waitIceComplete(pc, timeoutMs = 2000) {
    return new Promise((resolve) => {
      if (pc.iceGatheringState === 'complete') {
        resolve();
        return;
      }
      const timer = setTimeout(resolve, timeoutMs);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === 'complete') {
          clearTimeout(timer);
          resolve();
        }
      };
    });
  }

  _wireDataChannel(dc) {
    dc.onopen = () => {
      this.connected = true;
      this.onStatus('connected');
    };
    dc.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg && msg.from !== this.peerId) this.onMessage(msg);
      } catch {
        // Ignore malformed packets
      }
    };
    dc.onclose = () => {
      this.connected = false;
      this.onStatus('disconnected');
    };
  }

  send(payload) {
    if (!this.connected) return false;
    const packet = { ...payload, from: this.peerId, room: this.room };
    if (this.mode === 'memory' && this.memoryBus) {
      this.memoryBus.broadcast(this.room, this.peerId, packet);
      return true;
    }
    if (this.mode === 'local' && this._bc) {
      this._bc.postMessage(packet);
      return true;
    }
    if (this.mode === 'websocket' && this._ws && this._ws.readyState === 1) {
      this._ws.send(JSON.stringify(packet));
      return true;
    }
    if (this.mode === 'webrtc' && this._dc && this._dc.readyState === 'open') {
      this._dc.send(JSON.stringify(packet));
      return true;
    }
    return false;
  }

  disconnect() {
    this.connected = false;
    if (this.mode === 'memory' && this.memoryBus) {
      this.memoryBus.unsubscribe(this.room, this.peerId);
    }
    try { this._bc?.close(); } catch {}
    try { this._ws?.close(); } catch {}
    try { this._dc?.close(); } catch {}
    try { this._pc?.close(); } catch {}
    this._bc = null;
    this._ws = null;
    this._dc = null;
    this._pc = null;
    this.onStatus('disconnected');
  }
}
