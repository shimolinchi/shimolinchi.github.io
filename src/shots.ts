import type { Destination } from "./store";
import * as THREE from "three";

export interface CamShot {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

export const SHOTS: Record<Destination, CamShot> = {
  overview: { pos: new THREE.Vector3(-2.64, 4.49, 6.55), target: new THREE.Vector3(-.544, 1.65, -1.53) },
  rear: { pos: new THREE.Vector3(.67, 3.60, .37), target: new THREE.Vector3(.22, 1.75, 6.38) },
  agencode: { pos: new THREE.Vector3(0.025, 2.18, 0.76), target: new THREE.Vector3(0, 1.96, -1.01) },
  force: { pos: new THREE.Vector3(1.56, 2.82, 3.145), target: new THREE.Vector3(1.135, 2.036, 5.26) },
  cimi: { pos: new THREE.Vector3(2.49, 3.25, .07), target: new THREE.Vector3(2.26, 2.39, 5.48) },
  zip: { pos: new THREE.Vector3(1.65, 3.43, 1.45), target: new THREE.Vector3(3.87, 2.47, -1.90) },
  deform: { pos: new THREE.Vector3(-3.232, 2.902, -1.133), target: new THREE.Vector3(-4.086, 2.247, -3.853) },
  person: { pos: new THREE.Vector3(0.15, 2.45, -2.65), target: new THREE.Vector3(0, 1.94, -0.05) },
  computer: { pos: new THREE.Vector3(0, 2.42, 1.32), target: new THREE.Vector3(0, 1.706, -0.96) },
  notebook: { pos: new THREE.Vector3(-1.264, 2.6, 0.6), target: new THREE.Vector3(-1.264, 1.46, -0.57) },
  toolrack: { pos: new THREE.Vector3(-2.58, 2.37, 4.13), target: new THREE.Vector3(-3.15, 1.06, 7.06) },
  trophy: { pos: new THREE.Vector3(-2.5, 2.25, 0.15), target: new THREE.Vector3(-1.264, 1.62, -1.536) },
};
