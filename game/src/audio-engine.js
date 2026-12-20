// Every sound is synthesised live: a radial engine that follows the
// throttle, wind over the canopy, the scoop roar, the drop whoosh and
// a soft two-note chime when a job is done. No audio files, no network.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;

  function ensureStarted() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();

    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();

    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 900;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    windSource.connect(windFilter).connect(windGain).connect(ctx.destination);
    windSource.start();
  }

  function update(plane) {
    if (!ctx || !engineOsc) return;
    const rpm = 52 + plane.throttle * 88;
    engineOsc.frequency.setTargetAtTime(rpm, ctx.currentTime, 0.08);
    engineGain.gain.setTargetAtTime(plane.crashed ? 0 : 0.035 + plane.throttle * 0.05, ctx.currentTime, 0.1);
    windGain.gain.setTargetAtTime(Math.min(0.09, plane.speedKt / 2200), ctx.currentTime, 0.15);
  }

  function blip(freqA, freqB, seconds, gainValue) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freqA, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freqB, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds + 0.02);
  }

  return {
    ensureStarted,
    update,
    jobDone: () => {
      blip(660, 660, 0.16, 0.08);
      setTimeout(() => blip(880, 880, 0.22, 0.08), 140);
    },
    gateChime: () => blip(990, 1320, 0.18, 0.07),
    dropWhoosh: () => blip(520, 140, 0.55, 0.1),
    splash: () => blip(300, 90, 0.4, 0.09),
    thud: () => blip(110, 45, 0.5, 0.16),
    stallBuzz: () => blip(220, 196, 0.22, 0.05),
  };
}
