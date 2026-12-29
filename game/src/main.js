// Aurora Sheet — match flow: alternate deliveries, hammer, scoring, 8 ends vs the rival skip.
import { VIEW, HOUSE, HACK, HOG_X, TEAMS, ENDS, STONES_PER_END, clamp, seededRandom } from "./config.js";
import { makeStone, stepPhysics, anyMoving, stoneSpeed } from "./physics.js";
import { chooseAiShot, countShot, stonesByDistance } from "./ai.js";
import { drawArena, drawSheet, drawStone, drawBrushTrail, drawAim, drawHud, drawBanner, drawFooter } from "./render.js";
import { createInput, turnFromKeys } from "./input.js";
import { playDelivery, playStoneClick, playSweep, playEndChime } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = VIEW.w; canvas.height = VIEW.h;
const input = createInput(canvas, VIEW);
const params = new URLSearchParams(location.search);
const random = seededRandom(Number(params.get("seed") || 7));

const state = {
  phase: "menu", end: 1, hammer: 0, score: [0, 0], endScores: [],
  stones: [], stonesLeft: [STONES_PER_END, STONES_PER_END],
  turn: 0, delivered: null, aimAngle: 0, spin: 1, power: 0, chargeDir: 1,
  charging: false, wasHolding: false, message: "", banner: null, timer: 0, sweepTick: 0,
};

function startMatch() {
  state.end = 1; state.hammer = 0; state.score = [0, 0]; state.endScores = [];
  startEnd();
}
function startEnd() {
  state.stones = [];
  state.stonesLeft = [STONES_PER_END, STONES_PER_END];
  state.turn = 1 - state.hammer; // hammer throws last
  state.delivered = null; state.power = 0; state.banner = null;
  state.phase = state.turn === 0 ? "aim" : "aiWait";
  state.timer = 0.9;
  state.message = state.turn === 0 ? "Your stone — set the line" : "Rivals to throw";
}
function deliver(team, angle, speed, spin, call) {
  const stone = makeStone(team, HACK.x, HACK.y);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin; stone.moving = true;
  state.stones.push(stone);
  state.stonesLeft[team]--;
  state.delivered = stone;
  state.phase = "sliding";
  state.message = call || (team === 0 ? "Stone away — sweep with mouse / S" : "Rival stone running");
  playDelivery();
}
function finishDelivery() {
  const stone = state.delivered;
  if (stone && !stone.out && stone.x < HOG_X) {
    stone.out = true;
    state.message = "Hogged! Stone removed — it never crossed the hog line";
  }
  state.delivered = null;
  if (state.stonesLeft[0] === 0 && state.stonesLeft[1] === 0) return finishEnd();
  state.turn = state.stonesLeft[1 - state.turn] > 0 ? 1 - state.turn : state.turn;
  state.power = 0;
  if (state.turn === 0) { state.phase = "aim"; state.message = "Your stone — set the line"; }
  else { state.phase = "aiWait"; state.timer = 0.8; state.message = "Rivals to throw"; }
}
function finishEnd() {
  const shot = countShot(state.stones);
  const gained = [0, 0];
  if (shot.team >= 0) gained[shot.team] = shot.count;
  state.endScores[state.end - 1] = gained;
  state.score[0] += gained[0]; state.score[1] += gained[1];
  if (shot.team >= 0) state.hammer = 1 - shot.team; // blank end: hammer stays
  playEndChime(shot.team === 0);
  const title = shot.team === -1 ? "BLANK END"
    : `${TEAMS[shot.team].name} SCORE ${shot.count}`;
  if (state.end >= ENDS) {
    state.phase = "matchEnd";
    state.banner = {
      title: state.score[0] === state.score[1] ? "MATCH TIED"
        : state.score[0] > state.score[1] ? "YOU WIN THE FINAL" : "RIVALS TAKE THE FINAL",
      sub: `Final score ${state.score[0]} — ${state.score[1]} · Press Enter to play again`,
    };
  } else {
    state.phase = "endSummary";
    state.banner = { title, sub: `End ${state.end} done · Score ${state.score[0]} — ${state.score[1]} · Hammer to ${TEAMS[state.hammer].name} · Enter for end ${state.end + 1}` };
  }
}
function update(dt) {
  state.spin = turnFromKeys(input, state.spin);
  if (state.phase === "aim") {
    state.aimAngle = clamp(Math.atan2(input.mouseY - HACK.y, Math.max(input.mouseX - HACK.x, 60)), -0.24, 0.24);
    if (input.holding) {
      state.charging = true;
      state.power += state.chargeDir * dt * 0.85;
      if (state.power >= 1) { state.power = 1; state.chargeDir = -1; }
      if (state.power <= 0) { state.power = 0; state.chargeDir = 1; }
    } else if (state.charging) {
      state.charging = false;
      const speed = 150 + state.power * 320;
      const call = state.power > 0.72 ? "TAKE-OUT WEIGHT!" : state.power < 0.42 ? "DRAW WEIGHT" : "HIT AND ROLL WEIGHT";
      deliver(0, state.aimAngle, speed, state.spin, call);
      state.power = 0; state.chargeDir = 1;
    }
  } else if (state.phase === "aiWait") {
    state.timer -= dt;
    if (state.timer <= 0) {
      const shot = chooseAiShot(state.stones, state.stonesLeft[1], random);
      deliver(1, shot.angle, shot.speed, shot.spin, `Rival call: ${shot.call}`);
    }
  } else if (state.phase === "sliding") {
    const sweeping = input.sweeping && state.delivered && state.delivered.team === 0;
    const before = state.stones.map((s) => stoneSpeed(s));
    stepPhysics(state.stones, dt, sweeping, state.delivered);
    state.stones.forEach((s, i) => {
      if (before[i] < 30 && stoneSpeed(s) >= 30) playStoneClick(clamp(stoneSpeed(s) / 300, 0, 1));
    });
    if (state.delivered && !state.delivered.out) {
      const s = state.delivered;
      if (sweeping || state.shotScene) {
        s.trail.push({ x: s.x + 14, y: s.y });
        if (s.trail.length > 90) s.trail.shift();
        state.sweepTick += dt;
        if (state.sweepTick > 0.28) { state.sweepTick = 0; playSweep(); }
      }
    }
    if (!anyMoving(state.stones)) finishDelivery();
  }
  if (input.keys.has("enter")) {
    input.keys.delete("enter");
    if (state.phase === "menu" || state.phase === "matchEnd") startMatch();
    else if (state.phase === "endSummary") { state.end++; startEnd(); }
  }
  if (state.phase === "menu" && input.holding && !state.wasHolding) startMatch();
  state.wasHolding = input.holding;
}
function draw() {
  drawArena(ctx);
  drawSheet(ctx);
  const shot = stonesByDistance(state.stones)[0];
  for (const s of state.stones) drawBrushTrail(ctx, s);
  for (const s of state.stones) drawStone(ctx, s, shot && shot.s === s && !s.out);
  if (state.phase === "aim") drawAim(ctx, state.aimAngle, state.power, state.spin, state.charging);
  drawHud(ctx, state);
  if (state.phase === "menu") {
    drawBanner(ctx, "AURORA SHEET", "Championship curling · 8 ends vs the rival skip · Click or Enter to play");
    drawFooter(ctx, "Mouse sets the line · A/D turn · hold & release for weight · hold mouse / S to sweep");
  } else if (state.banner) {
    drawBanner(ctx, state.banner.title, state.banner.sub);
    drawFooter(ctx, state.message);
  } else {
    drawFooter(ctx, `${state.message}   ·   Turn: ${state.spin > 0 ? "in-turn ↷ (D)" : "out-turn ↶ (A)"}   ·   Sweep bends and extends the stone`);
  }
}

// Deterministic screenshot scenes: real game state, rendered by the game's own code.
function shotScene(name) {
  state.shotScene = true;
  state.end = 5; state.hammer = 0; state.score = [4, 3];
  state.endScores = [[2, 0], [0, 1], [1, 0], [1, 2]];
  state.stonesLeft = [1, 2];
  const place = (team, x, y, angle) => {
    const s = makeStone(team, x, y); s.angle = angle; state.stones.push(s); return s;
  };
  place(1, HOUSE.x - 208, HOUSE.y - 64, 0.5);          // rival guard
  place(0, HOUSE.x - 168, HOUSE.y + 88, -0.4);        // your guard
  place(1, HOUSE.x + 62, HOUSE.y - 74, 0.9);
  place(0, HOUSE.x - 34, HOUSE.y + 30, 0.2);
  place(1, HOUSE.x + 96, HOUSE.y + 52, -0.8);
  place(0, HOUSE.x + 18, HOUSE.y - 12, 0.65);         // shot stone, gold dashed ring
  if (name === "sweep") {
    state.end = 7; state.hammer = 1; state.score = [6, 6];
    state.endScores = [[2, 0], [0, 1], [1, 0], [1, 2], [2, 0], [0, 3]];
    state.stonesLeft = [2, 1];
    const running = place(1, 842, 322, -0.3);
    running.moving = true; running.vx = 210; running.vy = 30; running.spin = -1;
    for (let i = 0; i < 42; i++) {
      const t = i / 41;
      running.trail.push({ x: 596 + t * 260, y: 282 + t * 40 + Math.sin(t * 9) * 5 });
    }
    state.delivered = running; state.phase = "sliding";
    state.message = "Rival take-out running — shot stone in danger";
  } else if (name === "cover") {
    const running = place(0, 688, 470, 0.35);
    running.moving = true; running.vx = 190; running.vy = -26; running.spin = 1;
    for (let i = 0; i < 42; i++) {
      const t = i / 41;
      running.trail.push({ x: 470 + t * 232, y: 512 - t * 42 + Math.sin(t * 9) * 5 });
    }
    state.delivered = running; state.phase = "sliding";
    state.message = "Sweep! Brush trail bends the draw toward the button";
  } else if (name === "aim") {
    state.phase = "aim"; state.aimAngle = -0.045; state.power = 0.58; state.charging = true;
    state.message = "Your stone — set the line, hold for weight";
  } else if (name === "end") {
    state.phase = "endSummary"; state.stonesLeft = [0, 0];
    state.banner = { title: "YOU SCORE 2", sub: "End 5 done · Score 6 — 3 · Hammer to RIVALS · Enter for end 6" };
    state.score = [6, 3]; state.endScores[4] = [2, 0];
    state.message = "Shot stone counted — two reds inside the blue";
  }
  draw();
}
const shot = params.get("shot");
if (shot) {
  shotScene(shot);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = clamp((now - last) / 1000, 0, 1 / 30);
    last = now;
    // Fixed substeps keep collisions stable at take-out weight.
    const steps = 3;
    for (let i = 0; i < steps; i++) update(dt / steps);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
document.getElementById("status").textContent =
  "Aurora Sheet curling: mouse sets the line, A and D set the turn, hold and release for weight, hold mouse or S to sweep.";

