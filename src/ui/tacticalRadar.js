// Restrained Industrial Tactical Sector Radar (North-up Facility Minimap, toggleable via KeyM).
// Strict non-wallhack rule (gun.md §3): never displays unseen enemies — only transient acoustic gunshot pings!

export const RADAR_BOUNDS = {
  minX: -62,
  maxX: 62,
  minZ: -54,
  maxZ: 56,
};

export const RADAR_SECTORS = [
  { id: 'tunnel', label: 'TNL', minX: -7, maxX: 7, minZ: 45, maxZ: 54 },
  { id: 'plaza', label: '', minX: -52, maxX: 52, minZ: 34, maxZ: 46 },
  { id: 'trestle', label: '', minX: -50, maxX: -38.5, minZ: 16, maxZ: 34 },
  { id: 'drainage', label: '', minX: 38.5, maxX: 50, minZ: 12.5, maxZ: 34 },
  { id: 'zoneA', label: 'A', minX: -58, maxX: -32, minZ: -9, maxZ: 16 },
  { id: 'zoneB', label: 'B', minX: 32, maxX: 58, minZ: -9, maxZ: 13 },
  { id: 'corridor', label: '', minX: -32, maxX: 32, minZ: 3, maxZ: 11.4 },
  { id: 'courtyard', label: '', minX: -32, maxX: 32, minZ: -23, maxZ: 2.5 },
  { id: 'control', label: 'CTRL', minX: -10.5, maxX: 10.5, minZ: -22.4, maxZ: -9.7, accent: true },
  { id: 'westStairs', label: '', minX: -28, maxX: -20.8, minZ: -38, maxZ: -22.2 },
  { id: 'eastRamp', label: '', minX: 20.8, maxX: 28, minZ: -38, maxZ: -22.2 },
  { id: 'damCrest', label: 'DAM', minX: -36, maxX: 36, minZ: -51.5, maxZ: -37.8, accent: true },
];

export function worldToRadarCanvas(worldX, worldZ, width = 148, height = 148, pad = 10) {
  const nx = (Number(worldX) - RADAR_BOUNDS.minX) / (RADAR_BOUNDS.maxX - RADAR_BOUNDS.minX);
  const nz = (Number(worldZ) - RADAR_BOUNDS.minZ) / (RADAR_BOUNDS.maxZ - RADAR_BOUNDS.minZ);
  const clampedX = Math.max(0, Math.min(1, Number.isFinite(nx) ? nx : 0.5));
  const clampedZ = Math.max(0, Math.min(1, Number.isFinite(nz) ? nz : 0.5));
  return {
    x: pad + clampedX * (width - pad * 2),
    y: pad + clampedZ * (height - pad * 2),
  };
}

export class TacticalRadarState {
  constructor() {
    this.enabled = true;
    this.acousticPings = [];
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  reset() {
    this.acousticPings.length = 0;
  }

  // Only enemy gunfire registers an acoustic ping (decays over 2.2s) — strictly zero wallhack!
  addGunshotPing(pos, ttl = 2.2) {
    if (!pos) return;
    this.acousticPings.push({
      x: pos.x,
      z: pos.z,
      age: 0,
      ttl,
    });
    if (this.acousticPings.length > 16) {
      this.acousticPings.shift();
    }
  }

  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    for (let i = this.acousticPings.length - 1; i >= 0; i -= 1) {
      this.acousticPings[i].age += dt;
      if (this.acousticPings[i].age >= this.acousticPings[i].ttl) {
        this.acousticPings.splice(i, 1);
      }
    }
  }
}

export function renderTacticalRadar(canvas, state, { playerPos, playerYaw, objectives = [], alarmActive = false }) {
  if (!canvas || !state) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Dark industrial slate base + subtle blueprint grid
  ctx.fillStyle = 'rgba(16, 21, 27, 0.86)';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(132, 145, 158, 0.12)';
  ctx.lineWidth = 1;
  for (let gx = 24; gx < w; gx += 24) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
  }
  for (let gy = 24; gy < h; gy += 24) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
  }

  // Draw facility architectural footprint
  for (const s of RADAR_SECTORS) {
    const p1 = worldToRadarCanvas(s.minX, s.minZ, w, h);
    const p2 = worldToRadarCanvas(s.maxX, s.maxZ, w, h);
    ctx.fillStyle = s.accent ? 'rgba(132, 145, 158, 0.24)' : 'rgba(132, 145, 158, 0.14)';
    ctx.strokeStyle = s.accent ? 'rgba(234, 181, 71, 0.36)' : 'rgba(132, 145, 158, 0.28)';
    ctx.lineWidth = 1;
    ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);

    if (s.label) {
      ctx.fillStyle = s.accent ? 'rgba(230, 233, 236, 0.72)' : 'rgba(132, 145, 158, 0.72)';
      ctx.font = '700 8px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.label, (p1.x + p2.x) * 0.5, (p1.y + p2.y) * 0.5);
    }
  }

  // Active mission objectives (amber/crimson diamonds)
  for (const obj of objectives) {
    const pt = worldToRadarCanvas(obj.x, obj.z, w, h);
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = alarmActive ? '#D94B45' : '#EAB547';
    ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
    ctx.restore();
  }

  // Transient acoustic enemy gunfire pings (expanding crimson ring)
  for (const ping of state.acousticPings) {
    const pt = worldToRadarCanvas(ping.x, ping.z, w, h);
    const frac = Math.max(0, 1 - ping.age / ping.ttl);
    ctx.strokeStyle = `rgba(217, 75, 69, ${(frac * 0.9).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.5 + (1 - frac) * 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(217, 75, 69, ${frac.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player position & look-direction FOV wedge (yaw=0 looks North = -Z = canvas -Y)
  if (playerPos) {
    const pp = worldToRadarCanvas(playerPos.x, playerPos.z, w, h);
    const lookAngle = -Math.PI / 2 - (playerYaw || 0);
    ctx.fillStyle = 'rgba(105, 182, 149, 0.22)';
    ctx.beginPath();
    ctx.moveTo(pp.x, pp.y);
    ctx.arc(pp.x, pp.y, 16, lookAngle - 0.52, lookAngle + 0.52);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#69B695';
    ctx.beginPath();
    ctx.arc(pp.x, pp.y, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E6E9EC';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}
