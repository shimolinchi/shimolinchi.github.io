import type { Destination } from "./store";
import * as THREE from "three";

export interface CamShot {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

export const SHOTS: Record<Destination, CamShot> = {
  overview: { pos: new THREE.Vector3(-3.55, 4.24, 6.48), target: new THREE.Vector3(-0.623, 1.62, -1.68) },
  force: { pos: new THREE.Vector3(2.34, 3.04, -0.61), target: new THREE.Vector3(3.14, 2.37, -3.87) },
  agencode: { pos: new THREE.Vector3(0.025, 2.18, 0.76), target: new THREE.Vector3(0, 1.96, -1.01) },
  cimi: { pos: new THREE.Vector3(-1.43, 3.21, -0.63), target: new THREE.Vector3(-1.30, 2.98, -4.02) },
  zip: { pos: new THREE.Vector3(1.65, 3.43, 1.45), target: new THREE.Vector3(3.87, 2.47, -1.90) },
  deform: { pos: new THREE.Vector3(-3.232, 2.902, -1.133), target: new THREE.Vector3(-4.086, 2.247, -3.853) },
  person: { pos: new THREE.Vector3(0.15, 2.45, -2.65), target: new THREE.Vector3(0, 1.94, -0.05) },
  computer: { pos: new THREE.Vector3(0.045, 2.42, 1.32), target: new THREE.Vector3(0.045, 1.706, -0.96) },
  notebook: { pos: new THREE.Vector3(-1.1, 2.6, 0.6), target: new THREE.Vector3(-1.1, 1.5, -0.6) },
  toolrack: { pos: new THREE.Vector3(-3.54, 2.145, 1.436), target: new THREE.Vector3(-2.967, 1.075, -1.485) },
  trophy: { pos: new THREE.Vector3(-2.5, 2.25, 0.15), target: new THREE.Vector3(-1.35, 1.62, -1.62) },
};
