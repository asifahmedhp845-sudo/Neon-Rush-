import { PowerUp, PowerUpType } from './PowerUp.js';
import { laneX, DESPAWN_Z } from './Config.js';

const TYPES = Object.values(PowerUpType);

export class PowerUpManager {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.time = 0;
    this.distanceUntilNext = 450;
    this.onCollect = null; // (type, position) => void
  }

  reset() {
    for (const p of this.list) this.scene.remove(p.group);
    this.list.length = 0;
    this.distanceUntilNext = 450;
  }

  /** True when it is time to place a power-up. */
  wantsSpawn(distanceMoved) {
    this.distanceUntilNext -= distanceMoved;
    return this.distanceUntilNext <= 0;
  }

  spawn(lane, z, type = TYPES[Math.floor(Math.random() * TYPES.length)]) {
    const p = new PowerUp(type);
    p.group.position.set(laneX(lane), 1.3, z);
    this.scene.add(p.group);
    this.list.push(p);
    this.distanceUntilNext = 650 + Math.random() * 450;
  }

  update(dt, speed, player) {
    this.time += dt;
    const move = speed * dt;
    const box = player.getBox();
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      const pos = p.group.position;
      pos.z += move;
      pos.y = 1.3 + Math.sin(this.time * 3) * 0.15;
      p.core.rotation.y += dt * 2.5;
      p.core.rotation.x += dt * 1.2;
      p.ring.rotation.x = Math.PI / 2 + Math.sin(this.time * 2) * 0.3;
      p.ring.rotation.z += dt * 2;

      if (Math.abs(pos.z) < move + 1.0 &&
          pos.x > box.minX - 0.7 && pos.x < box.maxX + 0.7 &&
          pos.y > box.minY - 0.5 && pos.y < box.maxY + 0.5) {
        this.scene.remove(p.group);
        this.list.splice(i, 1);
        if (this.onCollect) this.onCollect(p.type, pos);
      } else if (pos.z > DESPAWN_Z) {
        this.scene.remove(p.group);
        this.list.splice(i, 1);
      }
    }
  }
}
