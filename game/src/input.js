// Keyboard and mouse: mouse sets the line, A/D set the turn, hold-and-release sets weight,
// holding the mouse (or S) while a stone runs is the sweep.
export function createInput(canvas, view) {
  const input = { mouseX: 900, mouseY: 398, holding: false, sweeping: false, keys: new Set() };
  const toView = (event) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - r.left) / r.width * view.w,
      y: (event.clientY - r.top) / r.height * view.h,
    };
  };
  canvas.addEventListener("pointermove", (e) => {
    const p = toView(e); input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener("pointerdown", (e) => {
    const p = toView(e); input.mouseX = p.x; input.mouseY = p.y;
    input.holding = true; input.sweeping = true;
  });
  window.addEventListener("pointerup", () => { input.holding = false; input.sweeping = false; });
  window.addEventListener("keydown", (e) => {
    input.keys.add(e.key.toLowerCase());
    if (e.key === " ") { input.holding = true; e.preventDefault(); }
    if (e.key.toLowerCase() === "s") input.sweeping = true;
  });
  window.addEventListener("keyup", (e) => {
    input.keys.delete(e.key.toLowerCase());
    if (e.key === " ") input.holding = false;
    if (e.key.toLowerCase() === "s") input.sweeping = false;
  });
  return input;
}
export function turnFromKeys(input, current) {
  if (input.keys.has("a") || input.keys.has("arrowleft")) return -1;
  if (input.keys.has("d") || input.keys.has("arrowright")) return 1;
  return current;
}
