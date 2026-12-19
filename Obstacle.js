import * as THREE from 'three';
import { LANE_SPACING, laneX } from './Config.js';

export const ObstacleType = {
  LOW: 'LOW',           // jump over
  OVERHEAD: 'OVERHEAD', // slide under
  SOLID: 'SOLID',       // change lanes
  MOVING: 'MOVING'      // sweeps sideways across the track - time it or jump it
};

// Collision volumes in obstacle-local space (y measured from the floor).
const SPEC = {
  [ObstacleType.LOW]:      { w: 1.9, d: 1.0, minY: 0,   maxY: 1.2, color: 0x00e5ff },
  [ObstacleType.OVERHEAD]: { w: 2.0, d: 1.0, minY: 1.6, maxY: 2.7, color: 0xbc13fe },
  [ObstacleType.SOLID]:    { w: 1.9, d: 1.6, minY: 0,   maxY: 2.5, color: 0xff2bd6 },
  [ObstacleType.MOVING]:   { w: 1.2, d: 1.1, minY: 0,   maxY: 1.0, color: 0xffd23f }
};

// geometry / material are built once and shared by every obstacle
const cache = {};
function assets(type) {
  if (cache[type]) return cache[type];
  const s = SPEC[type];
  const h = s.maxY - s.minY;
  const geo = new THREE.BoxGeometry(s.w, h, s.d);
  const body = new THREE.MeshStandardMaterial({
    color: 0x070a18, roughness: 0.35, metalness: 0.7, emissive: s.color, emissiveIntensity: 0.18
  });
  const edge = new THREE.LineBasicMaterial({ color: s.color });
  const edges = new THREE.EdgesGeometry(geo);
  const glow = new THREE.MeshBasicMaterial({ color: s.color });
  return (cache[type] = { geo, body, edge, edges, glow, s, h });
}

export class Obstacle {
  constructor(type, lane) {
    this.type = type;
    this.lane = lane;
    this.active = true;
    this.passed = false;
    this.group = new THREE.Group();

    const a = assets(type);
    this.spec = a.s;
    this.halfW = a.s.w / 2 * 0.9;   // slightly forgiving hitbox
    this.halfD = a.s.d / 2;

    const mesh = new THREE.Mesh(a.geo, a.body);
    mesh.position.y = a.s.minY + a.h / 2;
    mesh.castShadow = true;
    this.group.add(mesh);
    const lines = new THREE.LineSegments(a.edges, a.edge);
    lines.position.copy(mesh.position);
    this.group.add(lines);

    if (type === ObstacleType.OVERHEAD) {
      // posts so the barrier doesn't look like it floats
      const postGeo = a.postGeo || (a.postGeo = new THREE.BoxGeometry(0.16, a.s.minY + 1.1, 0.16));
      for (const s of [-1, 1]) {
        const p = new THREE.Mesh(postGeo, a.glow);
        p.position.set(s * (a.s.w / 2 - 0.08), (a.s.minY + 1.1) / 2, 0);
        this.group.add(p);
      }
    }
    if (type === ObstacleType.LOW) {
      const stripe = new THREE.Mesh(a.stripeGeo || (a.stripeGeo = new THREE.BoxGeometry(a.s.w + 0.05, 0.08, a.s.d + 0.05)), a.glow);
      stripe.position.y = a.s.maxY;
      this.group.add(stripe);
    }

    this.phase = Math.random() * Math.PI * 2;
    this.group.position.x = laneX(lane >= 0 ? lane : 1);
  }

  update(dt) {
    if (this.type === ObstacleType.MOVING) {
      this.phase += dt * 1.8;
      this.group.position.x = Math.sin(this.phase) * LANE_SPACING;
    }
  }

  /** World AABB written into `out`. */
  getBox(out) {
    const p = this.group.position;
    out.minX = p.x - this.halfW; out.maxX = p.x + this.halfW;
    out.minY = this.spec.minY;   out.maxY = this.spec.maxY;
    out.minZ = p.z - this.halfD; out.maxZ = p.z + this.halfD;
    return out;
  }
}
