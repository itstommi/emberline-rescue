// A forgiving-but-honest flight model for a loaded water-bomber:
// throttle buys speed, pitch trades speed for height, bank turns the
// heading, a full water tank makes her sluggish, and slow flight stalls.

import { groundHeightFt, surfaceKind, windAt } from "./world-valley.js";

export function createPlane() {
  return {
    x: 0,
    y: -400,
    altFt: 1250,
    headingDeg: 8,
    speedKt: 118,
    pitchDeg: 2,
    bankDeg: 0,
    throttle: 0.72,
    verticalFpm: 0,
    fuel: 86,
    hull: 100,
    water: 0,
    onGround: false,
    crashed: false,
    stall: false,
    scooping: false,
  };
}

export function stepFlight(plane, input, dt, timeSec, missionIndex) {
  if (plane.crashed) return [];

  const events = [];
  const loadFactor = 1 + plane.water / 260;

  if (input.throttleUp) plane.throttle = Math.min(1, plane.throttle + dt * 0.55);
  if (input.throttleDown) plane.throttle = Math.max(0, plane.throttle - dt * 0.55);
  if (input.brake && plane.onGround) plane.speedKt = Math.max(0, plane.speedKt - dt * 46);

  const pitchTarget = input.pitch * 13;
  plane.pitchDeg += (pitchTarget - plane.pitchDeg) * Math.min(1, dt * 2.6);
  const bankTarget = input.bank * 42;
  plane.bankDeg += (bankTarget - plane.bankDeg) * Math.min(1, dt * 2.2);

  const wind = windAt(timeSec, missionIndex);
  const gustRoll = Math.sin(timeSec * 2.3) * wind.knots * 0.14;
  const effectiveBank = plane.bankDeg + (plane.onGround ? 0 : gustRoll);

  if (!plane.onGround && plane.speedKt > 30) {
    const turnRate = (effectiveBank / loadFactor) * 0.34 * (110 / Math.max(70, plane.speedKt));
    plane.headingDeg = (plane.headingDeg + turnRate * dt + 360) % 360;
  }

  const thrustSpeed = 42 + plane.throttle * 128;
  const pitchDrag = plane.pitchDeg * 2.1 * loadFactor;
  const targetSpeed = thrustSpeed - pitchDrag - plane.water * 0.08;
  plane.speedKt += (targetSpeed - plane.speedKt) * Math.min(1, dt * (plane.onGround ? 0.5 : 0.34));
  plane.speedKt = Math.max(0, Math.min(185, plane.speedKt));

  plane.stall = !plane.onGround && plane.speedKt < 64;
  let climbFpm = (plane.pitchDeg * plane.speedKt * 4.6) / loadFactor;
  if (plane.stall) climbFpm -= (64 - plane.speedKt) * 42;
  if (plane.throttle < 0.25 && !plane.onGround) climbFpm -= 260;
  plane.verticalFpm += (climbFpm - plane.verticalFpm) * Math.min(1, dt * 1.8);
  plane.altFt += (plane.verticalFpm / 60) * dt;

  const speedMs = plane.speedKt * 0.5144;
  const headingRad = (plane.headingDeg * Math.PI) / 180;
  const windRad = (wind.fromDeg * Math.PI) / 180;
  const drift = plane.onGround ? 0 : wind.knots * 0.5144 * 0.35;
  plane.x += (Math.sin(headingRad) * speedMs - Math.sin(windRad) * drift) * dt;
  plane.y += (Math.cos(headingRad) * speedMs - Math.cos(windRad) * drift) * dt;

  plane.fuel = Math.max(0, plane.fuel - dt * (0.22 + plane.throttle * 0.85));
  if (plane.fuel <= 0) plane.throttle = Math.max(0, plane.throttle - dt * 0.4);

  const groundFt = groundHeightFt(plane.x, plane.y);
  const surface = surfaceKind(plane.x, plane.y);
  plane.scooping =
    surface === "lake" &&
    plane.altFt < groundFt + 150 &&
    plane.speedKt > 68 &&
    plane.speedKt < 118 &&
    plane.water < 100;
  if (plane.scooping) {
    plane.water = Math.min(100, plane.water + dt * 26);
    plane.speedKt = Math.max(58, plane.speedKt - dt * 7);
    if (plane.water >= 100) events.push("tank-full");
  }

  if (plane.altFt <= groundFt + 6) {
    const gentle = plane.verticalFpm > -620;
    const aligned = Math.abs(((plane.headingDeg - 40 + 540) % 360) - 180) > 150 || surface !== "strip";
    if ((surface === "lake" || surface === "strip") && gentle && plane.speedKt < 112 && aligned) {
      if (!plane.onGround && plane.speedKt > 40) events.push(surface === "lake" ? "splashed-down" : "touched-down");
      plane.onGround = true;
      plane.altFt = groundFt + 6;
      plane.verticalFpm = 0;
      if (plane.pitchDeg > 4 && plane.speedKt > 74) plane.altFt = groundFt + 26;
    } else if (plane.speedKt > 34) {
      plane.crashed = true;
      plane.hull = Math.max(0, plane.hull - 68);
      plane.altFt = groundFt + 6;
      events.push("crashed");
    } else {
      plane.onGround = true;
      plane.altFt = groundFt + 6;
    }
  } else if (plane.altFt > groundFt + 60) {
    plane.onGround = false;
  }

  if (!plane.onGround && plane.altFt < groundFt + 90 && surface === "forest" && plane.speedKt > 90) {
    plane.hull = Math.max(0, plane.hull - dt * 2.2);
  }

  return events;
}

export function dropWater(plane) {
  if (plane.water < 18 || plane.onGround) return 0;
  const amount = plane.water;
  plane.water = 0;
  plane.speedKt = Math.min(175, plane.speedKt + 5);
  return amount;
}
