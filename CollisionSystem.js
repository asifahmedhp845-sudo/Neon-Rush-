const pBox = { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 };
const oBox = { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 };

/** Axis-aligned box test between the player and every nearby obstacle. */
export class CollisionSystem {
  /** Returns the first obstacle hit, or null. `speed*dt` extends the z window so fast frames cannot tunnel. */
  check(player, obstacles, sweep = 0) {
    player.getBox(pBox);
    pBox.minZ -= sweep; // obstacles travel in +z, so extend toward -z
    for (const o of obstacles) {
      if (o.hit) continue;
      if (o.group.position.z < -4 || o.group.position.z > 4) continue;
      o.getBox(oBox);
      if (pBox.minX < oBox.maxX && pBox.maxX > oBox.minX &&
          pBox.minY < oBox.maxY && pBox.maxY > oBox.minY &&
          pBox.minZ < oBox.maxZ && pBox.maxZ > oBox.minZ) {
        return o;
      }
    }
    return null;
  }
}
