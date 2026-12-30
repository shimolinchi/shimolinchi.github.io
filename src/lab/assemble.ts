import { walls } from "./layout.json";
import * as THREE from "three";
import { gunzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { geometry } from "./geometry.mjs";

function assemble(bytes: ArrayBuffer) {
  const data = JSON.parse(new TextDecoder().decode(gunzipSync(new Uint8Array(bytes))));
  const meshes: THREE.Mesh[] = [];
  for (const [name, g] of geometry(data)) {
    const values: string | undefined = data.shading[name];
    const { position, color } = g.attributes;
    if (values?.length === position.count) {
      for (let i = 0; i < position.count; i++) {
        const brightness = 1 - (values.charCodeAt(i) - 65) / 24;
        const warm = position.getY(i) > 2.4 && position.getZ(i) < walls.front + 1.11 && Math.abs(position.getX(i)) < 2.48;
        color.setXYZ(
          i,
          color.getX(i) * brightness,
          color.getY(i) * brightness * (warm ? 0.93 : 1),
          color.getZ(i) * brightness * (warm ? 0.8 : 1),
        );
      }
    }
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.035,
      transparent: name === "Occlusion",
      depthWrite: name !== "Occlusion",
      side: name === "Leaves" ? THREE.DoubleSide : THREE.FrontSide,
    });
    if (name === "LED") material.emissive.setRGB(0.45, 0.52, 0.58);
    const mesh = new THREE.Mesh(g, material);
    mesh.name = name;
    if (name === "cimi") mesh.userData.drawing = data.drawing;
    meshes.push(mesh);
  }
  return meshes;
}

// Build as soon as the small profile file arrives. This overlaps CPU work
// with the character and image downloads, and uses the loader's result cache.
export class StudioLoader extends THREE.Loader<THREE.Mesh[]> {
  load(
    url: string,
    onLoad: (meshes: THREE.Mesh[]) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (error: unknown) => void,
  ) {
    const source = new THREE.FileLoader(this.manager).setResponseType("arraybuffer");
    source.load(
      url,
      (bytes) => {
        try {
          onLoad(assemble(bytes as ArrayBuffer));
        } catch (error) {
          onError?.(error);
        }
      },
      onProgress,
      onError,
    );
  }
}
