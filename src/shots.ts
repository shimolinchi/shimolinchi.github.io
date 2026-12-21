import type { Focus } from "./store";
import * as THREE from "three";

export interface CamShot {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

export const SHOTS: Record<Focus, CamShot> = {
  overview: { pos: new THREE.Vector3(-5.68, 4.78, 5.38), target: new THREE.Vector3(-1.29, 0.86, -1.10) },
  person: { pos: new THREE.Vector3(0.15, 2.45, -2.65), target: new THREE.Vector3(0, 1.94, -0.05) },
  computer: { pos: new THREE.Vector3(0.045, 2.32, 1.03), target: new THREE.Vector3(0.045, 1.605, -0.96) },
  notebook: { pos: new THREE.Vector3(-1.1, 2.6, 0.6), target: new THREE.Vector3(-1.1, 1.5, -0.6) },
  toolrack: { pos: new THREE.Vector3(-3.2, 2.6, 0.8), target: new THREE.Vector3(-2.95, 1.6, -1.45) },
  trophy: { pos: new THREE.Vector3(-2.5, 2.25, 0.15), target: new THREE.Vector3(-1.35, 1.62, -1.62) },
};
