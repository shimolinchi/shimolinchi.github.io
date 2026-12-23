import * as T from "three";

// Axial section positions, centres and radii are measured in tenths of a mm.
// Connect the rings and cap each end. Shared ring normals keep rounded parts smooth.
export function shell(rows) {
  const count = rows[0].length - 3;
  const xyz = [];
  const faces = [];
  for (const [j, [z, x, y, ...radii]] of rows.entries()) {
    for (let i = 0; i < count; i++) {
      const angle = (i * 2 * Math.PI) / count;
      xyz.push(x + radii[i] * Math.cos(angle), y + radii[i] * Math.sin(angle), z);
      if (j === 0) continue;
      const a = (j - 1) * count + i,
        b = (j - 1) * count + ((i + 1) % count);
      faces.push(a, b, a + count, b, b + count, a + count);
    }
  }
  for (const end of [0, rows.length - 1]) {
    const [z, x, y] = rows[end];
    const mid = xyz.length / 3;
    xyz.push(x, y, z);
    for (let i = 0; i < count; i++) {
      const a = end * count + i,
        b = end * count + ((i + 1) % count);
      faces.push(mid, end ? a : b, end ? b : a);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setIndex(faces);
  g.scale(0.0001, 0.0001, 0.0001);
  g.computeVertexNormals();
  return g;
}
