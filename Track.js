import * as THREE from 'three';
import { LANE_SPACING } from './Config.js';

const SEGMENT_LENGTH = 40;
const SEGMENT_COUNT = 8;
const HALF = LANE_SPACING * 1.5; // lane area half-width

export class Track {
  constructor(scene) {
    this.scene = scene;
    this.segments = [];
    this.build();
  }

  build() {
    const floorGeo = new THREE.BoxGeometry(HALF * 2 + 0.2, 0.4, SEGMENT_LENGTH);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x090c1c, roughness: 0.35, metalness: 0.6 });
    const cyan = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 1.6 });
    const dim = new THREE.MeshStandardMaterial({ color: 0x1a8cff, emissive: 0x1a8cff, emissiveIntensity: 0.7 });
    const purple = new THREE.MeshStandardMaterial({ color: 0xbc13fe, emissive: 0xbc13fe, emissiveIntensity: 1.2 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x0d1130, roughness: 0.6, metalness: 0.4 });

    const dividerGeo = new THREE.BoxGeometry(0.08, 0.04, SEGMENT_LENGTH);
    const edgeGeo = new THREE.BoxGeometry(0.16, 0.08, SEGMENT_LENGTH);
    const wallGeo = new THREE.BoxGeometry(0.5, 1.0, SEGMENT_LENGTH);
    const wallTopGeo = new THREE.BoxGeometry(0.54, 0.08, SEGMENT_LENGTH);
    const ribGeo = new THREE.BoxGeometry(HALF * 2, 0.03, 0.12);
    const postGeo = new THREE.BoxGeometry(0.2, 2.4, 0.2);

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const g = new THREE.Group();
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.position.y = -0.2;
      floor.receiveShadow = true;
      g.add(floor);

      for (const x of [-HALF / 3, HALF / 3]) {
        const d = new THREE.Mesh(dividerGeo, dim);
        d.position.set(x, 0.02, 0);
        g.add(d);
      }
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(edgeGeo, cyan);
        e.position.set(s * HALF, 0.04, 0);
        g.add(e);
        const w = new THREE.Mesh(wallGeo, wallMat);
        w.position.set(s * (HALF + 0.45), 0.5, 0);
        g.add(w);
        const wt = new THREE.Mesh(wallTopGeo, purple);
        wt.position.set(s * (HALF + 0.45), 1.02, 0);
        g.add(wt);
      }
      // cross ribs give a strong sense of speed
      for (let r = 0; r < SEGMENT_LENGTH; r += 8) {
        const rib = new THREE.Mesh(ribGeo, dim);
        rib.position.set(0, 0.015, r - SEGMENT_LENGTH / 2 + 4);
        g.add(rib);
      }
      // light posts
      for (let p = 0; p < SEGMENT_LENGTH; p += 10) {
        for (const s of [-1, 1]) {
          const post = new THREE.Mesh(postGeo, wallMat);
          post.position.set(s * (HALF + 0.9), 1.2, p - SEGMENT_LENGTH / 2 + 5);
          g.add(post);
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.3), cyan);
          lamp.position.set(s * (HALF + 0.9), 2.45, p - SEGMENT_LENGTH / 2 + 5);
          g.add(lamp);
        }
      }
      g.position.z = 80 - i * SEGMENT_LENGTH;
      this.scene.add(g);
      this.segments.push(g);
    }
  }

  update(dt, speed) {
    const move = speed * dt;
    let minZ = Infinity;
    for (const s of this.segments) {
      s.position.z += move;
      if (s.position.z < minZ) minZ = s.position.z;
    }
    for (const s of this.segments) {
      if (s.position.z > 60) {
        s.position.z = minZ - SEGMENT_LENGTH;
        minZ = s.position.z;
      }
    }
  }
}
