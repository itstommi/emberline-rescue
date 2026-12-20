// The Emberline valley: one pine basin, a scoop lake, two fire lines,
// a hiker's flare on the ridge and a short mountain strip. World units
// are metres east (x) and north (y); altitude is kept in feet, the way
// the HUD and the pilot talk about it.

export const VALLEY = {
  lake: { x: -900, y: 2600, radiusX: 1500, radiusY: 950, name: "Mirror Lake" },
  strip: { x: 1700, y: 7600, heading: 40, length: 900, width: 90, name: "Ridge Strip" },
  cabin: { x: -2100, y: 6200, name: "Lookout Cabin" },
};

export const GATES = [
  { x: 0, y: 1500, altFt: 1250, radiusM: 260 },
  { x: 650, y: 2900, altFt: 1450, radiusM: 260 },
  { x: -350, y: 4300, altFt: 1350, radiusM: 260 },
];

export const FIRES = [
  { id: "fire-a", x: 1250, y: 4700, name: "East Fire", intensity: 1 },
  { id: "fire-b", x: -1650, y: 5400, name: "West Fire", intensity: 1 },
];

export const FLARE = { x: -2100, y: 6200, name: "Hiker Flare" };

function ridgeNoise(x, y) {
  return (
    Math.sin(x * 0.00042 + y * 0.00031) * 0.55 +
    Math.sin(x * 0.00113 - y * 0.00071) * 0.3 +
    Math.cos((x + y) * 0.00053) * 0.35
  );
}

export function terrainHeightFt(x, y) {
  const valleyFloor = 420;
  const eastWall = Math.max(0, (Math.abs(x) - 3100) / 3200);
  const northRise = Math.max(0, (y - 7200) / 6000);
  const rolling = ridgeNoise(x, y) * 170;
  return Math.max(260, valleyFloor + rolling + eastWall * eastWall * 1250 + northRise * 620);
}

export function isOverLake(x, y) {
  const dx = (x - VALLEY.lake.x) / VALLEY.lake.radiusX;
  const dy = (y - VALLEY.lake.y) / VALLEY.lake.radiusY;
  return dx * dx + dy * dy < 1;
}

export function lakeSurfaceFt() {
  return 430;
}

export function stripLocal(x, y) {
  const rad = (VALLEY.strip.heading * Math.PI) / 180;
  const dx = x - VALLEY.strip.x;
  const dy = y - VALLEY.strip.y;
  return {
    along: dx * Math.sin(rad) + dy * Math.cos(rad),
    across: dx * Math.cos(rad) - dy * Math.sin(rad),
  };
}

export function isOverStrip(x, y) {
  const local = stripLocal(x, y);
  return Math.abs(local.along) < VALLEY.strip.length / 2 && Math.abs(local.across) < VALLEY.strip.width / 2;
}

export function groundHeightFt(x, y) {
  if (isOverLake(x, y)) return lakeSurfaceFt();
  if (isOverStrip(x, y)) return 1180;
  return terrainHeightFt(x, y);
}

export function surfaceKind(x, y) {
  if (isOverLake(x, y)) return "lake";
  if (isOverStrip(x, y)) return "strip";
  const height = terrainHeightFt(x, y);
  if (height > 2050) return "rock";
  if (height > 1350) return "scrub";
  return "forest";
}

export function windAt(timeSec, missionIndex) {
  const base = missionIndex >= 4 ? 14 : 6;
  const gust = Math.sin(timeSec * 0.7) * 3 + Math.sin(timeSec * 1.9) * 1.6;
  return { knots: Math.max(0, base + gust), fromDeg: 285 };
}

export function distanceM(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function bearingDeg(ax, ay, bx, by) {
  const deg = (Math.atan2(bx - ax, by - ay) * 180) / Math.PI;
  return (deg + 360) % 360;
}

export function angleDeltaDeg(a, b) {
  let delta = ((a - b + 540) % 360) - 180;
  return delta;
}
