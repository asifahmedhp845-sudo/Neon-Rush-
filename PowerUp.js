import * as THREE from 'three';

export const PowerUpType = {
  MAGNET: 'MAGNET',
  SHIELD: 'SHIELD',
  BOOST: 'BOOST'
};

export const POWERUP_INFO = {
  [PowerUpType.MAGNET]: { name: 'Magnet', color: 0x00e5ff, css: 'magnet', duration: 10 },
  [PowerUpType.SHIELD]: { name: 'Shield', color: 0xbc13fe, css: 'shield', duration: 12 },
  [PowerUpType.BOOST]:  { name: 'x2 Score', color: 0xff2bd6, css: 'boost', duration: 10 }
};

const boxGeo = new THREE.OctahedronGeometry(0.62);
const ringGeo = new THREE.TorusGeometry(0.95, 0.05, 8, 32);

export class PowerUp {
  constructor(type) {
    this.type = type;
    const color = POWERUP_INFO[type].color;
    this.group = new THREE.Group();
    const core = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({
      color, emissive: color, emissiveIntensity: 1.8, roughness: 0.3, metalness: 0.5
    }));
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color }));
    const light = new THREE.PointLight(color, 6, 7);
    this.core = core;
    this.ring = ring;
    this.group.add(core, ring, light);
    this.active = true;
  }
}
