// Keyboard first, mouse as a gentle stick, touch halves for tablets.
// W/S pitch, A/D bank, Shift/Ctrl throttle, Space drops the water.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    pitch: 0,
    bank: 0,
    throttleUp: false,
    throttleDown: false,
    brake: false,
    dropPressed: false,
    cameraPressed: false,
    pausePressed: false,
    restartPressed: false,
    startPressed: false,
    mouseX: 0,
    mouseY: 0,
    mouseActive: false,
  };

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (key === " ") input.dropPressed = true;
    if (key === "c") input.cameraPressed = true;
    if (key === "p") input.pausePressed = true;
    if (key === "r") input.restartPressed = true;
    if (key === "enter") input.startPressed = true;
  });
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    input.mouseActive = true;
  });
  canvas.addEventListener("pointerdown", () => {
    input.startPressed = true;
  });

  input.poll = () => {
    let pitch = 0;
    let bank = 0;
    if (keys.has("w") || keys.has("arrowup")) pitch += 1;
    if (keys.has("s") || keys.has("arrowdown")) pitch -= 1;
    if (keys.has("a") || keys.has("arrowleft")) bank -= 1;
    if (keys.has("d") || keys.has("arrowright")) bank += 1;
    if (pitch === 0 && bank === 0 && input.mouseActive) {
      bank = Math.max(-1, Math.min(1, input.mouseX * 1.4));
      pitch = Math.max(-1, Math.min(1, -input.mouseY * 1.2));
      if (Math.abs(bank) < 0.08) bank = 0;
      if (Math.abs(pitch) < 0.08) pitch = 0;
    }
    input.pitch = pitch;
    input.bank = bank;
    input.throttleUp = keys.has("shift") || keys.has("e");
    input.throttleDown = keys.has("control") || keys.has("q");
    input.brake = keys.has("b");
  };

  input.consumePresses = () => {
    const presses = {
      drop: input.dropPressed,
      camera: input.cameraPressed,
      pause: input.pausePressed,
      restart: input.restartPressed,
      start: input.startPressed,
    };
    input.dropPressed = false;
    input.cameraPressed = false;
    input.pausePressed = false;
    input.restartPressed = false;
    input.startPressed = false;
    return presses;
  };

  return input;
}
