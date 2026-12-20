// Emberline Rescue — main loop. Fly the water-bomber through five
// jobs over one pine valley: gates, two lake-scoop fire drops, a
// hiker flare pass and a crosswind strip landing. Keyboard and mouse,
// chase or cockpit camera, everything drawn and sounded in code.

import { createAudio } from "./audio-engine.js";
import { createPlane, dropWater, stepFlight } from "./flight-model.js";
import { createInput } from "./input-controls.js";
import { advanceMission, announce, createMissionState, currentMission } from "./missions-rescue.js";
import { drawCockpitPanel, drawSeaplaneChase } from "./render-aircraft.js";
import { drawEndScreen, drawHud, drawTitleScreen } from "./render-hud.js";
import { drawValleyScene, project } from "./render-sky-terrain.js";
import { FIRES, FLARE, GATES, VALLEY, distanceM, groundHeightFt } from "./world-valley.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);
const audio = createAudio();

let plane = createPlane();
let missions = createMissionState();
let particles = [];
let mode = "title";
let cameraMode = "chase";
let startedAt = 0;
let elapsedSec = 0;
let lastStallBuzz = 0;

function resetRun() {
  plane = createPlane();
  missions = createMissionState();
  missions.needScoop = false;
  particles = [];
  elapsedSec = 0;
  mode = "flying";
  announce(missions, "JOB 1 · CANYON GATES", performance.now() / 1000);
}

// Photo mode (?scene=cover|drop|flare|landing) stages the real game at
// a job's best moment so screenshots show actual gameplay, HUD and all.
function stagePhotoScene(scene) {
  resetRun();
  const now = performance.now() / 1000;
  if (scene === "cover") {
    plane.x = -90;
    plane.y = 620;
    plane.altFt = 1240;
    plane.headingDeg = 10;
    plane.bankDeg = 14;
    plane.speedKt = 119;
    plane.water = 35;
    missions.banner = "";
  } else if (scene === "drop") {
    missions.index = 1;
    missions.gatesCleared = 3;
    missions.score = 1150;
    plane.x = 250;
    plane.y = 3600;
    plane.altFt = 1150;
    plane.headingDeg = 42;
    plane.bankDeg = -10;
    plane.speedKt = 104;
    plane.water = 82;
    spawnWaterCurtain(plane.x + 470, plane.y + 520, plane.altFt + 160);
    announce(missions, "WATER AWAY — EAST FIRE", now);
  } else if (scene === "flare") {
    missions.index = 3;
    missions.gatesCleared = 3;
    missions.firesOut = new Set(["fire-a", "fire-b"]);
    missions.score = 2650;
    plane.x = -2480;
    plane.y = 5150;
    plane.altFt = 1080;
    plane.headingDeg = 24;
    plane.bankDeg = 9;
    plane.speedKt = 96;
    plane.water = 20;
    missions.banner = "";
  } else if (scene === "landing") {
    missions.index = 4;
    missions.gatesCleared = 3;
    missions.firesOut = new Set(["fire-a", "fire-b"]);
    missions.flareMarked = true;
    missions.score = 3400;
    plane.x = 1121;
    plane.y = 6910;
    plane.altFt = 1440;
    plane.headingDeg = 40;
    plane.bankDeg = -7;
    plane.speedKt = 84;
    plane.throttle = 0.42;
    plane.water = 0;
    missions.banner = "";
  } else if (scene === "cockpit") {
    plane.x = -260;
    plane.y = 1750;
    plane.altFt = 1380;
    plane.headingDeg = 24;
    plane.speedKt = 112;
    plane.water = 64;
    cameraMode = "cockpit";
    missions.banner = "";
  }
  mode = "flying";
}

function spawnWaterCurtain(x, y, altFt) {
  for (let i = 0; i < 130; i++) {
    particles.push({
      kind: "water",
      x: x + (Math.random() - 0.5) * 300,
      y: y + (Math.random() - 0.5) * 220,
      altFt: altFt - Math.random() * 260,
      vx: (Math.random() - 0.5) * 14,
      vy: 18 + Math.random() * 22,
      fall: 260 + Math.random() * 320,
      life: 2.4,
    });
  }
}

function spawnSplash(x, y, altFt) {
  for (let i = 0; i < 60; i++) {
    particles.push({
      kind: "spray",
      x: x + (Math.random() - 0.5) * 160,
      y: y + (Math.random() - 0.5) * 160,
      altFt: altFt + Math.random() * 60,
      vx: (Math.random() - 0.5) * 30,
      vy: (Math.random() - 0.5) * 30,
      fall: 90,
      life: 1.1,
    });
  }
}

function updateParticles(dt) {
  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.altFt -= particle.fall * dt;
    particle.life -= dt;
  }
  particles = particles.filter((p) => p.life > 0 && p.altFt > groundHeightFt(p.x, p.y) - 40);
}

function drawParticles(camera) {
  for (const particle of particles) {
    const point = project(camera, particle.x, particle.y, particle.altFt);
    if (!point || point.ahead > 6000) continue;
    const radius = Math.max(1.4, point.scale * (particle.kind === "water" ? 4.2 : 3.4));
    ctx.fillStyle = particle.kind === "water" ? "rgba(140,220,245,0.82)" : "rgba(225,248,255,0.9)";
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function checkMissionProgress(nowSec) {
  const mission = currentMission(missions);
  if (missions.finished || plane.crashed) return;

  if (mission.id === "gates") {
    const gate = GATES[missions.gatesCleared];
    if (gate && distanceM(plane.x, plane.y, gate.x, gate.y) < gate.radiusM && Math.abs(plane.altFt - gate.altFt) < 460) {
      missions.gatesCleared += 1;
      missions.score += 250;
      audio.gateChime();
      if (missions.gatesCleared >= GATES.length) {
        missions.needScoop = true;
        advanceMission(missions, nowSec);
        audio.jobDone();
      } else {
        announce(missions, `GATE ${missions.gatesCleared} CLEAR — NEXT GATE`, nowSec);
      }
    }
    return;
  }

  if (mission.id === "fire-a" || mission.id === "fire-b") {
    const fire = mission.id === "fire-a" ? FIRES[0] : FIRES[1];
    missions.needScoop = plane.water < 18;
    if (missions.firesOut.has(fire.id)) {
      missions.needScoop = mission.id === "fire-a";
      advanceMission(missions, nowSec);
      audio.jobDone();
    }
    return;
  }

  if (mission.id === "flare") {
    const near = distanceM(plane.x, plane.y, FLARE.x, FLARE.y) < 620;
    const lowEnough = plane.altFt < groundHeightFt(FLARE.x, FLARE.y) + 620;
    if (near && lowEnough && !missions.flareMarked) {
      missions.flareMarked = true;
      missions.score += 350;
      announce(missions, "HIKER MARKED — CREW ON THE WAY", nowSec);
      audio.jobDone();
      setTimeout(() => {
        if (currentMission(missions).id === "flare") advanceMission(missions, performance.now() / 1000);
      }, 1600);
    }
    return;
  }

  if (mission.id === "strip") {
    const nearStrip = distanceM(plane.x, plane.y, VALLEY.strip.x, VALLEY.strip.y) < 620;
    if (plane.onGround && nearStrip && plane.speedKt < 38 && !missions.landed) {
      missions.landed = true;
      missions.score += Math.round(500 + plane.fuel * 4 + plane.hull * 3);
      advanceMission(missions, nowSec);
      audio.jobDone();
      mode = "ended";
    }
  }
}

function handleDrop(nowSec) {
  const amount = dropWater(plane);
  if (amount <= 0) {
    announce(missions, plane.onGround ? "AIRBORNE FIRST" : "TANK TOO LOW — SCOOP THE LAKE", nowSec);
    return;
  }
  audio.dropWhoosh();
  const headingRad = (plane.headingDeg * Math.PI) / 180;
  const dropX = plane.x + Math.sin(headingRad) * 330;
  const dropY = plane.y + Math.cos(headingRad) * 330;
  spawnWaterCurtain(dropX, dropY, plane.altFt - 90);
  missions.score += 60;
  announce(missions, "WATER AWAY", nowSec);
  for (const fire of FIRES) {
    if (!missions.firesOut.has(fire.id) && distanceM(dropX, dropY, fire.x, fire.y) < 640 && amount > 34) {
      missions.firesOut.add(fire.id);
      missions.score += 650;
      spawnSplash(fire.x, fire.y, groundHeightFt(fire.x, fire.y) + 120);
      announce(missions, `${fire.name.toUpperCase()} IS OUT`, nowSec);
    }
  }
}

function handleFlightEvents(events, nowSec) {
  for (const event of events) {
    if (event === "tank-full") {
      announce(missions, "TANK FULL — CLIMB TO THE FIRE", nowSec);
      audio.gateChime();
    } else if (event === "splashed-down") {
      announce(missions, "ON THE LAKE — SCOOP OR TAKE OFF", nowSec);
      audio.splash();
      spawnSplash(plane.x, plane.y, plane.altFt + 30);
    } else if (event === "touched-down") {
      announce(missions, "TOUCHDOWN — BRAKE WITH B", nowSec);
      audio.thud();
    } else if (event === "crashed") {
      announce(missions, "HARD ARRIVAL", nowSec);
      audio.thud();
      mode = "ended";
    }
  }
}

let previousMs = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - previousMs) / 1000);
  previousMs = nowMs;
  const nowSec = nowMs / 1000;

  input.poll();
  const presses = input.consumePresses();
  if (presses.start && mode === "title") {
    audio.ensureStarted();
    resetRun();
    startedAt = nowSec;
  }
  if (presses.restart && mode !== "title") {
    audio.ensureStarted();
    resetRun();
    startedAt = nowSec;
  }
  if (presses.camera) cameraMode = cameraMode === "chase" ? "cockpit" : "chase";
  if (presses.pause && mode === "flying") mode = "paused";
  else if (presses.pause && mode === "paused") mode = "flying";

  if (mode === "flying") {
    elapsedSec += dt;
    const events = stepFlight(plane, input, dt, nowSec, missions.index);
    handleFlightEvents(events, nowSec);
    if (presses.drop) handleDrop(nowSec);
    checkMissionProgress(nowSec);
    updateParticles(dt);
    audio.update(plane);
    if (plane.stall && nowSec - lastStallBuzz > 0.9) {
      audio.stallBuzz();
      lastStallBuzz = nowSec;
    }
    if (plane.hull <= 0 && !plane.crashed) {
      plane.crashed = true;
      mode = "ended";
    }
  }

  const camera = drawValleyScene(ctx, plane, missions, nowSec);
  drawParticles(camera);
  if (cameraMode === "chase") drawSeaplaneChase(ctx, plane, nowSec);
  else drawCockpitPanel(ctx, plane);
  drawHud(ctx, plane, missions, nowSec, elapsedSec);
  if (mode === "title") drawTitleScreen(ctx, nowSec);
  if (mode === "paused") {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px system-ui, sans-serif";
    ctx.fillText("PAUSED — P TO RESUME", canvas.width / 2, canvas.height * 0.42);
  }
  if (mode === "ended") drawEndScreen(ctx, missions, plane, elapsedSec);

  requestAnimationFrame(frame);
}

const photoScene = new URLSearchParams(window.location.search).get("scene");
if (photoScene) stagePhotoScene(photoScene);
else {
  plane.x = -90;
  plane.y = 620;
  plane.altFt = 1240;
  plane.headingDeg = 10;
  plane.bankDeg = 12;
  plane.water = 35;
}
requestAnimationFrame(frame);
