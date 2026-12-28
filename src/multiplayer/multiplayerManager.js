// Red vs Blue Team PvP Multiplayer State & Synchronization Manager (Closes #2).
// Pure headless simulation (100% testable in Node over MemoryNetBus) + 20Hz live sync.

import { rayIntersectAABB } from '../physics/collision.js';
import { NetTransport } from './netTransport.js';

export const TEAM = {
  RED: 'red',
  BLUE: 'blue',
};

export const TEAM_SPAWNS = {
  red: [
    { position: { x: -4.0, y: 0.0, z: 42.5 }, yaw: 0 },
    { position: { x: 4.0, y: 0.0, z: 42.5 }, yaw: 0 },
    { position: { x: -44.0, y: 4.0, z: 12.0 }, yaw: 0 },
    { position: { x: -24.0, y: 4.0, z: 7.0 }, yaw: -0.4 },
  ],
  blue: [
    { position: { x: -12.0, y: 10.0, z: -45.5 }, yaw: Math.PI },
    { position: { x: 12.0, y: 10.0, z: -45.5 }, yaw: Math.PI },
    { position: { x: 44.0, y: 0.0, z: 8.5 }, yaw: Math.PI },
    { position: { x: 14.0, y: 4.0, z: -15.0 }, yaw: Math.PI },
  ],
};

export class MultiplayerManager {
  constructor({
    peerId,
    name = 'Operator',
    team = TEAM.RED,
    room = 'HELIOS-01',
    mode = 'local',
    wsUrl = '',
    memoryBus = null,
    scoreLimit = 15,
    respawnDelay = 3.5,
    onLocalDamaged,
    onRemoteShot,
    onKillFeed,
    onMatchEnd,
    onStatusChange,
  } = {}) {
    this.peerId = peerId || `op_${Math.random().toString(36).slice(2, 9)}`;
    this.name = String(name || 'Operator').slice(0, 18);
    this.team = team === TEAM.BLUE ? TEAM.BLUE : TEAM.RED;
    this.room = room;
    this.mode = mode;
    this.scoreLimit = scoreLimit;
    this.respawnDelay = respawnDelay;

    this.onLocalDamaged = onLocalDamaged || (() => {});
    this.onRemoteShot = onRemoteShot || (() => {});
    this.onKillFeed = onKillFeed || (() => {});
    this.onMatchEnd = onMatchEnd || (() => {});
    this.onStatusChange = onStatusChange || (() => {});

    this.active = false;
    this.status = 'disconnected';
    this.peers = new Map();
    this.scores = { red: 0, blue: 0 };
    this.localKills = 0;
    this.localDeaths = 0;
    this.respawnTimer = 0;
    this.winner = null;
    this.killFeed = [];
    this._spawnCursor = 0;
    this._syncAccum = 0;

    this.transport = new NetTransport({
      mode,
      room,
      peerId: this.peerId,
      wsUrl,
      memoryBus,
      onMessage: (msg) => this._handleMessage(msg),
      onStatus: (st) => {
        this.status = st;
        this.onStatusChange(st);
        if (st === 'connected') {
          this.sendHello();
        }
      },
    });
  }

  start() {
    this.active = true;
    this.winner = null;
    this.scores = { red: 0, blue: 0 };
    this.localKills = 0;
    this.localDeaths = 0;
    this.respawnTimer = 0;
    this.killFeed.length = 0;
    this.peers.clear();
    this.transport.connect();
  }

  stop() {
    if (this.active) {
      this.transport.send({ type: 'leave' });
    }
    this.active = false;
    this.transport.disconnect();
    this.peers.clear();
  }

  getNextSpawn(team = this.team) {
    const list = TEAM_SPAWNS[team === TEAM.BLUE ? TEAM.BLUE : TEAM.RED];
    const entry = list[this._spawnCursor % list.length];
    this._spawnCursor += 1;
    return {
      position: { ...entry.position },
      yaw: entry.yaw,
      pitch: 0,
    };
  }

  sendHello() {
    this.transport.send({
      type: 'hello',
      name: this.name,
      team: this.team,
      scores: { ...this.scores },
    });
  }

  broadcastLocalShot(origin, endPoint) {
    if (!this.active) return;
    this.transport.send({
      type: 'shot',
      origin,
      endPoint,
      team: this.team,
    });
  }

  // Checks segmented hitboxes of all alive opposing-faction remote players (strict friendly-fire protection!).
  raycastRemotePlayers(origin, dir, maxDist) {
    if (!this.active) return null;
    let best = null;
    for (const peer of this.peers.values()) {
      if (!peer.alive || peer.team === this.team) continue; // Friendly-fire blocked!
      const boxes = this._getPeerHitboxes(peer);
      for (let i = 0; i < boxes.length; i += 1) {
        const b = boxes[i];
        const hit = rayIntersectAABB(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, b, maxDist);
        if (!hit) continue;
        if (!best || hit.distance < best.distance - 0.02) {
          best = {
            peer,
            part: b.part,
            distance: hit.distance,
            point: {
              x: origin.x + dir.x * hit.distance,
              y: origin.y + dir.y * hit.distance,
              z: origin.z + dir.z * hit.distance,
            },
            normal: hit.normal,
          };
        }
      }
    }
    return best;
  }

  reportHitOnRemote(peerId, damage, part = 'torso', attackerPos = null) {
    const peer = this.peers.get(peerId);
    if (!peer || !peer.alive || peer.team === this.team || this.winner) {
      return { applied: false, killed: false };
    }
    // Optimistic local HP tracking + authoritative hit packet to target
    peer.hp = Math.max(0, peer.hp - damage);
    const killed = peer.hp <= 0;
    this.transport.send({
      type: 'hit',
      targetId: peerId,
      damage,
      part,
      attackerPos,
      attackerName: this.name,
      attackerTeam: this.team,
    });
    if (killed) {
      peer.alive = false;
      this.localKills += 1;
      this._awardTeamPoint(this.team, this.name, peer.name, part === 'head');
    }
    return { applied: true, killed };
  }

  _getPeerHitboxes(peer) {
    const { x, y, z } = peer.position;
    const hScale = peer.crouched ? 0.65 : 1.0;
    return [
      { part: 'head', minX: x - 0.20, maxX: x + 0.20, minY: y + 1.42 * hScale, maxY: y + 1.82 * hScale, minZ: z - 0.20, maxZ: z + 0.20 },
      { part: 'torso', minX: x - 0.28, maxX: x + 0.28, minY: y + 0.80 * hScale, maxY: y + 1.42 * hScale, minZ: z - 0.24, maxZ: z + 0.24 },
      { part: 'limb', minX: x - 0.34, maxX: x + 0.34, minY: y, maxY: y + 0.80 * hScale, minZ: z - 0.24, maxZ: z + 0.24 },
    ];
  }

  _awardTeamPoint(scoringTeam, killerName, victimName, isHeadshot = false) {
    if (this.winner) return;
    if (scoringTeam === TEAM.RED) this.scores.red += 1;
    else this.scores.blue += 1;

    const entry = {
      killer: killerName,
      victim: victimName,
      team: scoringTeam,
      headshot: Boolean(isHeadshot),
      age: 0,
    };
    this.killFeed.unshift(entry);
    if (this.killFeed.length > 5) this.killFeed.pop();
    this.onKillFeed(entry);

    if (this.scores.red >= this.scoreLimit) {
      this.winner = TEAM.RED;
      this.onMatchEnd(TEAM.RED, { ...this.scores });
    } else if (this.scores.blue >= this.scoreLimit) {
      this.winner = TEAM.BLUE;
      this.onMatchEnd(TEAM.BLUE, { ...this.scores });
    }
  }

  update(dt, localPlayer) {
    if (!this.active) return { respawned: false };

    // Age kill feed
    for (let i = this.killFeed.length - 1; i >= 0; i -= 1) {
      this.killFeed[i].age += dt;
      if (this.killFeed[i].age > 5.0) this.killFeed.splice(i, 1);
    }

    // Handle local respawn timer in PvP
    let respawned = false;
    if (this.respawnTimer > 0 && !this.winner) {
      this.respawnTimer = Math.max(0, this.respawnTimer - dt);
      if (this.respawnTimer <= 0 && localPlayer) {
        const sp = this.getNextSpawn(this.team);
        localPlayer.position = { ...sp.position };
        localPlayer.velocity = { x: 0, y: 0, z: 0 };
        localPlayer.yaw = sp.yaw;
        localPlayer.pitch = 0;
        localPlayer.hp = localPlayer.config.maxHp;
        this.transport.send({
          type: 'respawn',
          position: { ...localPlayer.position },
          yaw: localPlayer.yaw,
        });
        respawned = true;
      }
    }

    // Interpolate remote peer positions smoothly
    const lerp = Math.min(1, dt * 14);
    for (const peer of this.peers.values()) {
      peer.position.x += (peer.targetPos.x - peer.position.x) * lerp;
      peer.position.y += (peer.targetPos.y - peer.position.y) * lerp;
      peer.position.z += (peer.targetPos.z - peer.position.z) * lerp;
      let dYaw = peer.targetYaw - peer.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      peer.yaw += dYaw * lerp;
      if (peer.muzzleTimer > 0) peer.muzzleTimer = Math.max(0, peer.muzzleTimer - dt);
    }

    // Broadcast local state at 20 Hz
    this._syncAccum += dt;
    if (this._syncAccum >= 0.05 && localPlayer) {
      this._syncAccum = 0;
      this.transport.send({
        type: 'state',
        name: this.name,
        team: this.team,
        position: {
          x: Number(localPlayer.position.x.toFixed(3)),
          y: Number(localPlayer.position.y.toFixed(3)),
          z: Number(localPlayer.position.z.toFixed(3)),
        },
        yaw: Number(localPlayer.yaw.toFixed(4)),
        pitch: Number(localPlayer.pitch.toFixed(4)),
        crouched: Boolean(localPlayer.crouched),
        hp: Math.ceil(localPlayer.hp),
        alive: localPlayer.hp > 0 && this.respawnTimer <= 0,
      });
    }

    return { respawned };
  }

  _ensurePeer(id, meta = {}) {
    let peer = this.peers.get(id);
    if (!peer) {
      const p = meta.position || { x: 0, y: 4, z: 0 };
      peer = {
        id,
        name: meta.name || id.slice(0, 8),
        team: meta.team === TEAM.BLUE ? TEAM.BLUE : TEAM.RED,
        position: { ...p },
        targetPos: { ...p },
        yaw: meta.yaw || 0,
        targetYaw: meta.yaw || 0,
        pitch: meta.pitch || 0,
        crouched: Boolean(meta.crouched),
        hp: meta.hp ?? 100,
        alive: meta.alive !== false,
        muzzleTimer: 0,
      };
      this.peers.set(id, peer);
    }
    return peer;
  }

  _handleMessage(msg) {
    if (!this.active || !msg || !msg.from) return;

    if (msg.type === 'hello') {
      const existed = this.peers.has(msg.from);
      const peer = this._ensurePeer(msg.from, msg);
      peer.name = msg.name || peer.name;
      peer.team = msg.team === TEAM.BLUE ? TEAM.BLUE : TEAM.RED;
      if (!existed) {
        this.sendHello();
      }
    } else if (msg.type === 'state') {
      const peer = this._ensurePeer(msg.from, msg);
      peer.name = msg.name || peer.name;
      peer.team = msg.team === TEAM.BLUE ? TEAM.BLUE : TEAM.RED;
      if (msg.position) peer.targetPos = { ...msg.position };
      if (typeof msg.yaw === 'number') peer.targetYaw = msg.yaw;
      if (typeof msg.pitch === 'number') peer.pitch = msg.pitch;
      peer.crouched = Boolean(msg.crouched);
      if (typeof msg.hp === 'number') peer.hp = msg.hp;
      peer.alive = Boolean(msg.alive);
    } else if (msg.type === 'shot') {
      const peer = this.peers.get(msg.from);
      if (peer) peer.muzzleTimer = 0.08;
      this.onRemoteShot(msg);
    } else if (msg.type === 'hit' && msg.targetId === this.peerId) {
      if (msg.attackerTeam === this.team || this.respawnTimer > 0 || this.winner) return;
      const res = this.onLocalDamaged(msg.damage, msg.attackerPos, msg);
      if (res && res.killed) {
        this.localDeaths += 1;
        this.respawnTimer = this.respawnDelay;
        this.transport.send({
          type: 'kill',
          killerId: msg.from,
          killerName: msg.attackerName || 'Enemy',
          killerTeam: msg.attackerTeam,
          victimName: this.name,
          headshot: msg.part === 'head',
        });
        this._awardTeamPoint(msg.attackerTeam, msg.attackerName || 'Enemy', this.name, msg.part === 'head');
      }
    } else if (msg.type === 'kill') {
      // Non-victim/non-killer spectators stay in sync
      if (msg.killerId !== this.peerId && msg.from !== this.peerId) {
        this._awardTeamPoint(msg.killerTeam, msg.killerName, msg.victimName, msg.headshot);
      }
    } else if (msg.type === 'respawn') {
      const peer = this.peers.get(msg.from);
      if (peer) {
        peer.alive = true;
        peer.hp = 100;
        if (msg.position) {
          peer.position = { ...msg.position };
          peer.targetPos = { ...msg.position };
        }
        if (typeof msg.yaw === 'number') {
          peer.yaw = msg.yaw;
          peer.targetYaw = msg.yaw;
        }
      }
    } else if (msg.type === 'leave') {
      this.peers.delete(msg.from);
    }
  }
}
