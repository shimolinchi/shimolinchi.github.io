import layout from "./lab/layout.json";
import type { Destination } from "./store";
import * as THREE from "three";

export interface CamShot {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

const { walls } = layout;
export const CAMERA_BOUNDS = new THREE.Box3(
  new THREE.Vector3(walls.left + .28, .2, walls.front + .3),
  new THREE.Vector3(walls.right - .32, walls.ceiling - .3, walls.back - .28),
);

// Keep each close-up relative to its bench, including the two CIMI views.
function station(origin: { x: number; z: number }, eye: THREE.Vector3Tuple, look: THREE.Vector3Tuple): CamShot {
  const base = new THREE.Vector3(origin.x, 0, origin.z);
  return { pos: new THREE.Vector3(...eye).add(base), target: new THREE.Vector3(...look).add(base) };
}

export const SHOTS: Record<Destination, CamShot> = {
  overview: { pos: new THREE.Vector3(-3.52, 4.21, 2.83), target: new THREE.Vector3(-1.014, 2.08, -.75) },
  rear: { pos: new THREE.Vector3(1.05, 3.45, .35), target: new THREE.Vector3(.80, 2.13, 4.40) },
  agencode: { pos: new THREE.Vector3(0.025, 2.18, 0.76), target: new THREE.Vector3(0, 1.96, -1.01) },
  force: station(layout.cimi, [-.7, 2.82, -2.27], [-1.125, 2.036, -.155]),
  cimi: station(layout.cimi, [.23, 3.25, -5.345], [0, 2.39, .065]),
  zip: station(layout.zip, [-2.9, 3.43, 2.74], [-.68, 2.47, -.61]),
  deform: station(layout.deform, [1.738, 2.902, 2.831], [.884, 2.247, .111]),
  person: { pos: new THREE.Vector3(0.15, 2.45, -2.65), target: new THREE.Vector3(0, 1.94, -0.05) },
  computer: { pos: new THREE.Vector3(0, 2.42, 1.32), target: new THREE.Vector3(0, 1.706, -0.96) },
  notebook: { pos: new THREE.Vector3(-1.264, 2.6, 0.6), target: new THREE.Vector3(-1.264, 1.46, -0.57) },
  toolrack: station(layout.toolrack, [.57, 2.37, -3.006], [0, 1.06, -.076]),
  trophy: { pos: new THREE.Vector3(-2.5, 2.25, 0.15), target: new THREE.Vector3(-1.264, 1.62, -1.536) },
};
