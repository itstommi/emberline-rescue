// Dawn over the Emberline valley, drawn as flat shapes with a real
// perspective projection: the camera sits behind the bomber, the
// ground is a sampled mesh of forest, lake, rock and strip, pines and
// smoke columns stand on it, and the target gate hangs in the air.

import {
  FIRES,
  FLARE,
  GATES,
  VALLEY,
  groundHeightFt,
  isOverLake,
  isOverStrip,
  surfaceKind,
  terrainHeightFt,
} from "./world-valley.js";

const FT_TO_M = 0.3048;

export function makeCamera(plane, width, height) {
  const headingRad = (plane.headingDeg * Math.PI) / 180;
  return {
    x: plane.x - Math.sin(headingRad) * 55,
    y: plane.y - Math.cos(headingRad) * 55,
    altM: plane.altFt * FT_TO_M + 14,
    headingRad,
    horizonY: height * 0.42 + plane.pitchDeg * 4.5,
    focal: width * 0.92,
    width,
    height,
    bankRad: (plane.bankDeg * Math.PI) / 180,
  };
}

export function project(camera, worldX, worldY, altFt) {
  const dx = worldX - camera.x;
  const dy = worldY - camera.y;
  const sin = Math.sin(camera.headingRad);
  const cos = Math.cos(camera.headingRad);
  const ahead = dx * sin + dy * cos;
  const right = dx * cos - dy * sin;
  if (ahead < 18) return null;
  const upM = altFt * FT_TO_M - camera.altM;
  let sx = camera.width / 2 + (right / ahead) * camera.focal;
  let sy = camera.horizonY - (upM / ahead) * camera.focal;
  const cx = camera.width / 2;
  const cy = camera.height * 0.52;
  const roll = -camera.bankRad * 0.32;
  const rx = sx - cx;
  const ry = sy - cy;
  sx = cx + rx * Math.cos(roll) - ry * Math.sin(roll);
  sy = cy + rx * Math.sin(roll) + ry * Math.cos(roll);
  return { x: sx, y: sy, ahead, scale: camera.focal / ahead };
}

function drawSky(ctx, camera, timeSec) {
  const { width, height, horizonY } = camera;
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 90);
  sky.addColorStop(0, "#7fb2d9");
  sky.addColorStop(0.45, "#bcd9e8");
  sky.addColorStop(0.78, "#f6d9a8");
  sky.addColorStop(1, "#f9c784");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const sunX = width * 0.76 - Math.sin(camera.headingRad) * 130;
  const sunY = horizonY - height * 0.2;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, "rgba(255,236,190,0.95)");
  glow.addColorStop(0.25, "rgba(255,205,130,0.55)");
  glow.addColorStop(1, "rgba(255,190,110,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = "#fff3d6";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.82)";
  for (let i = 0; i < 7; i++) {
    const drift = ((i * 337 + timeSec * (4 + i)) % (width + 360)) - 180;
    const cy = 52 + i * 34 + Math.sin(i * 2.1) * 12;
    const w = 90 + (i % 3) * 46;
    ctx.beginPath();
    ctx.ellipse(drift, cy, w, w * 0.2, 0, 0, Math.PI * 2);
    ctx.ellipse(drift + w * 0.45, cy + 6, w * 0.62, w * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMountainSilhouettes(ctx, camera) {
  const { width, horizonY } = camera;
  const layers = [
    { color: "#8aa7bd", base: 118, amp: 74, seed: 1.7 },
    { color: "#5f8296", base: 72, amp: 58, seed: 4.2 },
    { color: "#3d6258", base: 30, amp: 42, seed: 8.9 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(-40, horizonY + 26);
    for (let sx = -40; sx <= width + 40; sx += 26) {
      const worldAngle = camera.headingRad + (sx - width / 2) / camera.focal;
      const peak =
        Math.abs(Math.sin(worldAngle * 5 + layer.seed)) * layer.amp +
        Math.abs(Math.sin(worldAngle * 11 + layer.seed * 2)) * layer.amp * 0.45;
      ctx.lineTo(sx, horizonY - layer.base - peak + 44);
    }
    ctx.lineTo(width + 40, horizonY + 26);
    ctx.closePath();
    ctx.fill();
  }
}

const SURFACE_COLORS = {
  forest: ["#2e6b46", "#357a4e", "#2a5f3e", "#3d8555"],
  scrub: ["#5d8a52", "#6b975c", "#527d49"],
  rock: ["#7e8b94", "#6d7c86", "#8d9aa2"],
  lake: ["#3f8fb5", "#4a9dc2", "#3683a8"],
  strip: ["#b8a888", "#c2b294"],
};

function cellShade(x, y, kind) {
  const palette = SURFACE_COLORS[kind];
  const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
  return palette[Math.floor(hash * palette.length)];
}

function drawGroundMesh(ctx, camera) {
  const rows = [];
  for (let i = 0; i < 32; i++) rows.push(55 * Math.pow(1.2, i));
  const sin = Math.sin(camera.headingRad);
  const cos = Math.cos(camera.headingRad);
  const halfAngles = [];
  for (let i = -12; i <= 12; i++) halfAngles.push(i / 12);

  const grid = rows.map((ahead) =>
    halfAngles.map((t) => {
      const right = t * ahead * 1.35;
      const wx = camera.x + sin * ahead + cos * right;
      const wy = camera.y + cos * ahead - sin * right;
      const point = project(camera, wx, wy, groundHeightFt(wx, wy));
      return { wx, wy, point };
    }),
  );

  for (let r = grid.length - 2; r >= 0; r--) {
    for (let c = 0; c < halfAngles.length - 1; c++) {
      const a = grid[r][c];
      const b = grid[r][c + 1];
      const d = grid[r + 1][c + 1];
      const e = grid[r + 1][c];
      if (!a.point || !b.point || !d.point || !e.point) continue;
      const midX = (a.wx + d.wx) / 2;
      const midY = (a.wy + d.wy) / 2;
      ctx.fillStyle = cellShade(Math.round(midX / 220), Math.round(midY / 220), surfaceKind(midX, midY));
      ctx.beginPath();
      ctx.moveTo(a.point.x, a.point.y);
      ctx.lineTo(b.point.x, b.point.y);
      ctx.lineTo(d.point.x, d.point.y);
      ctx.lineTo(e.point.x, e.point.y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawLakeShine(ctx, camera, timeSec) {
  const { lake } = VALLEY;
  ctx.strokeStyle = "rgba(255,244,214,0.5)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const t = i / 9;
    const wx = lake.x + Math.sin(t * 9.4 + timeSec * 0.4) * lake.radiusX * 0.55;
    const wy = lake.y + (t - 0.5) * lake.radiusY * 1.3;
    const p = project(camera, wx, wy, 438);
    if (!p || p.ahead > 5200) continue;
    const w = Math.min(90, p.scale * 60);
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y);
    ctx.lineTo(p.x + w / 2, p.y);
    ctx.stroke();
  }
}

function drawRunwayStrip(ctx, camera, timeSec) {
  const { strip } = VALLEY;
  const rad = (strip.heading * Math.PI) / 180;
  const corner = (along, across) =>
    project(
      camera,
      strip.x + Math.sin(rad) * along + Math.cos(rad) * across,
      strip.y + Math.cos(rad) * along - Math.sin(rad) * across,
      1186,
    );
  const corners = [
    corner(-strip.length / 2, -strip.width / 2),
    corner(-strip.length / 2, strip.width / 2),
    corner(strip.length / 2, strip.width / 2),
    corner(strip.length / 2, -strip.width / 2),
  ];
  if (corners.some((p) => !p)) return;
  ctx.fillStyle = "#6e6252";
  ctx.beginPath();
  corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#f4ead2";
  ctx.lineWidth = Math.max(1.5, corners[0].scale * 1.6);
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  const near = corner(-strip.length / 2 + 40, 0);
  const far = corner(strip.length / 2 - 40, 0);
  if (near && far) {
    ctx.moveTo(near.x, near.y);
    ctx.lineTo(far.x, far.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (let i = 0; i < 6; i++) {
    const along = -strip.length / 2 + i * (strip.length / 5);
    for (const side of [-1, 1]) {
      const lamp = corner(along, side * (strip.width / 2 + 14));
      if (!lamp) continue;
      const blink = Math.sin(timeSec * 3 - i) > 0;
      ctx.fillStyle = blink ? "#ffe08a" : "#c99a3f";
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, Math.max(2, lamp.scale * 2.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const sockBase = corner(-strip.length / 2 + 120, strip.width / 2 + 90);
  if (sockBase && sockBase.ahead < 2600) {
    const poleH = sockBase.scale * 42;
    ctx.strokeStyle = "#e8e2d2";
    ctx.lineWidth = Math.max(1.5, sockBase.scale * 1.4);
    ctx.beginPath();
    ctx.moveTo(sockBase.x, sockBase.y);
    ctx.lineTo(sockBase.x, sockBase.y - poleH);
    ctx.stroke();
    ctx.fillStyle = "#f2762e";
    ctx.beginPath();
    ctx.moveTo(sockBase.x, sockBase.y - poleH);
    ctx.lineTo(sockBase.x + sockBase.scale * 46, sockBase.y - poleH + sockBase.scale * 7);
    ctx.lineTo(sockBase.x, sockBase.y - poleH + sockBase.scale * 15);
    ctx.closePath();
    ctx.fill();
  }
}

function pineAt(ctx, camera, wx, wy) {
  if (isOverLake(wx, wy) || isOverStrip(wx, wy)) return;
  const ground = terrainHeightFt(wx, wy);
  if (ground > 1900) return;
  const base = project(camera, wx, wy, ground);
  if (!base || base.ahead > 4200 || base.x < -80 || base.x > camera.width + 80) return;
  const h = Math.min(190, base.scale * 82);
  if (h < 4) return;
  const w = h * 0.42;
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(base.x - w * 0.05, base.y - h * 0.16, w * 0.1, h * 0.16);
  const greens = ["#143d28", "#1a4d31", "#22603c"];
  for (let tier = 0; tier < 3; tier++) {
    const tierW = w * (1 - tier * 0.26);
    const tierBase = base.y - h * (0.12 + tier * 0.27);
    const tierTop = base.y - h * (0.52 + tier * 0.27);
    ctx.fillStyle = greens[tier];
    ctx.beginPath();
    ctx.moveTo(base.x - tierW / 2, tierBase);
    ctx.lineTo(base.x + tierW / 2, tierBase);
    ctx.lineTo(base.x, tierTop);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPineForest(ctx, camera, plane) {
  const cell = 210;
  const trees = [];
  for (let gx = -14; gx <= 14; gx++) {
    for (let gy = -4; gy <= 22; gy++) {
      const hash = Math.abs(Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453) % 1;
      if (hash < 0.3) continue;
      const wx = Math.round(plane.x / cell) * cell + gx * cell + hash * 130;
      const wy = Math.round(plane.y / cell) * cell + gy * cell + hash * 90;
      const dx = wx - camera.x;
      const dy = wy - camera.y;
      const ahead = dx * Math.sin(camera.headingRad) + dy * Math.cos(camera.headingRad);
      if (ahead > 40 && ahead < 4300) trees.push({ wx, wy, ahead });
    }
  }
  trees.sort((a, b) => b.ahead - a.ahead);
  for (const tree of trees) pineAt(ctx, camera, tree.wx, tree.wy);
}

function drawFire(ctx, camera, fire, timeSec, isOut) {
  const base = project(camera, fire.x, fire.y, groundHeightFt(fire.x, fire.y));
  if (!base || base.ahead > 9000) return;
  const s = base.scale;
  if (!isOut) {
    for (let i = 0; i < 9; i++) {
      const rise = ((timeSec * 0.14 + i / 9) % 1) * 520;
      const smoke = project(camera, fire.x + rise * 0.22, fire.y + rise * 0.1, groundHeightFt(fire.x, fire.y) + rise);
      if (!smoke) continue;
      const r = Math.max(3, s * (26 + rise * 0.11));
      ctx.fillStyle = `rgba(70,66,72,${0.34 - rise / 1900})`;
      ctx.beginPath();
      ctx.arc(smoke.x, smoke.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 7; i++) {
      const offset = (i - 3) * 52;
      const flameBase = project(camera, fire.x + offset, fire.y + Math.sin(i * 3.3) * 40, groundHeightFt(fire.x, fire.y));
      if (!flameBase) continue;
      const flicker = 0.8 + Math.sin(timeSec * 9 + i * 1.7) * 0.25;
      const h = Math.max(8, s * 190 * flicker);
      const w = Math.max(5, s * 68);
      const grad = ctx.createLinearGradient(0, flameBase.y, 0, flameBase.y - h);
      grad.addColorStop(0, "#e64a19");
      grad.addColorStop(0.55, "#f2762e");
      grad.addColorStop(1, "#ffd23f");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(flameBase.x - w / 2, flameBase.y);
      ctx.quadraticCurveTo(flameBase.x - w * 0.1, flameBase.y - h * 0.6, flameBase.x + w * 0.16, flameBase.y - h);
      ctx.quadraticCurveTo(flameBase.x + w * 0.34, flameBase.y - h * 0.55, flameBase.x + w / 2, flameBase.y);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = "rgba(240,244,246,0.55)";
    for (let i = 0; i < 5; i++) {
      const rise = ((timeSec * 0.1 + i / 5) % 1) * 240;
      const steam = project(camera, fire.x + rise * 0.15, fire.y, groundHeightFt(fire.x, fire.y) + rise);
      if (!steam) continue;
      ctx.beginPath();
      ctx.arc(steam.x, steam.y, Math.max(3, s * (20 + rise * 0.08)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (base.ahead < 6000) {
    ctx.font = `700 ${Math.max(11, Math.min(19, s * 26))}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = isOut ? "rgba(220,245,225,0.95)" : "rgba(255,224,178,0.98)";
    ctx.fillText(isOut ? `${fire.name} OUT` : fire.name.toUpperCase(), base.x, base.y - Math.max(26, s * 150));
  }
}

function drawGateRing(ctx, camera, gate, index, isActive, isCleared, timeSec) {
  const center = project(camera, gate.x, gate.y, gate.altFt);
  if (!center || center.ahead > 9000) return;
  const radius = Math.max(9, center.scale * gate.radiusM * 0.36);
  ctx.save();
  ctx.lineWidth = Math.max(3, center.scale * 9);
  ctx.strokeStyle = isCleared ? "rgba(120,230,160,0.75)" : isActive ? "#ffb703" : "rgba(255,214,120,0.55)";
  if (isActive) {
    ctx.shadowColor = "rgba(255,183,3,0.85)";
    ctx.shadowBlur = 22;
  }
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = Math.max(1.5, center.scale * 3);
  ctx.setLineDash([radius * 0.32, radius * 0.22]);
  ctx.lineDashOffset = -timeSec * 26;
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius * 0.86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (isActive) {
    ctx.font = `800 ${Math.max(13, Math.min(22, center.scale * 30))}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff7e0";
    ctx.fillText(`GATE ${index + 1} · ${Math.round(center.ahead)} m`, center.x, center.y - radius - 14);
  }
  ctx.restore();
}

function drawFlareAndCabin(ctx, camera, timeSec, marked) {
  const cabinGround = groundHeightFt(VALLEY.cabin.x, VALLEY.cabin.y);
  const cabin = project(camera, VALLEY.cabin.x, VALLEY.cabin.y, cabinGround);
  if (cabin && cabin.ahead < 5200) {
    const w = Math.max(8, cabin.scale * 92);
    const h = w * 0.52;
    ctx.fillStyle = "#7a5236";
    ctx.fillRect(cabin.x - w / 2, cabin.y - h, w, h);
    ctx.fillStyle = "#4c3423";
    ctx.beginPath();
    ctx.moveTo(cabin.x - w * 0.62, cabin.y - h);
    ctx.lineTo(cabin.x, cabin.y - h * 1.72);
    ctx.lineTo(cabin.x + w * 0.62, cabin.y - h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffe08a";
    ctx.fillRect(cabin.x - w * 0.12, cabin.y - h * 0.66, w * 0.24, h * 0.34);
  }
  const flareBase = project(camera, FLARE.x + 90, FLARE.y - 60, cabinGround);
  if (!flareBase || flareBase.ahead > 7000) return;
  for (let i = 0; i < 7; i++) {
    const rise = ((timeSec * 0.2 + i / 7) % 1) * 330;
    const puff = project(camera, FLARE.x + 90 + rise * 0.18, FLARE.y - 60, cabinGround + rise);
    if (!puff) continue;
    ctx.fillStyle = marked ? `rgba(140,230,170,${0.5 - rise / 900})` : `rgba(244,114,182,${0.55 - rise / 800})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, Math.max(3, flareBase.scale * (16 + rise * 0.07)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = `800 ${Math.max(12, Math.min(20, flareBase.scale * 28))}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe4f1";
  ctx.fillText(marked ? "HIKER MARKED" : "HIKER FLARE", flareBase.x, flareBase.y - Math.max(34, flareBase.scale * 190));
}

export function drawValleyScene(ctx, plane, missionState, timeSec) {
  const camera = makeCamera(plane, ctx.canvas.width, ctx.canvas.height);
  drawSky(ctx, camera, timeSec);
  drawMountainSilhouettes(ctx, camera);
  drawGroundMesh(ctx, camera);
  drawLakeShine(ctx, camera, timeSec);
  drawPineForest(ctx, camera, plane);
  drawRunwayStrip(ctx, camera, timeSec);
  drawFlareAndCabin(ctx, camera, timeSec, missionState.flareMarked);
  for (const fire of FIRES) drawFire(ctx, camera, fire, timeSec, missionState.firesOut.has(fire.id));
  GATES.forEach((gate, i) =>
    drawGateRing(ctx, camera, gate, i, missionState.index === 0 && i === missionState.gatesCleared, i < missionState.gatesCleared, timeSec),
  );
  return camera;
}
