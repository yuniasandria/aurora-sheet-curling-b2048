// Aurora Sheet — championship curling. Shared sheet geometry and team colours.
export const VIEW = { w: 1280, h: 800 };
export const SHEET = { x: 56, y: 148, w: 1168, h: 500 };
export const HOUSE = { x: 1016, y: 398, rings: [152, 104, 58, 24] };
export const HACK = { x: 196, y: 398 };
export const HOG_X = 812;
export const STONE_R = 17;
export const ENDS = 8;
export const STONES_PER_END = 4;
export const TEAMS = [
  { id: "you", name: "YOU", club: "Aurora", stone: "#d7263d", dark: "#8f1224", light: "#ff7a8a" },
  { id: "cpu", name: "RIVALS", club: "Northmark", stone: "#1d6fd1", dark: "#0d3f7d", light: "#7db9f2" },
];
export const ICE = {
  deep: "#0b2a3f", board: "#0e3a52", sheetTop: "#eaf6fb", sheetBottom: "#cfe9f4",
  line: "#7fb6cc", ringBlue: "#2f7fc4", ringRed: "#d7263d", gold: "#f2b33d",
};
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
// Deterministic seeded random so screenshot scenes and AI drills repeat exactly.
export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
