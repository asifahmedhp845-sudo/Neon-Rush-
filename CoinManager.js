import { Coin } from './Coin.js';
import { laneX, DESPAWN_Z } from './Config.js';

const POOL = 90;

export class CoinManager {
  constructor(scene) {
    this.scene = scene;
    this.pool = [];
    for (let i = 0; i < POOL; i++) {
      const c = new Coin();
      scene.add(c.group);
      this.pool.push(c);
    }
    this.time = 0;
    this.onCollect = null;  // (position) => void
  }

  reset() {
    for (const c of this.pool) { c.active = false; c.group.visible = false; }
  }

  spawn(lane, z, y = 1.0) {
    const c = this.pool.find((p) => !p.active);
    if (!c) return;
    c.active = true;
    c.baseY = y;
    c.group.visible = true;
    c.group.position.set(laneX(lane), y, z);
  }

  spawnLine(lane, z, count, spacing = 2.4) {
    for (let i = 0; i < count; i++) this.spawn(lane, z - i * spacing, 1.0);
  }

  /** Arc of coins that has to be collected by jumping. */
  spawnArc(lane, zCenter, count = 5, spacing = 1.7, peak = 2.5) {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      this.spawn(lane, zCenter - (i - (count - 1) / 2) * spacing, 1.0 + Math.sin(t * Math.PI) * (peak - 1.0));
    }
  }

  /** Returns number of coins collected this frame. */
  update(dt, speed, player, magnetActive) {
    this.time += dt;
    const move = speed * dt;
    const pBox = player.getBox();
    const reach = move + 0.9;
    let collected = 0;

    for (const c of this.pool) {
      if (!c.active) continue;
      const p = c.group.position;
      p.z += move;
      c.group.rotation.y = this.time * 3.5 + c.spin;

      if (magnetActive) {
        const dx = player.x - p.x;
        const dy = player.y + 1 - p.y;
        const dz = -p.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 11 && dz < 2) {
          const pull = Math.min(1, (30 * dt) / Math.max(dist, 0.001));
          p.x += dx * pull;
          p.y += dy * pull;
          p.z += (-p.z) * Math.min(1, pull * 0.6);
        }
      } else {
        p.y = c.baseY + Math.sin(this.time * 4 + c.spin) * 0.08;
      }

      // pick-up test (z window grows with speed so fast frames can't skip a coin)
      if (Math.abs(p.z) < reach &&
          p.x > pBox.minX - 0.55 && p.x < pBox.maxX + 0.55 &&
          p.y > pBox.minY - 0.35 && p.y < pBox.maxY + 0.35) {
        c.active = false;
        c.group.visible = false;
        collected++;
        if (this.onCollect) this.onCollect(p);
      } else if (p.z > DESPAWN_Z) {
        c.active = false;
        c.group.visible = false;
      }
    }
    return collected;
  }
}
