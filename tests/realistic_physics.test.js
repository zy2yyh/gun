import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_CONFIG } from '../src/config/gameConfig.js';
import { createLevelData, populateCollisionWorld, isPointInBox } from '../src/level/levelData.js';
import { CollisionWorld } from '../src/physics/collision.js';
import { INITIAL_RIGID_PROPS, RigidBodyWorld } from '../src/physics/rigidBodyPhysics.js';
import {
  computeBallisticTrajectoryOffset,
  resolveWallPenetration,
  computeRealisticRicochet,
  getSurfacePhysics,
  computeRealisticFallImpact,
} from '../src/physics/ballisticPhysics.js';

test('RigidBodyWorld simulates off-center bullet torque, ground bounce, player push, body collisions & sleeping', () => {
  const level = createLevelData();
  const world = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(world, level);
  const rb = new RigidBodyWorld();

  assert.equal(rb.bodies.length, INITIAL_RIGID_PROPS.length);
  for (const b of rb.bodies) {
    assert.ok(isPointInBox(b.position, GAME_CONFIG.world.bounds), `Rigid body ${b.id} out of bounds`);
  }

  // Raycast directly against South Plaza steel drum & verify hit point/normal
  const drum = rb.bodies.find((b) => b.id === 'rb_drum_1');
  const rayHit = rb.raycastBodies(
    { x: drum.position.x, y: drum.position.y, z: drum.position.z + 4.0 },
    { x: 0, y: 0, z: -1 },
    20
  );
  assert.ok(rayHit && rayHit.body.id === 'rb_drum_1', 'raycastBodies must hit target rigid-body drum');
  assert.ok(Number.isFinite(rayHit.point.x) && Number.isFinite(rayHit.point.z), 'rayHit must compute finite 3D hit point');

  // Shoot the top-left edge of a South Plaza steel drum -> imparts both linear push AND angular tumble torque!
  const startZ = drum.position.z;
  rb.applyImpulseAtPoint(
    drum,
    { x: 0, y: 12, z: -48 },
    { x: drum.position.x - 0.2, y: drum.position.y + 0.35, z: drum.position.z + 0.25 }
  );
  assert.equal(drum.sleeping, false);
  assert.ok(Math.abs(drum.angularVelocity.x) > 0.1 || Math.abs(drum.angularVelocity.y) > 0.1, 'Off-center impact must produce torque spin');

  let bounced = false;
  for (let i = 0; i < 240; i += 1) {
    const events = rb.step(1 / 60, world);
    if (events.length > 0) bounced = true;
  }
  assert.ok(drum.position.z < startZ - 0.1, 'Drum should slide/tumble away from bullet impact');
  assert.equal(bounced, true, 'Airborne drum should emit realistic bounce impact event on landing');
  assert.equal(drum.sleeping, true, 'Settled rigid body should eventually enter low-CPU sleep state');

  // Player walking into traffic cone transfers momentum cleanly
  const cone = rb.bodies.find((b) => b.id === 'rb_cone_1');
  const coneX0 = cone.position.x;
  const bumps = rb.pushFromPlayer(
    { x: cone.position.x - 0.45, y: 0, z: cone.position.z },
    { x: 5.5, y: 0, z: 0 }
  );
  assert.equal(bumps.length, 1);
  for (let i = 0; i < 30; i += 1) rb.step(1 / 60, world);
  assert.ok(cone.position.x > coneX0 + 0.3, 'Walking into traffic cone must kick it forward');
});

test('External & terminal ballistics compute realistic drag/drop/wind drift, thin penetration, & grazing ricochet', () => {
  const close = computeBallisticTrajectoryOffset(20, { x: 4, z: 0 });
  const far = computeBallisticTrajectoryOffset(100, { x: 4, z: 0 });
  assert.ok(far.dropY > close.dropY * 10, 'Gravity drop scales quadratically with time of flight');
  assert.ok(far.remainingVelocity < close.remainingVelocity, 'Aerodynamic drag decelerates projectile over distance');
  assert.ok(far.driftX > close.driftX, 'Crosswind drifts bullet laterally over distance');

  // Thin metal barrier (0.20m thick) is penetrable; thick concrete bunker (2.0m thick) stops round!
  const mockWorld = new CollisionWorld(GAME_CONFIG.world.bounds);
  const thinWall = { id: 'thin_plate', minX: -2, maxX: 2, minY: 0, maxY: 3, minZ: -0.1, maxZ: 0.1, tag: 'metal', blocksBullets: true };
  const thickWall = { id: 'bunker', minX: -2, maxX: 2, minY: 0, maxY: 3, minZ: -6, maxZ: -4, tag: 'concrete', blocksBullets: true };
  mockWorld.addAABB(thinWall);
  mockWorld.addAABB(thickWall);

  const penThin = resolveWallPenetration(mockWorld, { point: { x: 0, y: 1.5, z: 0.1 }, collider: thinWall, surface: 'metal' }, { x: 0, y: 0, z: -1 }, 1.0);
  assert.equal(penThin.penetrated, true);
  assert.ok(penThin.damageScale > 0.25 && penThin.damageScale < 0.9, 'Penetrated shot retains attenuated energy');

  const penThick = resolveWallPenetration(mockWorld, { point: { x: 0, y: 1.5, z: -4.0 }, collider: thickWall, surface: 'concrete' }, { x: 0, y: 0, z: -1 }, 1.0);
  assert.equal(penThick.penetrated, false);

  // Grazing shot on steel ricochets; perpendicular shot does not
  const grazing = computeRealisticRicochet({ x: 0.94, y: 0, z: -0.34 }, { x: 0, y: 0, z: 1 }, 'metal');
  assert.equal(grazing.ricocheted, true);
  assert.ok(grazing.direction.z > 0.2, 'Ricochet reflects outward off surface normal');

  const direct = computeRealisticRicochet({ x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 1 }, 'metal');
  assert.equal(direct.ricocheted, false);
});

test('Surface traction & kinetic fall-impact preserve normal jumps while penalizing high drops & water wading', () => {
  const dry = getSurfacePhysics('concrete');
  const wet = getSurfacePhysics('wet');
  const water = getSurfacePhysics('water');
  assert.ok(wet.friction < dry.friction, 'Wet concrete should have lower braking friction than dry concrete');
  assert.ok(water.speedScale < 0.85, 'Standing water should apply realistic wading drag');

  const normalJump = computeRealisticFallImpact(7.2);
  assert.equal(normalJump.damage, 0);

  const highDrop = computeRealisticFallImpact(14.5);
  assert.ok(highDrop.damage >= 20 && highDrop.heavy, `Expected high drop fall damage >= 20, got ${highDrop.damage}`);
});
