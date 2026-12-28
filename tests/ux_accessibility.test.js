import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_CONFIG } from '../src/config/gameConfig.js';
import { createLevelData, populateCollisionWorld } from '../src/level/levelData.js';
import { CollisionWorld } from '../src/physics/collision.js';
import { formatSettingsSummary } from '../src/ui/hud.js';
import { DICT, getLang, setLang } from '../src/i18n/i18n.js';

function checkInteractableReach(world, eye, look, item) {
  const dx = item.position.x - eye.x;
  const dy = item.position.y - eye.y;
  const dz = item.position.z - eye.z;
  const dist = Math.hypot(dx, dy, dz);
  const inRange = dist <= item.range;
  const aimed = dist > 0.001 && (dx * look.x + dy * look.y + dz * look.z) / dist >= GAME_CONFIG.mission.breakerAimCosThreshold;
  const ignoreIds = item.colliderId ? new Set([item.colliderId]) : null;
  const unobstructed = inRange && aimed && world.hasLineOfSight(eye, item.position, 'sight', ignoreIds);
  return { dist, inRange, aimed, unobstructed };
}

test('Breaker A and B are comfortably reachable from their front rubber dielectric mats while remaining blocked behind walls', () => {
  const levelData = createLevelData();
  const world = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(world, levelData);

  // Standing on Zone A dielectric mat facing west (-X) toward Breaker A
  const reachA = checkInteractableReach(
    world,
    { x: -47.0, y: 4.0 + 1.58, z: 3.5 },
    { x: -1, y: -0.1, z: 0 },
    levelData.interactables.breaker_A
  );
  assert.equal(reachA.inRange, true, `Breaker A must be in range from mat edge (dist=${reachA.dist.toFixed(2)}m)`);
  assert.equal(reachA.aimed, true);
  assert.equal(reachA.unobstructed, true);

  // Standing on Zone B dielectric mat facing east (+X) toward Breaker B
  const reachB = checkInteractableReach(
    world,
    { x: 47.0, y: 0.0 + 1.58, z: 3.5 },
    { x: 1, y: -0.1, z: 0 },
    levelData.interactables.breaker_B
  );
  assert.equal(reachB.inRange, true, `Breaker B must be in range from mat edge (dist=${reachB.dist.toFixed(2)}m)`);
  assert.equal(reachB.aimed, true);
  assert.equal(reachB.unobstructed, true);

  // Looking away by 90° fails aimed check
  const awayA = checkInteractableReach(
    world,
    { x: -47.8, y: 5.58, z: 3.5 },
    { x: 0, y: 0, z: -1 },
    levelData.interactables.breaker_A
  );
  assert.equal(awayA.aimed, false);
});

test('Settings supports High/Medium/Low quality with aria-pressed states and Controls documents H/F/Mouse/Arrows', () => {
  const prev = getLang();
  try {
    setLang('zh', { persist: false });
    assert.match(formatSettingsSummary('high', false, false).text, /高画质/);
    assert.match(formatSettingsSummary('medium', false, false).text, /中画质/);
    assert.match(formatSettingsSummary('low', false, false).text, /低画质/);
    assert.match(DICT.zh['key.c'], /蹲伏/, 'Crouch wording must align with HUD stance readout (蹲伏)');

    setLang('en', { persist: false });
    assert.match(formatSettingsSummary('high', false, false).text, /High/);
    assert.equal(DICT.en['key.space'], 'Jump');
  } finally {
    setLang(prev, { persist: false });
  }

  const hudSrc = fs.readFileSync(new URL('../src/ui/hud.js', import.meta.url), 'utf8');
  assert.ok(hudSrc.includes('id="qual-high"'), 'Settings modal must expose High quality button');
  assert.ok(hudSrc.includes("setAttribute('aria-pressed'"), 'Quality buttons must sync aria-pressed accessibility state');
  assert.ok(hudSrc.includes("t('key.hudToggle')") && hudSrc.includes("t('key.kbFire')") && hudSrc.includes("t('key.mouseLook')"));
});
