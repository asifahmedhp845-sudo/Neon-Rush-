import * as THREE from 'three';
import { BASE_SPEED, MAX_SPEED } from './Config.js';

export class CameraController {
  constructor(camera) {
    this.camera = camera;
    this.shake = 0;
    this.look = new THREE.Vector3(0, 1.4, -12);
    this.reducedMotion = false;
    this.baseFov = 62;
    this.reset();
  }

  reset() {
    this.camera.position.set(0, 4.6, 9);
    this.look.set(0, 1.4, -12);
    this.camera.lookAt(this.look);
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.shake = 0;
  }

  addShake(v) { if (!this.reducedMotion) this.shake = Math.max(this.shake, v); }

  update(dt, player, speed, dead = false) {
    const k = 1 - Math.exp(-7 * dt);
    const targetX = player.x * 0.55;
    const targetY = 4.6 + player.y * 0.45;
    this.camera.position.x += (targetX - this.camera.position.x) * k;
    this.camera.position.y += (targetY - this.camera.position.y) * k;
    this.camera.position.z += ((dead ? 11 : 9) - this.camera.position.z) * k;
    this.look.x += (player.x * 0.35 - this.look.x) * k;
    this.look.y += (1.4 + player.y * 0.3 - this.look.y) * k;

    // subtle FOV kick as speed rises
    const t = THREE.MathUtils.clamp((speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED), 0, 1);
    const fov = this.baseFov + (this.reducedMotion ? 0 : t * 12);
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov += (fov - this.camera.fov) * k;
      this.camera.updateProjectionMatrix();
    }

    const pos = this.camera.position.clone();
    if (this.shake > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.exp(-6 * dt);
    }
    this.camera.lookAt(this.look);
    this.camera.position.copy(pos);
  }
}
