// Stone physics: pebbled-ice friction, rotation curl, sweeping, elastic take-outs.
import { SHEET, STONE_R, clamp } from "./config.js";

export const FRICTION = 40;          // px/s^2 on pebbled ice
export const SWEEP_FRICTION = 0.64;  // sweeping melts a film: the stone runs farther
export const CURL_ACCEL = 7;        // lateral bend from the turn, grows as it slows
export const RESTITUTION = 0.93;     // granite on granite

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, angle: 0, spin: 0, moving: false, out: false, trail: [] };
}
export function stoneSpeed(s) { return Math.hypot(s.vx, s.vy); }

// Advance every stone one fixed step. `sweeping` acts on the delivered stone only.
export function stepPhysics(stones, dt, sweeping, delivered) {
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const speed = stoneSpeed(s);
    if (speed < 2.2) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
    const ux = s.vx / speed, uy = s.vy / speed;
    const isDelivered = s === delivered;
    const friction = FRICTION * (isDelivered && sweeping ? SWEEP_FRICTION : 1);
    // Curl: sideways acceleration from the turn; sweeping straightens and extends it.
    const curl = s.spin * CURL_ACCEL * clamp(1.25 - speed / 320, 0.35, 1.25)
      * (isDelivered && sweeping ? 0.45 : 1);
    s.vx += (-uy * curl - ux * friction) * dt;
    s.vy += (ux * curl - uy * friction) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6;
    if (s.x < SHEET.x - 30 || s.x > SHEET.x + SHEET.w + 30 ||
        s.y < SHEET.y - 24 || s.y > SHEET.y + SHEET.h + 24) {
      s.out = true; s.moving = false; s.vx = 0; s.vy = 0;
    }
  }
  resolveCollisions(stones);
}

export function resolveCollisions(stones) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const along = rvx * nx + rvy * ny;
      if (along >= 0) continue;
      const impulse = -(1 + RESTITUTION) * along / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = stoneSpeed(a) > 2.2;
      b.moving = stoneSpeed(b) > 2.2;
      b.spin = a.spin * 0.35;
    }
  }
}
export function anyMoving(stones) { return stones.some((s) => s.moving && !s.out); }
