// Five jobs, five different kinds of flying: thread the canyon gates,
// scoop Mirror Lake and knock down two fire lines, make a low flare
// pass for the hiker, then put her on the short ridge strip in a
// crosswind. Each job names its target so the HUD can point at it.

import { FIRES, FLARE, GATES, VALLEY } from "./world-valley.js";

export const MISSIONS = [
  {
    id: "gates",
    title: "JOB 1 · CANYON GATES",
    brief: "Thread all 3 smoke gates over the pine valley",
    target: () => GATES[0],
  },
  {
    id: "fire-a",
    title: "JOB 2 · EAST FIRE",
    brief: "Scoop Mirror Lake, drop on East Fire",
    target: () => FIRES[0],
  },
  {
    id: "fire-b",
    title: "JOB 3 · WEST FIRE",
    brief: "Refill on the lake and drown the West Fire",
    target: () => FIRES[1],
  },
  {
    id: "flare",
    title: "JOB 4 · HIKER FLARE",
    brief: "Low pass by the lookout cabin — mark the hiker",
    target: () => FLARE,
  },
  {
    id: "strip",
    title: "JOB 5 · RIDGE STRIP",
    brief: "Land Ridge Strip 040° — crosswind!",
    target: () => VALLEY.strip,
  },
];

export function createMissionState() {
  return {
    index: 0,
    gatesCleared: 0,
    firesOut: new Set(),
    flareMarked: false,
    landed: false,
    score: 0,
    banner: "",
    bannerUntil: 0,
    finished: false,
  };
}

export function currentMission(state) {
  return MISSIONS[Math.min(state.index, MISSIONS.length - 1)];
}

export function missionTarget(state) {
  const mission = currentMission(state);
  if (mission.id === "gates") return GATES[Math.min(state.gatesCleared, GATES.length - 1)];
  if ((mission.id === "fire-a" || mission.id === "fire-b") && state.needScoop) return VALLEY.lake;
  return mission.target();
}

export function announce(state, text, nowSec) {
  state.banner = text;
  state.bannerUntil = nowSec + 2.6;
}

export function advanceMission(state, nowSec) {
  state.score += 400;
  if (state.index >= MISSIONS.length - 1) {
    state.finished = true;
    announce(state, "VALLEY SAVED — ALL JOBS DONE", nowSec);
    return;
  }
  state.index += 1;
  announce(state, currentMission(state).title, nowSec);
}
