import { Obstacle, ObstacleType } from './Obstacle.js';
import { getRandomPattern } from './ObstaclePatterns.js';
import { SPAWN_Z, DESPAWN_Z } from './Config.js';

export class ObstacleManager {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.gapRemaining = 35;   // distance travelled before the next pattern appears
    this.onSpawn = null;      // (info) => void   info: { items, length, usedLanes }
    this.onPass = null;       // (obstacle) => void  obstacle safely left behind
  }

  reset() {
    for (const o of this.list) this.scene.remove(o.group);
    this.list.length = 0;
    this.gapRemaining = 35;
  }

  update(dt, speed, difficulty) {
    const move = speed * dt;

    this.gapRemaining -= move;
    if (this.gapRemaining <= 0) this.spawnPattern(speed, difficulty);

    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i];
      o.group.position.z += move;
      o.update(dt);
      if (!o.passed && o.group.position.z - o.halfD > 0.6) {
        o.passed = true;
        if (this.onPass) this.onPass(o);
      }
      if (o.group.position.z > DESPAWN_Z) {
        this.scene.remove(o.group);
        this.list.splice(i, 1);
      }
    }
  }

  destroy(o) {
    this.scene.remove(o.group);
    const i = this.list.indexOf(o);
    if (i >= 0) this.list.splice(i, 1);
  }

  spawnPattern(speed, difficulty) {
    const { items, length } = getRandomPattern(difficulty);
    const used = new Set();
    for (const it of items) {
      const o = new Obstacle(it.type, it.type === ObstacleType.MOVING ? -1 : it.lane);
      o.group.position.z = SPAWN_Z - it.z;
      this.scene.add(o.group);
      this.list.push(o);
      if (it.type === ObstacleType.MOVING) { used.add(0); used.add(1); used.add(2); } else used.add(it.lane);
    }
    // time-based reaction gap shrinks as the game gets harder
    const gap = speed * (1.35 - difficulty * 0.6);
    this.gapRemaining = length + gap;
    if (this.onSpawn) this.onSpawn({ items, length, usedLanes: used });
  }
}
