# gun

**English | [简体中文](./README.zh-CN.md)**

**HELIOS HYDROELECTRIC FACILITY · SECTOR 07 · EST. 1986**

An original rainy-night alpine hydroelectric infiltration & extraction first-person shooter built from scratch with **Three.js + WebGL 2 + native ES Modules**. **100% of the 3D facility, PBR weathered textures, first-person M-01A rifle & tactical arms, humanoid guards, and spatial soundscape are procedurally generated in code** — zero external models, textures, fonts, or audio assets — bundled into a **single ~1.5 MB offline HTML file (`dist/gun.html`)** with built-in **English / Chinese auto-detection and live switching**.

[![Build & Deploy Pages](https://github.com/zy2yyh/gun/actions/workflows/deploy.yml/badge.svg)](https://github.com/zy2yyh/gun/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-EAB547.svg)](./LICENSE)
![Zero External Assets](https://img.shields.io/badge/Assets-100%25%20Procedural-69B695.svg)
![Single File](https://img.shields.io/badge/Standalone-1.52%20MB%20HTML-3B82F6.svg)

**[Play Online Now (GitHub Pages)](https://zy2yyh.github.io/gun/)** · **[中文入口](https://zy2yyh.github.io/gun/?lang=zh)** · **[Download Offline Single-File `gun.html` (Releases)](https://github.com/zy2yyh/gun/releases/latest)**

---

![gun Title Screen — Rainy-Night Helios Hydroelectric Facility](docs/screenshots/hero_title_en.webp)

## In-Engine Screenshots (100% Procedural · WebGL 2)

| South Entry Plaza (Wet Planar Reflections & Alpine Peaks) | Central Control Room (SCADA Console, 1986 Blueprint & Sprinkler Riser) |
| :---: | :---: |
| ![South Entry Plaza](docs/screenshots/plaza_clean.webp) | ![Central Control Room](docs/screenshots/control_room.webp) |

| Dam Crest 40T Gantry Crane & 1986 Cast-Bronze Dedication Plaque | First-Person M-01A Carbine & Weapon Inspection Close-Up |
| :---: | :---: |
| ![Dam Crest](docs/screenshots/dam_crest.webp) | ![M-01A Rifle Inspection](docs/screenshots/rifle_inspect.webp) |

| Courtyard Real-Time Wet Reflections & Tactical Guard | Highlights |
| :---: | --- |
| ![Courtyard Tactical Guard](docs/screenshots/courtyard_enemy.webp) | **Zero External Assets**:<br>- Every PBR texture (weathered concrete, rusted steel, grating, oil slicks, analog gauges, architectural blueprints & industrial signage) is procedurally synthesized via Canvas.<br>- Chamfered hard-surface geometry + local planar puddle reflections + ACES Filmic tone mapping + controlled bloom & layered alpine fog.<br>- Locked **`60 FPS`** at desktop `1920×1080` Medium (`345` Draw Calls, `265k` TRIS) with **178 automated tests passing**. |

---

## Key Features

- **100% Procedural & Standalone Single-File Delivery**: Zero external `.glb`, `.png`, `.hdr`, font, or audio files. Vite builds an IIFE bundle inlined into a single `dist/gun.html` (`~1.52 MB`) that runs completely offline by double-clicking in any modern desktop browser.
- **Built-In Internationalization (EN / 中文)**: Automatically matches English or Simplified Chinese from browser locale, with zero-reload live switching in the Title top bar and Settings menu (or via `?lang=en` / `?lang=zh`) covering both **all 2D UI/HUD/missions** and **all 20 3D facility lightboxes, dynamic status signs, Mimic Bus header, shift patrol log, switchgear notes & wall stencils**.
- **Real-Time Rainy-Night Rendering & Living World**:
  - Local planar puddle reflections, ACES Filmic tone mapping, restrained bloom, layered alpine atmospheric fog, rain streaks sliding down glass, distant lightning illuminating mountain ridges, eaves drips, steam vents, rotating fans, wind-swaying cables, and puddle ripples.
  - Cohesive industrial world-building (**HELIOS HYDROELECTRIC FACILITY · SECTOR 07 · EL. 1,472M**) with environmental storytelling props and interactive/destructible elements (shattering windows & ceramic mug, breakable bulbs/monitors, surface-specific sparks/dust/splashes).
- **First-Person M-01A Carbine & Tactical Arms**:
  - Full first-person gloved hands & arms, sprint lowering, wall-avoidance tuck, inertia/breathing sway, smooth holographic ADS, distinct partial tactical vs. empty bolt-rack reloads, brass shell ejection, instantaneous muzzle-flash world lighting, weapon flashlight (`T`), and dual-side weapon inspection (`V`).
- **Modular Enemy AI & Physics**:
  - Fixed 60 Hz simulation step, capsule/AABB collision, smooth hidden stair ramps, low-ceiling stand-up prevention, segmented hitboxes (head / torso / limbs), wound/impact decals, and patrol / alert / search / combat FSM.
- **Procedural Spatial Web Audio**:
  - Synthesized gunshots with indoor concrete slap-back reverb, wall-occluded enemy fire, surface-aware footsteps (concrete / wet puddle / metal grating / water), shell casing floor pings, 115 kV transformer hum, drainage pump thrum, storm thunder delay, and power-cut spool-down.
- **Restrained Modern Tactical HUD**:
  - Deep graphite `#10151B` + industrial amber `#EAB547` visual hierarchy, tabular numerals, distance-scaled & occlusion-differentiated 3D objective markers, ADS focus dimming, and `?clean=1` zero-HUD wallpaper screenshot mode.

---

## Mission Loop

1. **Infiltrate from Maintenance Tunnel**: Push past the South Entry Plaza toward **Zone A (115kV Substation)** via the West Trestle Catwalk or **Zone B (Drainage Pump House)** via the East Drainage Channel.
2. **Cut Both Power Feeds (Any Order)**: Approach the Zone A and Zone B switchgear cabinets, aim unobstructed, and **hold `E` for 1.5 s** to trip each feed. A low-ceiling cross-maintenance corridor links both zones.
3. **Breach Central Control Room**: Cutting both feeds unlocks the emergency blast door. Enter and press `E` to secure the orange flight recorder on the main console, triggering the facility alarm.
4. **Extract via Dam Crest Cable Car**: Ascend the West Stairwell or East Access Ramp to the Dam Crest, board the gondola, press `E` to engage the winch, and hold inside for **8 seconds** to extract.

---

## Controls

| Input | Action |
| --- | --- |
| `W / A / S / D` | Move (walk / sprint / crouch) |
| Mouse | Look & aim (click viewport after deploy to lock pointer) |
| Hold `Shift` | Sprint (firing automatically cancels sprint) |
| `C` | Toggle crouch (blocked from standing under low overhead pipes) |
| `Space` | Jump |
| `LMB` / `RMB` | Full-auto fire (600 RPM) / Holographic ADS (halves spread) |
| `R` | Reload (tactical partial vs. empty dry bolt-rack) |
| `E` | Hold to cut power / press to grab recorder or start cable car winch |
| `T` | Toggle weapon-mounted tactical flashlight |
| `V` | Inspect M-01A rifle details |
| `H` | Toggle HUD visibility (photo mode) |
| `Esc` | Pause & release pointer (language, graphics, sensitivity, audio & restart) |

> **URL Tips**: Append `?clean=1` for zero-HUD cinematic screenshots, or `?lang=en` / `?lang=zh` to force the starting language.

---

## Local Development & Build

Requirements: Node.js `>= 20` (`22` recommended).

```bash
# 1. Install dependencies
npm install

# 2. Start Vite dev server
npm run dev

# 3. Build standalone offline single-file HTML (outputs dist/gun.html)
npm run build

# 4. Run full automated test suite (physics, combat, mission, i18n & budgets)
npm test
```

Once built, double-click `dist/gun.html` in Chrome or Edge to play completely offline with zero servers required.

---

## Project Architecture

```text
src/
├── main.js                       # Entry point & WebGL 2 bootstrap
├── i18n/i18n.js                  # Zero-dependency EN/ZH dictionary, auto-detect & live switching
├── config/gameConfig.js          # Centralized tuning, physics & default settings
├── core/
│   ├── loop.js                   # Fixed 60 Hz simulation loop
│   └── input.js                  # Pointer Lock & blur auto-pause manager
├── game/gameEngine.js            # Master simulation, combat, destructibles & state orchestration
├── level/
│   ├── levelData.js              # 136×108m, 12m-elevation layout & collision blueprint
│   ├── levelBuilder.js           # Facility assembly, lighting & static batch orchestration
│   ├── levelProps.js             # Industrial switchgear, substation, pumps, control room & dam crest
│   ├── storyProps.js             # Environmental storytelling props & desk hardware
│   ├── livingWorld.js            # Cable car, rain glass, steam, fans, swaying cables & ripples
│   ├── mountainTerrain.js        # Procedural alpine mountain ranges & varied conifers
│   ├── bevelGeo.js               # Hard-surface chamfered geometry builders
│   └── staticBatcher.js          # Same-material static geometry batcher for Draw Call efficiency
├── physics/collision.js          # Capsule/AABB/hidden ramp/low-ceiling & surface-tagged raycasts
├── player/playerController.js    # First-person movement, inertia & hit feedback
├── weapon/weaponSystem.js        # Ballistics, ammo conservation, reloads, recoil & spread
├── enemy/
│   ├── enemyLogic.js             # Guard FSM & segmented head/torso/limb hitboxes
│   └── enemyView.js              # Procedural humanoid, tactical gear, wounds & animation
├── mission/missionSystem.js      # Render-decoupled mission state machine & power-cut interlock
├── render/
│   ├── renderer.js               # WebGL 2 renderer, dynamic resolution & telemetry
│   ├── postProcess.js            # ACES Filmic tone mapping, bloom, vignette & post pipeline
│   ├── planarReflection.js       # Real-time local planar wet-floor reflections
│   ├── proceduralTextures.js     # Procedural Canvas PBR materials, weathering & signage atlases
│   ├── weaponViewmodel.js        # First-person tactical arms & detailed M-01A carbine viewmodel
│   └── weatherFx.js              # Storm rain, lightning, splashes, decals & impact particles
├── audio/audioSystem.js          # Web Audio API procedural spatial soundscape & reverb
├── ui/hud.js                     # Restrained tactical HUD, menus, settings, language switch & 3D markers
└── styles/main.css               # Unified industrial design-system stylesheet
scripts/
└── build-singlefile.mjs          # Vite IIFE standalone single-file HTML bundler
tests/                            # Headless physics, combat, mission, i18n & budget regression tests
```

Original Chinese design specification: [`gun.md`](./gun.md).

---

## Performance & Verification Benchmarks

- **Desktop Target**: `1920 × 1080` (Default Medium quality)
- **Frame Rate**: Locked **`60 FPS` (`16.6–16.7 ms`)** across all 22 facility camera angles
- **Rendering Budget**: Spawn **`345` Draw Calls / `265k` TRIS**
- **Standalone Bundle**: `dist/gun.html` ≈ **`1.52 MB`** (`< 2.00 MB` budget), strictly **`1` local request / `0` external requests / `0` console or WebGL errors** offline
- **Automated Suite**: **`180 / 180` passing** (including 10× consecutive restart zero-leak endurance, dual `A→B` / `B→A` extraction verification, and EN/ZH 2D+3D signage completeness)

---

## Licenses

- Original code and procedural assets are licensed under the **[MIT License](./LICENSE)**.
- Third-party open-source attributions (`three`, `vite`) are listed in [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md).
