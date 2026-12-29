// Rival skip brain: draw to the button, guard the shot stone, or call the take-out.
import { HOUSE, HACK, STONE_R, dist, clamp } from "./config.js";
import { FRICTION } from "./physics.js";

// Speed that stops a stone after `distance` px of pebbled ice.
export function weightForDistance(distance) { return Math.sqrt(2 * FRICTION * Math.max(distance, 1)); }

export function stonesByDistance(stones, team) {
  return stones.filter((s) => !s.out && (team === undefined || s.team === team))
    .map((s) => ({ s, d: dist(s.x, s.y, HOUSE.x, HOUSE.y) }))
    .sort((a, b) => a.d - b.d);
}
// Who is counting right now, and for how many.
export function countShot(stones) {
  const ranked = stonesByDistance(stones).filter((r) => r.d <= HOUSE.rings[0] + STONE_R);
  if (!ranked.length) return { team: -1, count: 0 };
  const team = ranked[0].s.team;
  let count = 0;
  for (const r of ranked) { if (r.s.team !== team) break; count++; }
  return { team, count };
}

// Pick the rival's delivery: {angle, speed, spin, call} from the hack.
export function chooseAiShot(stones, stonesLeft, random) {
  const shot = countShot(stones);
  const rivalBest = stonesByDistance(stones, 0)[0];
  const guard = stonesByDistance(stones, 1)[0];
  let targetX = HOUSE.x, targetY = HOUSE.y, call = "DRAW TO THE BUTTON", extra = 0;
  if (shot.team === 0 && rivalBest && rivalBest.d < 120 && stonesLeft <= 3) {
    targetX = rivalBest.s.x; targetY = rivalBest.s.y; call = "TAKE-OUT!"; extra = 150;
  } else if (shot.team === 1 && guard && guard.d < 90 && stonesLeft >= 3) {
    targetX = HOUSE.x - 205; targetY = guard.s.y + (guard.s.y < HOUSE.y ? -26 : 26);
    call = "GUARD THE SHOT STONE";
  } else if (shot.team === 0) {
    targetY = HOUSE.y + (random() < 0.5 ? -46 : 46); call = "DRAW AROUND THE GUARD";
  }
  const spin = targetY >= HOUSE.y ? 1 : -1;
  // Aim off the line so the curl bends the stone back onto the target.
  const aimY = targetY - spin * 44;
  const angle = Math.atan2(aimY - HACK.y, targetX - HACK.x) + (random() - 0.5) * 0.012;
  const travel = dist(HACK.x, HACK.y, targetX, targetY) + extra;
  const speed = clamp(weightForDistance(travel) * (1 + (random() - 0.5) * 0.045), 150, 470);
  return { angle, speed, spin, call };
}
