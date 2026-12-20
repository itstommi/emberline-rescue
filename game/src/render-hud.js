// The HUD is built to be read at a glance, even shrunk: big SPEED,
// ALT and HDG numerals, a compass tape, the current job, fuel / hull /
// water bars, a valley chart with the target, and loud warnings.

import { currentMission, missionTarget } from "./missions-rescue.js";
import { angleDeltaDeg, bearingDeg, distanceM, windAt } from "./world-valley.js";

function panel(ctx, x, y, w, h, radius = 14) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
  ctx.fillStyle = "rgba(13,26,36,0.78)";
  ctx.fill();
  ctx.strokeStyle = "rgba(160,210,230,0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function tapeBox(ctx, x, y, label, value, unit, accent) {
  panel(ctx, x, y, 132, 92);
  ctx.textAlign = "center";
  ctx.fillStyle = accent;
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.fillText(label, x + 66, y + 28);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText(value, x + 66, y + 72);
  ctx.fillStyle = "rgba(220,240,248,0.85)";
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.fillText(unit, x + 66, y + 88);
}

function gaugeBar(ctx, x, y, w, label, percent, color) {
  ctx.textAlign = "left";
  ctx.fillStyle = "#eaf6fa";
  ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(label, x, y);
  ctx.textAlign = "right";
  ctx.fillText(`${Math.round(percent)}%`, x + w, y);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.roundRect(x, y + 7, w, 13, 6);
  ctx.fill();
  ctx.fillStyle = color;
  if (percent > 1) {
    ctx.beginPath();
    ctx.roundRect(x, y + 7, (w * Math.min(100, percent)) / 100, 13, 6);
    ctx.fill();
  }
}

function drawCompassTape(ctx, plane, width) {
  const cx = width / 2;
  panel(ctx, cx - 215, 18, 430, 66);
  ctx.textAlign = "center";
  for (let offset = -60; offset <= 60; offset += 15) {
    const heading = ((Math.round(plane.headingDeg / 15) * 15 + offset) % 360 + 360) % 360;
    const delta = angleDeltaDeg(heading, plane.headingDeg);
    const x = cx + delta * 3.4;
    if (x < cx - 200 || x > cx + 200) continue;
    const names = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
    ctx.fillStyle = names[heading] ? "#ffb703" : "#eaf6fa";
    ctx.font = "800 19px system-ui, sans-serif";
    ctx.fillText(names[heading] || String(heading).padStart(3, "0"), x, 48);
    ctx.fillRect(x - 1, 56, 2, 9);
  }
  ctx.fillStyle = "#ffb703";
  ctx.beginPath();
  ctx.moveTo(cx - 9, 84);
  ctx.lineTo(cx + 9, 84);
  ctx.lineTo(cx, 70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(13,26,36,0.82)";
  ctx.beginPath();
  ctx.roundRect(cx - 72, 86, 144, 30, 10);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 21px system-ui, sans-serif";
  ctx.fillText(`HDG ${String(Math.round(plane.headingDeg)).padStart(3, "0")}°`, cx, 108);
}

function drawValleyChart(ctx, plane, missionState, x, y) {
  panel(ctx, x, y, 168, 168);
  ctx.textAlign = "left";
  ctx.fillStyle = "#8fd8ef";
  ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText("CHART", x + 12, y + 22);
  const mapX = (wx) => x + 84 + wx / 42;
  const mapY = (wy) => y + 150 - wy / 58;
  ctx.fillStyle = "#3f8fb5";
  ctx.beginPath();
  ctx.ellipse(mapX(-900), mapY(2600), 34, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(140,220,170,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(mapX(0), mapY(4200), 62, 66, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f2762e";
  for (const fireDot of [[1250, 4700], [-1650, 5400]]) {
    ctx.beginPath();
    ctx.arc(mapX(fireDot[0]), mapY(fireDot[1]), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#f4ead2";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mapX(1410), mapY(7255));
  ctx.lineTo(mapX(1990), mapY(7945));
  ctx.stroke();
  const target = missionTarget(missionState);
  ctx.fillStyle = "#ffb703";
  ctx.beginPath();
  ctx.arc(mapX(target.x), mapY(target.y), 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fff7e0";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  ctx.translate(mapX(plane.x), mapY(plane.y));
  ctx.rotate((plane.headingDeg * Math.PI) / 180);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#eaf6fa";
  ctx.font = "700 12px system-ui, sans-serif";
  ctx.fillText("N ↑", x + 132, y + 22);
}

export function drawHud(ctx, plane, missionState, timeSec, elapsedSec) {
  const { width, height } = ctx.canvas;
  const mission = currentMission(missionState);
  const target = missionTarget(missionState);
  const targetDist = distanceM(plane.x, plane.y, target.x, target.y);
  const targetBearing = bearingDeg(plane.x, plane.y, target.x, target.y);
  const turnDelta = angleDeltaDeg(targetBearing, plane.headingDeg);
  const wind = windAt(timeSec, missionState.index);

  panel(ctx, 18, 18, 392, 104);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffb703";
  ctx.font = "900 21px system-ui, sans-serif";
  ctx.fillText(mission.title, 36, 50);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 16px system-ui, sans-serif";
  ctx.fillText(mission.brief, 36, 78);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < missionState.index ? "#8be08b" : i === missionState.index ? "#ffb703" : "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.arc(44 + i * 30, 102, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#cfeaf4";
  ctx.font = "700 15px system-ui, sans-serif";
  const arrow = turnDelta > 18 ? "turn right →" : turnDelta < -18 ? "← turn left" : "straight ahead";
  ctx.fillText(`${Math.round(targetDist)} m · ${arrow}`, 214, 106);

  drawCompassTape(ctx, plane, width);

  panel(ctx, width - 206, 18, 188, 92);
  ctx.textAlign = "center";
  ctx.fillStyle = "#8fd8ef";
  ctx.font = "800 16px system-ui, sans-serif";
  ctx.fillText("SCORE", width - 112, 44);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 40px system-ui, sans-serif";
  ctx.fillText(String(missionState.score), width - 112, 84);
  ctx.fillStyle = "#cfeaf4";
  ctx.font = "700 15px system-ui, sans-serif";
  const mins = Math.floor(elapsedSec / 60);
  const secs = String(Math.floor(elapsedSec % 60)).padStart(2, "0");
  ctx.fillText(`${mins}:${secs} · WIND ${Math.round(wind.knots)} KT`, width - 112, 128);

  tapeBox(ctx, 18, height * 0.34, "SPEED", String(Math.round(plane.speedKt)), "KNOTS", "#8fd8ef");
  tapeBox(ctx, width - 150, height * 0.34, "ALT", String(Math.round(plane.altFt)), "FEET", "#8be08b");
  ctx.textAlign = "center";
  ctx.fillStyle = plane.verticalFpm < -500 ? "#ff9d7a" : "#cfeaf4";
  ctx.font = "800 16px system-ui, sans-serif";
  ctx.fillText(`${plane.verticalFpm >= 0 ? "+" : ""}${Math.round(plane.verticalFpm)} FT/MIN`, width - 84, height * 0.34 + 116);

  panel(ctx, 18, height - 150, 252, 132);
  gaugeBar(ctx, 38, height - 118, 212, "FUEL", plane.fuel, plane.fuel < 22 ? "#ff7a59" : "#ffb703");
  gaugeBar(ctx, 38, height - 78, 212, "HULL", plane.hull, plane.hull < 45 ? "#ff7a59" : "#8be08b");
  gaugeBar(ctx, 38, height - 38, 212, "WATER TANK", plane.water, "#57b8d6");

  panel(ctx, width - 330, height - 150, 132, 132);
  ctx.textAlign = "center";
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(width - 264, height - 92, 42, Math.PI * 0.8, Math.PI * 2.2);
  ctx.stroke();
  ctx.strokeStyle = "#ffb703";
  ctx.beginPath();
  ctx.arc(width - 264, height - 92, 42, Math.PI * 0.8, Math.PI * (0.8 + plane.throttle * 1.4));
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 30px system-ui, sans-serif";
  ctx.fillText(`${Math.round(plane.throttle * 100)}%`, width - 264, height - 82);
  ctx.fillStyle = "#cfeaf4";
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText("THROTTLE", width - 264, height - 34);

  drawValleyChart(ctx, plane, missionState, width - 186, height - 186);

  if (plane.scooping) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#bfefff";
    ctx.font = "900 30px system-ui, sans-serif";
    ctx.fillText("SCOOPING — TANK FILLING", width / 2, height * 0.24);
  }
  if (plane.stall) {
    ctx.textAlign = "center";
    ctx.fillStyle = Math.sin(timeSec * 9) > 0 ? "#ff5a3c" : "#ffd23f";
    ctx.font = "900 36px system-ui, sans-serif";
    ctx.fillText("STALL — NOSE DOWN, POWER UP", width / 2, height * 0.24);
  }
  if (missionState.banner && timeSec < missionState.bannerUntil) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(13,26,36,0.72)";
    ctx.beginPath();
    ctx.roundRect(width / 2 - 330, height * 0.15, 660, 58, 16);
    ctx.fill();
    ctx.fillStyle = "#fff7e0";
    ctx.font = "900 32px system-ui, sans-serif";
    ctx.fillText(missionState.banner, width / 2, height * 0.15 + 40);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = "600 14px system-ui, sans-serif";
  ctx.fillText("W/S pitch · A/D bank · Shift/Ctrl throttle · Space drop water · B brake · C camera · P pause · R restart", width / 2, height - 10);
}

export function drawTitleScreen(ctx, timeSec) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = "rgba(10,22,32,0.42)";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffb703";
  ctx.font = "900 76px system-ui, sans-serif";
  ctx.fillText("EMBERLINE RESCUE", width / 2, height * 0.3);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 26px system-ui, sans-serif";
  ctx.fillText("One water-bomber. Two fire lines. A hiker on the ridge.", width / 2, height * 0.3 + 48);
  ctx.font = "600 21px system-ui, sans-serif";
  ctx.fillText("Thread the gates · scoop the lake · drown the fires · mark the flare · land the strip", width / 2, height * 0.3 + 92);
  if (Math.sin(timeSec * 3.4) > -0.25) {
    ctx.fillStyle = "#fff7e0";
    ctx.font = "900 30px system-ui, sans-serif";
    ctx.fillText("PRESS ENTER TO FLY", width / 2, height * 0.62);
  }
}

export function drawEndScreen(ctx, missionState, plane, elapsedSec) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = "rgba(10,22,32,0.55)";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.fillStyle = missionState.finished ? "#8be08b" : "#ff9d7a";
  ctx.font = "900 62px system-ui, sans-serif";
  ctx.fillText(missionState.finished ? "VALLEY SAVED" : "SHE'S DOWN", width / 2, height * 0.34);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 25px system-ui, sans-serif";
  const mins = Math.floor(elapsedSec / 60);
  const secs = String(Math.floor(elapsedSec % 60)).padStart(2, "0");
  ctx.fillText(
    `Score ${missionState.score} · time ${mins}:${secs} · fuel ${Math.round(plane.fuel)}% · hull ${Math.round(plane.hull)}%`,
    width / 2,
    height * 0.34 + 52,
  );
  ctx.font = "900 27px system-ui, sans-serif";
  ctx.fillText("PRESS R TO FLY AGAIN", width / 2, height * 0.56);
}
