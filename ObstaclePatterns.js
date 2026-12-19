import { ObstacleType } from './Obstacle.js';

// Patterns are arrays of obstacles at relative z offsets and lanes
// Each pattern guarantees at least one clear path
const PATTERNS = [
  // Single low barrier
  [{ type: ObstacleType.LOW, lane: 0, z: 0 }],
  [{ type: ObstacleType.LOW, lane: 1, z: 0 }],
  [{ type: ObstacleType.LOW, lane: 2, z: 0 }],

  // Two low barriers in different lanes
  [{ type: ObstacleType.LOW, lane: 0, z: 0 }, { type: ObstacleType.LOW, lane: 2, z: 0 }],
  [{ type: ObstacleType.LOW, lane: 0, z: 0 }, { type: ObstacleType.LOW, lane: 1, z: 4 }],
  [{ type: ObstacleType.LOW, lane: 1, z: 0 }, { type: ObstacleType.LOW, lane: 2, z: 4 }],

  // Single overhead
  [{ type: ObstacleType.OVERHEAD, lane: 0, z: 0 }],
  [{ type: ObstacleType.OVERHEAD, lane: 1, z: 0 }],
  [{ type: ObstacleType.OVERHEAD, lane: 2, z: 0 }],

  // Overhead + low (must jump over low and slide under overhead if same lane)
  [{ type: ObstacleType.LOW, lane: 0, z: 0 }, { type: ObstacleType.OVERHEAD, lane: 1, z: 0 }],
  [{ type: ObstacleType.OVERHEAD, lane: 0, z: 0 }, { type: ObstacleType.LOW, lane: 2, z: 0 }],

  // Solid block
  [{ type: ObstacleType.SOLID, lane: 0, z: 0 }],
  [{ type: ObstacleType.SOLID, lane: 1, z: 0 }],
  [{ type: ObstacleType.SOLID, lane: 2, z: 0 }],

  // Solid + low in different lanes
  [{ type: ObstacleType.SOLID, lane: 0, z: 0 }, { type: ObstacleType.LOW, lane: 2, z: 0 }],
  [{ type: ObstacleType.SOLID, lane: 2, z: 0 }, { type: ObstacleType.LOW, lane: 0, z: 0 }],

  // Moving hazard
  [{ type: ObstacleType.MOVING, lane: 0, z: 0 }],

  // Complex: two solids with gap
  [{ type: ObstacleType.SOLID, lane: 0, z: 0 }, { type: ObstacleType.SOLID, lane: 2, z: 0 }],
  [{ type: ObstacleType.SOLID, lane: 0, z: 0 }, { type: ObstacleType.SOLID, lane: 1, z: 6 }],
  [{ type: ObstacleType.SOLID, lane: 1, z: 0 }, { type: ObstacleType.SOLID, lane: 2, z: 6 }],

  // Triple low across lanes (must jump one, or lane change)
  [{ type: ObstacleType.LOW, lane: 0, z: 0 }, { type: ObstacleType.LOW, lane: 1, z: 0 }, { type: ObstacleType.LOW, lane: 2, z: 0 }],

  // Staggered low barriers requiring lane switches
  [{ type: ObstacleType.LOW, lane: 0, z: 0 }, { type: ObstacleType.LOW, lane: 1, z: 5 }, { type: ObstacleType.LOW, lane: 0, z: 10 }],
  [{ type: ObstacleType.LOW, lane: 2, z: 0 }, { type: ObstacleType.LOW, lane: 1, z: 5 }, { type: ObstacleType.LOW, lane: 2, z: 10 }],

  // Overhead sequence (must slide multiple)
  [{ type: ObstacleType.OVERHEAD, lane: 0, z: 0 }, { type: ObstacleType.OVERHEAD, lane: 2, z: 6 }],
  [{ type: ObstacleType.OVERHEAD, lane: 1, z: 0 }, { type: ObstacleType.OVERHEAD, lane: 1, z: 8 }],

  // Mixed complex
  [{ type: ObstacleType.SOLID, lane: 1, z: 0 }, { type: ObstacleType.LOW, lane: 0, z: 0 }, { type: ObstacleType.OVERHEAD, lane: 2, z: 0 }],
  [{ type: ObstacleType.SOLID, lane: 0, z: 0 }, { type: ObstacleType.OVERHEAD, lane: 1, z: 5 }],
  [{ type: ObstacleType.OVERHEAD, lane: 2, z: 0 }, { type: ObstacleType.LOW, lane: 1, z: 5 }],
];

const Z_SCALE = 1.8; // pattern offsets are stretched so lane switches stay fair at speed

function complexity(pattern) {
  let c = pattern.length;
  if (pattern.some((o) => o.type === ObstacleType.MOVING)) c += 1;
  return c;
}

/**
 * Pick a random pattern appropriate for the current difficulty (0..1).
 * Returns { items: [{type, lane, z}], length } with z already scaled (>= 0, further = larger).
 */
export function getRandomPattern(difficulty = 0) {
  const maxComplexity = 1 + Math.floor(difficulty * 3.2) + (difficulty > 0.15 ? 1 : 0);
  const pool = PATTERNS.filter((p) => complexity(p) <= maxComplexity);
  const pattern = pool[Math.floor(Math.random() * pool.length)];
  const items = pattern.map((o) => ({ type: o.type, lane: o.lane, z: o.z * Z_SCALE }));
  const length = Math.max(...items.map((o) => o.z));
  // mirror horizontally for variety
  if (Math.random() < 0.5) items.forEach((o) => { o.lane = 2 - o.lane; });
  return { items, length };
}