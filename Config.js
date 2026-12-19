// Coordinate system: the player stands at z = 0 and runs toward -z.
// Everything else scrolls toward +z. +x is the player's right, +y is up.
export const LANE_COUNT = 3;
export const LANE_SPACING = 2.2;
export const laneX = (lane) => (lane - 1) * LANE_SPACING;

export const SPAWN_Z = -130;     // where new obstacles appear
export const DESPAWN_Z = 14;     // behind the camera

export const BASE_SPEED = 20;
export const MAX_SPEED = 46;

export const COLORS = {
  cyan: 0x00e5ff,
  blue: 0x1a8cff,
  purple: 0xbc13fe,
  magenta: 0xff2bd6,
  gold: 0xffd23f,
  navy: 0x0a0d1f,
  bg: 0x05050a
};
