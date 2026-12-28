import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryNetBus } from '../src/multiplayer/netTransport.js';
import { MultiplayerManager, TEAM, TEAM_SPAWNS } from '../src/multiplayer/multiplayerManager.js';
import { RemotePlayerView } from '../src/multiplayer/remotePlayerView.js';

test('Red vs Blue faction players sync positions over shared bus, block friendly fire, score kills & respawn cleanly', () => {
  const bus = new MemoryNetBus();
  let blueHp = 100;
  let matchWinner = null;

  const red = new MultiplayerManager({
    peerId: 'p_red',
    name: 'Alpha-1',
    team: TEAM.RED,
    room: 'HELIOS-TEST',
    mode: 'memory',
    memoryBus: bus,
    scoreLimit: 2,
    respawnDelay: 1.0,
    onMatchEnd: (w) => { matchWinner = w; },
  });

  const redMate = new MultiplayerManager({
    peerId: 'p_red_2',
    name: 'Alpha-2',
    team: TEAM.RED,
    room: 'HELIOS-TEST',
    mode: 'memory',
    memoryBus: bus,
    scoreLimit: 2,
  });

  const blue = new MultiplayerManager({
    peerId: 'p_blue',
    name: 'Bravo-1',
    team: TEAM.BLUE,
    room: 'HELIOS-TEST',
    mode: 'memory',
    memoryBus: bus,
    scoreLimit: 2,
    respawnDelay: 1.0,
    onLocalDamaged: (dmg) => {
      blueHp = Math.max(0, blueHp - dmg);
      return { killed: blueHp <= 0 };
    },
  });

  red.start();
  redMate.start();
  blue.start();

  const redPlayer = { position: { x: 0, y: 4, z: 0 }, yaw: 0, pitch: 0, crouched: false, hp: 100, config: { maxHp: 100 }, velocity: { x: 0, y: 0, z: 0 } };
  const redMatePlayer = { position: { x: 0, y: 4, z: -4 }, yaw: 0, pitch: 0, crouched: false, hp: 100, config: { maxHp: 100 }, velocity: { x: 0, y: 0, z: 0 } };
  const bluePlayer = { position: { x: 0, y: 4, z: -8 }, yaw: Math.PI, pitch: 0, crouched: false, hp: 100, config: { maxHp: 100 }, velocity: { x: 0, y: 0, z: 0 } };

  // Exchange 20Hz state sync ticks
  for (let i = 0; i < 6; i += 1) {
    red.update(0.06, redPlayer);
    redMate.update(0.06, redMatePlayer);
    blue.update(0.06, bluePlayer);
  }

  assert.equal(red.peers.size, 2);
  assert.equal(blue.peers.size, 2);

  // Raycast straight North (-Z) from Red: MUST ignore friendly Alpha-2 at z=-4 and hit enemy Bravo-1 at z=-8!
  const hit = red.raycastRemotePlayers({ x: 0, y: 5.55, z: 0 }, { x: 0, y: 0, z: -1 }, 30);
  assert.ok(hit, 'Must hit opposing Blue faction player');
  assert.equal(hit.peer.id, 'p_blue', 'Friendly-fire raycast must skip same-team Red teammate');
  assert.equal(hit.part, 'head');

  // Report lethal headshot -> Blue dies, Red scores 1, Blue starts respawn countdown
  const res1 = red.reportHitOnRemote('p_blue', 100, 'head', redPlayer.position);
  assert.equal(res1.killed, true);
  assert.equal(blueHp, 0);
  assert.equal(red.scores.red, 1);
  assert.equal(blue.scores.red, 1);
  assert.ok(blue.respawnTimer > 0.5);

  // Advance respawn delay -> Blue respawns at full HP on Blue faction spawn
  bluePlayer.hp = 0;
  let respawned = false;
  for (let i = 0; i < 25; i += 1) {
    const u = blue.update(0.06, bluePlayer);
    if (u.respawned) respawned = true;
    red.update(0.06, redPlayer);
  }
  assert.equal(respawned, true);
  assert.equal(bluePlayer.hp, 100);
  assert.equal(red.peers.get('p_blue').alive, true);

  // Second elimination hits scoreLimit=2 -> Alpha Red wins match!
  blueHp = 100;
  red.reportHitOnRemote('p_blue', 100, 'head', redPlayer.position);
  assert.equal(matchWinner, TEAM.RED);
  assert.equal(red.winner, TEAM.RED);

  // Clean disconnect removes peer cleanly
  blue.stop();
  assert.equal(red.peers.has('p_blue'), false);
  red.stop();
  redMate.stop();
});

test('TEAM_SPAWNS separates Red & Blue bases and RemotePlayerView renders both factions cleanly', () => {
  assert.ok(TEAM_SPAWNS.red.length >= 4 && TEAM_SPAWNS.blue.length >= 4);
  const redView = new RemotePlayerView({ id: 'r1', name: 'RedOp', team: TEAM.RED, position: { x: 0, y: 0, z: 40 }, yaw: 0, alive: true, crouched: false });
  const blueView = new RemotePlayerView({ id: 'b1', name: 'BlueOp', team: TEAM.BLUE, position: { x: 0, y: 10, z: -45 }, yaw: Math.PI, alive: true, crouched: false });
  redView.sync(0.016);
  blueView.sync(0.016);
  assert.equal(redView.root.position.z, 40);
  assert.equal(blueView.root.position.z, -45);
  redView.dispose();
  blueView.dispose();
});
