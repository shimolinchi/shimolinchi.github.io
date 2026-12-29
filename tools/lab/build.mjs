// Run npm run --prefix tools/lab build from the site root after editing shapes.
import * as T from "three";
import { MeshBVH } from "three-mesh-bvh";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { geometry } from "../../src/lab/geometry.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const data = JSON.parse(readFileSync("assets/lab-profiles.json", "utf8"));
const { cimiLeap, cimiWuji, profiles, drawing } = JSON.parse(readFileSync("assets/cimi-profiles.json", "utf8"));
delete data.leap;
delete data.wuji;
Object.assign(data, { cimiLeap, cimiWuji, drawing });
Object.assign(data.profiles, profiles);
const activeProfiles = new Set(
  [data.zip, data.deform, data.xhand, cimiLeap, cimiWuji].flat().map((part) => part.key),
);
for (const key of Object.keys(data.profiles)) if (!activeProfiles.has(key)) delete data.profiles[key];
const pieces = geometry(data);
const surfaces = [];
for (const [name, geometry] of pieces) {
  if (name === "LED" || name === "Occlusion") continue;
  const surface = new T.BufferGeometry();
  surface.setIndex(geometry.index);
  surface.setAttribute("position", geometry.attributes.position);
  surfaces.push(surface);
}
const tree = new MeshBVH(mergeGeometries(surfaces));
const ray = new T.Ray();
const directions = Array.from({ length: 16 }, (_, i) => {
  const angle = i * 2.399963,
    r = Math.sqrt((i + 0.5) / 16);
  return new T.Vector3(r * Math.cos(angle), r * Math.sin(angle), Math.sqrt(1 - r * r));
});
const n = new T.Vector3(),
  q = new T.Quaternion(),
  axis = new T.Vector3(0, 0, 1);
// Only transmit a few bits of occlusion per vertex. The runtime builds all
// geometry locally and does not trace rays or need the source CAD files.
data.shading = {};
for (const [name, g] of pieces) {
  const { position, normal } = g.attributes;
  console.log(name, position.count, "vertices", g.index.count / 3, "faces");
  if (["LED", "Leaves", "Occlusion"].includes(name)) continue;
  let values = "";
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(normal, i);
    ray.origin.fromBufferAttribute(position, i).addScaledVector(n, 0.002);
    q.setFromUnitVectors(axis, n);
    let occlusion = 0;
    for (const direction of directions) {
      ray.direction.copy(direction).applyQuaternion(q);
      const hit = tree.raycastFirst(ray, T.DoubleSide, 0.001, 0.45);
      if (hit) occlusion += (1 - hit.distance / 0.45) ** 2;
    }
    values += String.fromCharCode(65 + Math.round(Math.min(0.58, (0.86 * occlusion) / directions.length) * 24));
  }
  data.shading[name] = values;
}
const packed = gzipSync(JSON.stringify(data), { level: 9 });
writeFileSync("src/lab/studio.bin", packed);
console.log("Compressed", packed.length, "bytes");
