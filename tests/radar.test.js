import test from 'node:test';
import assert from 'node:assert/strict';
import { TacticalRadarState, worldToRadarCanvas, RADAR_SECTORS } from '../src/ui/tacticalRadar.js';

test('worldToRadarCanvas maps facility north/south/west/east bounds monotonically inside padded canvas', () => {
  const north = worldToRadarCanvas(0, -50, 148, 148, 10);
  const south = worldToRadarCanvas(0, 50, 148, 148, 10);
  const west = worldToRadarCanvas(-55, 0, 148, 148, 10);
  const east = worldToRadarCanvas(55, 0, 148, 148, 10);

  assert.ok(north.y < south.y, 'North (-Z) must map above South (+Z)');
  assert.ok(west.x < east.x, 'West (-X) must map left of East (+X)');
  assert.ok(north.y >= 10 && south.y <= 138);
  assert.ok(west.x >= 10 && east.x <= 138);
  assert.ok(RADAR_SECTORS.length >= 10);
});

test('TacticalRadarState tracks acoustic-only gunfire pings with automatic decay and KeyM toggle', () => {
  const radar = new TacticalRadarState();
  assert.equal(radar.enabled, true);
  assert.equal(radar.acousticPings.length, 0, 'Must show zero unseen enemy blips initially (non-wallhack)');

  radar.addGunshotPing({ x: -5.5, z: -5.5 }, 2.2);
  assert.equal(radar.acousticPings.length, 1);

  radar.update(1.1);
  assert.equal(radar.acousticPings.length, 1);
  radar.update(1.2);
  assert.equal(radar.acousticPings.length, 0, 'Acoustic gunfire ping must expire cleanly after TTL');

  assert.equal(radar.toggle(), false);
  assert.equal(radar.toggle(), true);

  radar.addGunshotPing({ x: 10, z: -10 });
  radar.reset();
  assert.equal(radar.acousticPings.length, 0);
});
