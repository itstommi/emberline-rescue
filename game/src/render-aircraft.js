// The bomber herself, seen from the chase camera: a high-wing
// twin-float seaplane in rescue red and cream, belly tank, spinning
// prop disc, nav lights and spray when she scoops. The cockpit view
// swaps her for a panel of lit gauges and the nose over the valley.

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSeaplaneChase(ctx, plane, timeSec) {
  const { width, height } = ctx.canvas;
  const cx = width / 2;
  const cy = height * 0.66 - plane.pitchDeg * 3.2 + Math.sin(timeSec * 2.1) * 3;
  const bankRad = (plane.bankDeg * Math.PI) / 180;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bankRad * 0.82);
  const s = Math.min(width, height) / 720;

  // Soft shadow of the airframe on the haze below her.
  ctx.fillStyle = "rgba(20,40,50,0.18)";
  ctx.beginPath();
  ctx.ellipse(0, 128 * s, 250 * s, 30 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Twin floats on struts — she lands on water as happily as on dirt.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = "#22303c";
    ctx.lineWidth = 10 * s;
    ctx.beginPath();
    ctx.moveTo(side * 48 * s, 30 * s);
    ctx.lineTo(side * 98 * s, 100 * s);
    ctx.moveTo(side * 18 * s, 62 * s);
    ctx.lineTo(side * 98 * s, 100 * s);
    ctx.moveTo(side * 150 * s, 18 * s);
    ctx.lineTo(side * 112 * s, 100 * s);
    ctx.stroke();
    const floatGrad = ctx.createLinearGradient(0, 92 * s, 0, 132 * s);
    floatGrad.addColorStop(0, "#f4ead2");
    floatGrad.addColorStop(0.55, "#d94f30");
    floatGrad.addColorStop(1, "#a93420");
    ctx.fillStyle = floatGrad;
    ctx.beginPath();
    ctx.moveTo(side * 40 * s, 112 * s);
    ctx.quadraticCurveTo(side * 108 * s, 92 * s, side * 196 * s, 104 * s);
    ctx.quadraticCurveTo(side * 214 * s, 116 * s, side * 188 * s, 126 * s);
    ctx.quadraticCurveTo(side * 100 * s, 136 * s, side * 44 * s, 126 * s);
    ctx.closePath();
    ctx.fill();
  }

  // Main wing, high and straight, red tips with nav lights.
  const wingGrad = ctx.createLinearGradient(-330 * s, 0, 330 * s, 0);
  wingGrad.addColorStop(0, "#c93a24");
  wingGrad.addColorStop(0.14, "#f4ead2");
  wingGrad.addColorStop(0.5, "#fdf6e3");
  wingGrad.addColorStop(0.86, "#f4ead2");
  wingGrad.addColorStop(1, "#c93a24");
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-332 * s, -6 * s);
  ctx.quadraticCurveTo(-180 * s, -34 * s, -46 * s, -30 * s);
  ctx.lineTo(46 * s, -30 * s);
  ctx.quadraticCurveTo(180 * s, -34 * s, 332 * s, -6 * s);
  ctx.quadraticCurveTo(336 * s, 12 * s, 300 * s, 16 * s);
  ctx.quadraticCurveTo(150 * s, 6 * s, 46 * s, 10 * s);
  ctx.lineTo(-46 * s, 10 * s);
  ctx.quadraticCurveTo(-150 * s, 6 * s, -300 * s, 16 * s);
  ctx.quadraticCurveTo(-336 * s, 12 * s, -332 * s, -6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,50,30,0.35)";
  ctx.lineWidth = 2 * s;
  ctx.stroke();

  ctx.fillStyle = "#e23b2e";
  ctx.beginPath();
  ctx.arc(-330 * s, 4 * s, 7 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2ee66b";
  ctx.beginPath();
  ctx.arc(330 * s, 4 * s, 7 * s, 0, Math.PI * 2);
  ctx.fill();
  if (Math.sin(timeSec * 5.2) > 0.55) {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath();
    ctx.arc(0, -118 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fuselage from behind: cream spine, red cheatline, glass canopy.
  const bodyGrad = ctx.createLinearGradient(-58 * s, 0, 58 * s, 0);
  bodyGrad.addColorStop(0, "#c8b995");
  bodyGrad.addColorStop(0.32, "#fdf6e3");
  bodyGrad.addColorStop(0.55, "#fffaf0");
  bodyGrad.addColorStop(1, "#c8b995");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-54 * s, 62 * s);
  ctx.quadraticCurveTo(-62 * s, -30 * s, -34 * s, -86 * s);
  ctx.quadraticCurveTo(0, -112 * s, 34 * s, -86 * s);
  ctx.quadraticCurveTo(62 * s, -30 * s, 54 * s, 62 * s);
  ctx.quadraticCurveTo(30 * s, 88 * s, 0, 88 * s);
  ctx.quadraticCurveTo(-30 * s, 88 * s, -54 * s, 62 * s);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#d94f30";
  ctx.beginPath();
  ctx.moveTo(-56 * s, 34 * s);
  ctx.quadraticCurveTo(0, 52 * s, 56 * s, 34 * s);
  ctx.lineTo(52 * s, 60 * s);
  ctx.quadraticCurveTo(0, 80 * s, -52 * s, 60 * s);
  ctx.closePath();
  ctx.fill();

  const glassGrad = ctx.createLinearGradient(0, -104 * s, 0, -34 * s);
  glassGrad.addColorStop(0, "#bfe6f2");
  glassGrad.addColorStop(0.6, "#5d93ad");
  glassGrad.addColorStop(1, "#33566b");
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.moveTo(-30 * s, -38 * s);
  ctx.quadraticCurveTo(-30 * s, -88 * s, 0, -100 * s);
  ctx.quadraticCurveTo(30 * s, -88 * s, 30 * s, -38 * s);
  ctx.quadraticCurveTo(0, -26 * s, -30 * s, -38 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(-16 * s, -88 * s);
  ctx.quadraticCurveTo(-8 * s, -58 * s, -12 * s, -40 * s);
  ctx.stroke();

  // Belly water tank with its fill stripe — the whole point of her.
  ctx.fillStyle = "#274b5c";
  roundedRect(ctx, -34 * s, 74 * s, 68 * s, 34 * s, 12 * s);
  ctx.fill();
  ctx.fillStyle = "#57b8d6";
  const fillW = 60 * s * (plane.water / 100);
  if (fillW > 2) {
    roundedRect(ctx, -30 * s, 88 * s, fillW, 14 * s, 6 * s);
    ctx.fill();
  }
  ctx.fillStyle = "#eaf6fa";
  ctx.font = `800 ${15 * s}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("WATER", 0, 86 * s);

  // Tailplane and tall red fin with the ember stripe.
  ctx.fillStyle = "#f4ead2";
  ctx.beginPath();
  ctx.moveTo(-128 * s, 66 * s);
  ctx.quadraticCurveTo(0, 48 * s, 128 * s, 66 * s);
  ctx.quadraticCurveTo(126 * s, 82 * s, 96 * s, 82 * s);
  ctx.quadraticCurveTo(0, 68 * s, -96 * s, 82 * s);
  ctx.quadraticCurveTo(-126 * s, 82 * s, -128 * s, 66 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#d94f30";
  ctx.beginPath();
  ctx.moveTo(-9 * s, 66 * s);
  ctx.quadraticCurveTo(-14 * s, -6 * s, 2 * s, -52 * s);
  ctx.quadraticCurveTo(18 * s, -46 * s, 16 * s, 66 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffb703";
  ctx.beginPath();
  ctx.moveTo(-6 * s, 8 * s);
  ctx.quadraticCurveTo(4 * s, -22 * s, 12 * s, -34 * s);
  ctx.quadraticCurveTo(10 * s, -2 * s, 8 * s, 22 * s);
  ctx.quadraticCurveTo(0, 18 * s, -6 * s, 8 * s);
  ctx.closePath();
  ctx.fill();

  // Propeller disc ahead of the nose, blurred by speed.
  ctx.save();
  ctx.translate(0, -96 * s);
  ctx.scale(1, 0.34);
  ctx.fillStyle = `rgba(240,248,250,${0.1 + plane.throttle * 0.14})`;
  ctx.beginPath();
  ctx.arc(0, 0, 118 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(60,70,80,${0.25 + plane.throttle * 0.3})`;
  ctx.lineWidth = 5 * s;
  for (let i = 0; i < 3; i++) {
    const angle = timeSec * (14 + plane.throttle * 30) + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 18 * s, Math.sin(angle) * 18 * s);
    ctx.lineTo(Math.cos(angle) * 112 * s, Math.sin(angle) * 112 * s);
    ctx.stroke();
  }
  ctx.restore();

  if (plane.scooping) {
    ctx.fillStyle = "rgba(210,240,250,0.85)";
    for (let i = 0; i < 26; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spread = ((i * 37) % 90) + Math.sin(timeSec * 17 + i) * 12;
      ctx.beginPath();
      ctx.arc(side * (120 + spread) * s, (104 + ((i * 23) % 44)) * s, (3 + (i % 4)) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function gaugeDial(ctx, x, y, radius, label, valueText, fraction, color) {
  ctx.fillStyle = "#16212b";
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8fb6c9";
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const angle = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = "rgba(230,244,250,0.8)";
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * radius * 0.78, y + Math.sin(angle) * radius * 0.78);
    ctx.lineTo(x + Math.cos(angle) * radius * 0.92, y + Math.sin(angle) * radius * 0.92);
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(needle) * radius * 0.72, y + Math.sin(needle) * radius * 0.72);
  ctx.stroke();
  ctx.fillStyle = "#eaf6fa";
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + radius * 0.52);
  ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillText(valueText, x, y + radius * 0.82);
}

export function drawCockpitPanel(ctx, plane) {
  const { width, height } = ctx.canvas;
  const panelY = height * 0.74;
  ctx.fillStyle = "#22303c";
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, panelY + 46);
  ctx.quadraticCurveTo(width / 2, panelY - 54, width, panelY + 46);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#101820";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(width * 0.06, panelY + 30);
  ctx.lineTo(width * 0.3, height * 0.1);
  ctx.moveTo(width * 0.94, panelY + 30);
  ctx.lineTo(width * 0.7, height * 0.1);
  ctx.stroke();

  ctx.fillStyle = "#d94f30";
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, panelY + 8);
  ctx.quadraticCurveTo(width / 2, panelY - 66, width / 2 + 120, panelY + 8);
  ctx.quadraticCurveTo(width / 2, panelY + 30, width / 2 - 120, panelY + 8);
  ctx.closePath();
  ctx.fill();

  gaugeDial(ctx, width * 0.3, height * 0.9, 62, "SPEED KT", String(Math.round(plane.speedKt)), plane.speedKt / 180, "#57b8d6");
  gaugeDial(ctx, width * 0.5, height * 0.885, 68, "ALT FT", String(Math.round(plane.altFt)), plane.altFt / 4000, "#ffb703");
  gaugeDial(ctx, width * 0.7, height * 0.9, 62, "HEADING", `${String(Math.round(plane.headingDeg)).padStart(3, "0")}°`, plane.headingDeg / 360, "#8be08b");

  ctx.fillStyle = "#101820";
  roundedRect(ctx, width * 0.82, height * 0.82, 26, 110, 10);
  ctx.fill();
  ctx.fillStyle = "#ffb703";
  const leverY = height * 0.82 + 100 - plane.throttle * 92;
  roundedRect(ctx, width * 0.82 - 12, leverY, 50, 22, 9);
  ctx.fill();
  ctx.fillStyle = "#eaf6fa";
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("THROTTLE", width * 0.82 + 13, height * 0.82 + 132);
}
