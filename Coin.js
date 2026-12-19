import * as THREE from 'three';

const geo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 20).rotateX(Math.PI / 2);
const rimGeo = new THREE.TorusGeometry(0.42, 0.045, 8, 24);
const mat = new THREE.MeshStandardMaterial({
  color: 0xffd23f, emissive: 0xffa800, emissiveIntensity: 1.1, roughness: 0.25, metalness: 0.8
});
const rimMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });

export class Coin {
  constructor() {
    this.group = new THREE.Group();
    this.group.add(new THREE.Mesh(geo, mat));
    this.group.add(new THREE.Mesh(rimGeo, rimMat));
    this.group.visible = false;
    this.active = false;
    this.baseY = 1;
    this.spin = Math.random() * 6;
  }
}
