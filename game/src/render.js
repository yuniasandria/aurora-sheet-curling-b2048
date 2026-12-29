// Top-down broadcast rendering: pebbled sheet, house rings, glossy stones, brush trail, HUD.
import { VIEW, SHEET, HOUSE, HACK, HOG_X, STONE_R, TEAMS, ICE, ENDS, seededRandom } from "./config.js";
let pebblePattern = null;
function makePebble(ctx) {
  const c = document.createElement("canvas"); c.width = c.height = 140;
  const g = c.getContext("2d"), rnd = seededRandom(20261229);
  g.fillStyle = "#e8f4fa"; g.fillRect(0, 0, 140, 140);
  for (let i = 0; i < 900; i++) {
    const v = 205 + Math.floor(rnd() * 50);
    g.fillStyle = `rgba(${v - 40},${v},${v + 8},${0.25 + rnd() * 0.4})`;
    g.beginPath(); g.arc(rnd() * 140, rnd() * 140, 0.6 + rnd() * 1.7, 0, 7); g.fill();
  }
  return ctx.createPattern(c, "repeat");
}
export function drawArena(ctx) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, "#071c2b"); bg.addColorStop(0.55, ICE.deep); bg.addColorStop(1, "#05141f");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Crowd glow dots in the dark stands.
  const rnd = seededRandom(77);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(150,200,230,${0.05 + rnd() * 0.16})`;
    ctx.beginPath(); ctx.arc(rnd() * VIEW.w, rnd() < 0.5 ? rnd() * 118 : 676 + rnd() * 112, 1.6, 0, 7); ctx.fill();
  }
  // Boards around the sheet with club lettering.
  ctx.fillStyle = ICE.board;
  roundRect(ctx, SHEET.x - 22, SHEET.y - 22, SHEET.w + 44, SHEET.h + 44, 18); ctx.fill();
  ctx.strokeStyle = ICE.gold; ctx.lineWidth = 3;
  roundRect(ctx, SHEET.x - 22, SHEET.y - 22, SHEET.w + 44, SHEET.h + 44, 18); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "700 17px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("A U R O R A   I C E   C L U B", 330, SHEET.y - 6);
  ctx.fillText("N O R T H M A R K", 950, SHEET.y - 6);
  ctx.fillText("S H E E T   1   ·   C H A M P I O N S H I P   F I N A L", 640, SHEET.y + SHEET.h + 17);
}
export function drawSheet(ctx) {
  if (!pebblePattern) pebblePattern = makePebble(ctx);
  const ice = ctx.createLinearGradient(SHEET.x, 0, SHEET.x + SHEET.w, 0);
  ice.addColorStop(0, ICE.sheetTop); ice.addColorStop(1, ICE.sheetBottom);
  ctx.fillStyle = ice; ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  ctx.fillStyle = pebblePattern; ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  // Centre line and tee line.
  ctx.strokeStyle = "rgba(90,150,180,0.55)"; ctx.lineWidth = 2;
  line(ctx, SHEET.x, HOUSE.y, SHEET.x + SHEET.w, HOUSE.y);
  line(ctx, HOUSE.x, SHEET.y + 8, HOUSE.x, SHEET.y + SHEET.h - 8);
  // Hog lines.
  ctx.strokeStyle = "rgba(215,38,61,0.75)"; ctx.lineWidth = 5;
  line(ctx, HOG_X, SHEET.y, HOG_X, SHEET.y + SHEET.h);
  line(ctx, 330, SHEET.y, 330, SHEET.y + SHEET.h);
  ctx.fillStyle = "rgba(143,18,36,0.8)"; ctx.font = "700 13px Arial"; ctx.textAlign = "center";
  ctx.fillText("HOG LINE", HOG_X, SHEET.y + 20);
  drawHouse(ctx);
  drawHack(ctx);
}

function drawHouse(ctx) {
  const fills = [ICE.ringBlue, "#ffffff", ICE.ringRed, "#ffffff"];
  HOUSE.rings.forEach((r, i) => {
    ctx.fillStyle = fills[i];
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(20,60,90,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
  });
  ctx.fillStyle = ICE.gold;
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 7, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(20,60,90,0.75)"; ctx.font = "700 12px Arial"; ctx.textAlign = "center";
  ctx.fillText("BUTTON", HOUSE.x, HOUSE.y - HOUSE.rings[0] - 8);
}

function drawHack(ctx) {
  ctx.fillStyle = "#23404f";
  roundRect(ctx, HACK.x - 34, HACK.y - 30, 16, 60, 5); ctx.fill();
  ctx.fillStyle = "rgba(20,60,90,0.75)"; ctx.font = "700 12px Arial"; ctx.textAlign = "center";
  ctx.fillText("HACK", HACK.x - 26, HACK.y - 40);
}
export function drawBrushTrail(ctx, stone) {
  if (!stone || stone.trail.length < 2) return;
  ctx.lineCap = "round";
  for (let i = 1; i < stone.trail.length; i++) {
    const a = stone.trail[i - 1], b = stone.trail[i];
    const fade = i / stone.trail.length;
    ctx.strokeStyle = `rgba(255,255,255,${0.30 + fade * 0.65})`;
    ctx.lineWidth = 12 + fade * 22;
    line(ctx, a.x, a.y, b.x, b.y);
    ctx.strokeStyle = `rgba(190,225,245,${fade * 0.5})`;
    ctx.lineWidth = 2;
    line(ctx, a.x - 7, a.y, b.x - 7, b.y);
    line(ctx, a.x + 7, a.y, b.x + 7, b.y);
  }
  // The brush itself, sweeping just ahead of the stone.
  const head = stone.trail[stone.trail.length - 1];
  ctx.save(); ctx.translate(head.x + 26, head.y); ctx.rotate(Math.sin(head.x * 0.09) * 0.5);
  ctx.fillStyle = ICE.gold; roundRect(ctx, -6, -26, 13, 52, 5); ctx.fill();
  ctx.strokeStyle = "#7a4d12"; ctx.lineWidth = 4; line(ctx, 0, 0, 44, -58);
  ctx.restore();
}
export function drawStone(ctx, s, isShot) {
  if (s.out) return;
  const team = TEAMS[s.team];
  ctx.fillStyle = "rgba(15,45,70,0.30)";
  ctx.beginPath(); ctx.ellipse(s.x + 4, s.y + 6, STONE_R, STONE_R * 0.82, 0, 0, 7); ctx.fill();
  const body = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, "#f4f7f9"); body.addColorStop(0.55, "#c9d4db"); body.addColorStop(1, "#7e939f");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(30,55,70,0.55)"; ctx.lineWidth = 1.5; ctx.stroke();
  // Coloured running band and handle, turning with the stone.
  ctx.strokeStyle = team.stone; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 4, 0, 7); ctx.stroke();
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  ctx.strokeStyle = team.dark; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, 0, 8.5, Math.PI * 0.15, Math.PI * 1.35); ctx.stroke();
  ctx.fillStyle = team.stone;
  ctx.beginPath(); ctx.arc(8.5 * Math.cos(Math.PI * 0.15), 8.5 * Math.sin(Math.PI * 0.15), 4.6, 0, 7); ctx.fill();
  ctx.fillStyle = team.light;
  ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, 7); ctx.fill();
  ctx.restore();
  if (isShot) {
    ctx.strokeStyle = ICE.gold; ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 7, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
}
export function drawAim(ctx, angle, power, spin, charging) {
  const bend = spin * 46;
  ctx.strokeStyle = "rgba(215,38,61,0.85)"; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(HACK.x, HACK.y);
  ctx.quadraticCurveTo(
    HACK.x + Math.cos(angle) * 430, HACK.y + Math.sin(angle) * 430,
    HACK.x + Math.cos(angle) * 820, HACK.y + Math.sin(angle) * 820 + bend);
  ctx.stroke(); ctx.setLineDash([]);
  const tx = HACK.x + Math.cos(angle) * 820, ty = HACK.y + Math.sin(angle) * 820 + bend;
  ctx.strokeStyle = ICE.gold; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(tx, ty, 20, 0, 7); ctx.stroke();
  line(ctx, tx - 28, ty, tx + 28, ty); line(ctx, tx, ty - 28, tx, ty + 28);
  // Weight meter.
  const mx = 120, my = 560;
  ctx.fillStyle = "rgba(7,28,43,0.88)"; roundRect(ctx, mx - 14, my - 34, 250, 64, 10); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "700 14px Arial"; ctx.textAlign = "left";
  ctx.fillText(charging ? "WEIGHT — RELEASE TO DELIVER" : "HOLD SPACE / MOUSE FOR WEIGHT", mx, my - 14);
  ctx.fillStyle = "#12394f"; roundRect(ctx, mx, my, 222, 16, 8); ctx.fill();
  const grad = ctx.createLinearGradient(mx, 0, mx + 222, 0);
  grad.addColorStop(0, "#39c2a5"); grad.addColorStop(0.62, ICE.gold); grad.addColorStop(1, ICE.ringRed);
  ctx.fillStyle = grad; roundRect(ctx, mx, my, 222 * power, 16, 8); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.font = "700 12px Arial";
  ctx.fillText("DRAW", mx + 34, my + 13); ctx.fillText("TAKE-OUT", mx + 160, my + 13);
}
export function drawHud(ctx, state) {
  ctx.fillStyle = "rgba(5,22,34,0.92)"; ctx.fillRect(0, 0, VIEW.w, 112);
  ctx.fillStyle = ICE.gold; ctx.fillRect(0, 112, VIEW.w, 3);
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff"; ctx.font = "800 34px Georgia, serif";
  ctx.fillText("AURORA SHEET", 40, 48);
  ctx.fillStyle = "rgba(190,220,240,0.9)"; ctx.font = "600 15px Arial";
  ctx.fillText("Championship curling — draw, guard, take out", 42, 74);
  // End / hammer / score: the three facts the sport is read by.
  const facts = [
    [`END ${state.end} / ${ENDS}`, 438],
    [`HAMMER: ${TEAMS[state.hammer].name}`, 668],
    [`SCORE  ${state.score[0]} — ${state.score[1]}`, 898],
  ];
  for (const [text, x] of facts) {
    ctx.fillStyle = "rgba(18,57,79,0.95)"; roundRect(ctx, x - 16, 22, 214, 52, 10); ctx.fill();
    ctx.strokeStyle = "rgba(242,179,61,0.65)"; ctx.lineWidth = 1.5;
    roundRect(ctx, x - 16, 22, 214, 52, 10); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "800 22px Arial"; ctx.textAlign = "center";
    ctx.fillText(text, x + 91, 56);
  }
  drawScoreboard(ctx, state);
  drawStonesLeft(ctx, state);
}
function drawScoreboard(ctx, state) {
  const x = 40, y = 668, cell = 44;
  ctx.fillStyle = "rgba(5,22,34,0.9)"; roundRect(ctx, x - 10, y - 8, cell * (ENDS + 2) + 118, 104, 12); ctx.fill();
  ctx.font = "700 13px Arial"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(190,220,240,0.85)"; ctx.fillText("END", x + 34, y + 16);
  for (let e = 0; e < ENDS; e++) ctx.fillText(String(e + 1), x + 112 + e * cell, y + 16);
  ctx.fillText("TOTAL", x + 112 + ENDS * cell + 14, y + 16);
  TEAMS.forEach((team, t) => {
    const ry = y + 44 + t * 34;
    ctx.fillStyle = team.stone;
    ctx.beginPath(); ctx.arc(x + 12, ry - 5, 9, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "800 16px Arial"; ctx.textAlign = "left";
    ctx.fillText(team.name, x + 28, ry);
    ctx.textAlign = "center"; ctx.font = "700 17px Arial";
    for (let e = 0; e < ENDS; e++) {
      const v = state.endScores[e] ? state.endScores[e][t] : null;
      ctx.fillStyle = e + 1 === state.end ? ICE.gold : "rgba(255,255,255,0.88)";
      ctx.fillText(v === null ? "·" : String(v), x + 112 + e * cell, ry);
    }
    ctx.fillStyle = ICE.gold; ctx.font = "800 20px Arial";
    ctx.fillText(String(state.score[t]), x + 112 + ENDS * cell + 14, ry);
  });
}
function drawStonesLeft(ctx, state) {
  const x = 1006, y = 690;
  ctx.fillStyle = "rgba(5,22,34,0.9)"; roundRect(ctx, x - 16, y - 26, 254, 92, 12); ctx.fill();
  ctx.fillStyle = "rgba(190,220,240,0.9)"; ctx.font = "700 13px Arial"; ctx.textAlign = "left";
  ctx.fillText("STONES TO COME", x, y - 6);
  TEAMS.forEach((team, t) => {
    ctx.fillStyle = "#fff"; ctx.font = "800 14px Arial";
    ctx.fillText(team.name, x, y + 22 + t * 30);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i < state.stonesLeft[t] ? team.stone : "rgba(255,255,255,0.16)";
      ctx.beginPath(); ctx.arc(x + 96 + i * 34, y + 16 + t * 30, 12, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1; ctx.stroke();
    }
  });
}
export function drawBanner(ctx, title, sub) {
  ctx.fillStyle = "rgba(5,22,34,0.82)"; roundRect(ctx, 340, 300, 600, 150, 18); ctx.fill();
  ctx.strokeStyle = ICE.gold; ctx.lineWidth = 3; roundRect(ctx, 340, 300, 600, 150, 18); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "800 44px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText(title, 640, 368);
  ctx.fillStyle = "rgba(210,235,250,0.95)"; ctx.font = "600 19px Arial";
  ctx.fillText(sub, 640, 406);
}

export function drawFooter(ctx, text) {
  ctx.fillStyle = "rgba(210,235,250,0.92)"; ctx.font = "600 16px Arial"; ctx.textAlign = "center";
  ctx.fillText(text, 640, 788);
}
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
