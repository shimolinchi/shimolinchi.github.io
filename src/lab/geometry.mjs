import { xArmLink } from "./xarm.mjs";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { furniture } from "./furniture.mjs";
import { shell } from "./profile.mjs";

const V = (...v) => new T.Vector3(...v);
const white = "#f2f3f5",
  warm = "#faf6eb",
  stone = "#d0d6dd",
  silver = "#a4b1c1",
  grey = "#53637a",
  black = "#212b3a",
  ink = "#0b1321",
  wood = "#d6ae7c",
  blue = "#287ee5",
  mint = "#11d7f1",
  amber = "#ffa335";
// Use the same builder in the browser and for offline occlusion baking.
export function geometry(robots) {
  const pieces = new Map();
  const unitBox = new T.BoxGeometry();
  const shafts = new Map(),
    spheres = new Map();

  let group = "Shell",
    matrix = new T.Matrix4();
  const pi = Math.PI;
  function frame(center, rotation, scale, fn) {
    const old = matrix;
    const q = rotation.isQuaternion ? rotation : new T.Quaternion().setFromEuler(new T.Euler(...rotation));
    matrix = old.clone().multiply(new T.Matrix4().compose(V(...center), q, V(scale, scale, scale)));
    fn();
    matrix = old;
  }
  function add(g, color, center = [0, 0, 0], angles = [0, 0, 0], name = group) {
    if (!pieces.has(name)) pieces.set(name, []);
    g.deleteAttribute("uv");
    g.clearGroups();
    g.applyQuaternion(angles.isQuaternion ? angles : new T.Quaternion().setFromEuler(new T.Euler(...angles)));
    g.translate(...center);
    const p = g.attributes.position;
    const size = name === "Occlusion" ? 4 : 3;
    const colors = new Float32Array(p.count * size);
    const fixed = typeof color === "function" ? null : new T.Color(color).toArray();
    const point = V();
    for (let i = 0; i < p.count; i++) colors.set(fixed ?? color(point.fromBufferAttribute(p, i)), i * size);
    g.setAttribute("color", new T.BufferAttribute(colors, size));
    g.applyMatrix4(matrix);
    if (!g.index) g.setIndex(Array.from({ length: p.count }, (_, i) => i));
    pieces.get(name).push(g);
  }
  function box(x, y, z, w, h, d, c, r = 0, rot = [0, 0, 0], name = group) {
    add(r ? new RoundedBoxGeometry(w, h, d, 1, r) : unitBox.clone().scale(w, h, d), c, [x, y, z], rot, name);
  }
  function tube(from, to, r, c, top = r, sides = 12, name = group) {
    const dir = V(...to).sub(V(...from)),
      center = dir
        .clone()
        .multiplyScalar(0.5)
        .add(V(...from));
    const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
    if (!shafts.has(sides)) shafts.set(sides, new T.CylinderGeometry(1, 1, 1, sides));
    const geometry =
      top === r
        ? shafts.get(sides).clone().scale(r, dir.length(), r)
        : new T.CylinderGeometry(top, r, dir.length(), sides);
    add(geometry, c, center.toArray(), q, name);
  }
  function ball(x, y, z, r, c, scale = [1, 1, 1], name = group) {
    // A lens or fastener is only a few pixels even in the closest shot.
    const edges = r < 0.012 ? 7 : r < 0.04 ? 10 : r > 1 ? 24 : 16;
    if (!spheres.has(edges)) spheres.set(edges, new T.SphereGeometry(1, edges, Math.ceil(edges * 0.64)));
    add(
      spheres
        .get(edges)
        .clone()
        .scale(...scale.map((s) => s * r)),
      c,
      [x, y, z],
      [0, 0, 0],
      name,
    );
  }
  function wire(points, r, c) {
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map((a) => V(...a))), 12, r, 6), c);
  }
  function grid(nx, ny, surface, c, name = group) {
    const p = [],
      id = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const a = p.length / 3;
        p.push(...surface(i / nx, j / ny));
        const b = a - nx - 1;
        if (i && j) id.push(b - 1, b, a, b - 1, a, a - 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setIndex(id);
    g.computeVertexNormals();
    add(g, c, [0, 0, 0], [0, 0, 0], name);
  }
  function shade(x, y, z, w, d, alpha = 0.4) {
    grid(
      12,
      8,
      (i, j) => [x + (i - 0.5) * w, y, z + (0.5 - j) * d],
      (p) => {
        const dist = (((p.x - x) * 2) / w) ** 4 + (((p.z - z) * 2) / d) ** 4;
        return [0.02, 0.013, 0.006, Math.max(0, 1 - dist) ** 2 * alpha];
      },
      "Occlusion",
    );
  }
  function light(x, y, z, w, h, d, c = "#fff6d9") {
    box(x, y, z, w, h, d, c, 0, [0, 0, 0], "LED");
  }
  function cabinet(x, y, z, w, h, d, count) {
    box(x, y + 0.08, z, w - 0.13, 0.16, d - 0.1, grey);
    box(x, y + h * 0.5 + 0.04, z, w, h - 0.1, d, stone, 0.021);
    box(x, y + h, z, w + 0.035, 0.073, d + 0.03, wood, 0.015);
    for (let i = 0; i < count; i++) {
      const cx = x + ((i - (count - 1) * 0.5) * w) / count;
      const face = z + d * 0.5;
      box(cx, y + h / 2 + 0.035, face, w / count - 0.014, h - 0.16, 0.041, white, 0.012);
      box(cx, y + h - 0.112, face + 0.021, (w / count) * 0.3, 0.016, 0.018, silver, 0.005);
    }
  }
  function plant(x, y, z, s) {
    frame([x, y, z], [0, 0, 0], s, () => {
      tube([0, 0, 0], [0, 0.34, 0], 0.2, stone, 0.24, 22);
      tube([0, 0.34, 0], [0, 0.346, 0], 0.215, "#48392b", 0.215, 22);
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4,
          length = 0.34 + 0.112 * (i % 4),
          h = 0.32 + 0.1 * (i % 5);
        const color = ["#548847", "#73994a", "#376f50", "#86a853"][i % 4];
        frame([0, 0.325, 0], [0, a, 0], 1, () => {
          tube([0, 0, 0], [length * 0.38, h * 0.72, 0], 0.009, "#588245", 0.005, 5);
          grid(
            4,
            7,
            (u, t) => {
              const v = (u - 0.5) * 2,
                l = Math.sin(pi * t) ** 0.55;
              return [
                length * (0.38 + 0.68 * t + 0.08 * v * v * l),
                h * (0.71 + 0.28 * Math.sin(t * pi * 0.97)) -
                  0.16 * t * t +
                  0.086 * l * (v * v - 0.5) +
                  0.034 * v * l,
                l * v * 0.141,
              ];
            },
            (p) => new T.Color(color).multiplyScalar(0.7 + Math.abs(p.z) * 3).toArray(),
            "Leaves",
          );
        });
      }
    });
  }
  // The two work areas share a clear central aisle.
  grid(
    22,
    18,
    (u, v) => [(u - 0.5) * 21, -0.013, 11 - v * 22],
    (p) => {
      const shade = Math.min(1, 0.46 + Math.max(0, p.z + 3.5) * 0.16);
      return new T.Color("#b7b5b3").multiplyScalar(shade).toArray();
    },
  );
  for (let i = 0; i < 3; i++) {
    const start = -4.1 + i * 1.86;
    grid(
      6,
      4,
      (u, v) => [start + u * 1.63 + v * 2.6, -0.008, 3.3 - u * 0.62 - v * 6.6],
      (p) => {
        const t = (p.x - start + 0.394 * (p.z - 3.3)) / 1.386;
        return [1, 0.87, 0.61, Math.min(1, Math.max(0, Math.min(t, 1 - t) * 8)) * 0.51];
      },
      "Occlusion",
    );
  }
  for (let i = -6; i <= 6; i++) {
    box(1.42 * i, -0.011, 0, 0.009, 0.001, 20, "#aeb4bd");
    box(0, -0.011, 1.42 * i, 20, 0.001, 0.009, "#aeb4bd");
  }
  // Front bay. A broad window is centered on the workstation. The jambs
  // and the sill frame the view instead of putting lettering on the wall.
  const wall = "#e2e6eb";
  for (const [x, w] of [
    [-5.4, 3.42],
    [3.91, 2.93],
  ]) {
    grid(
      6,
      38,
      (u, v) => [x + w * (u - 0.5), v * 7.25, -4.61],
      (p) => new T.Color(wall).lerp(new T.Color("#75c5ff"), Math.exp(-Math.abs(p.y - 4.99) * 4)).toArray(),
    );
  }
  box(-0.62, 0.65, -4.68, 6.23, 1.31, 0.14, white);
  box(-0.62, 5.84, -4.68, 6.23, 2.32, 0.14, white);
  box(-0.62, 1.33, -4.53, 6.39, 0.11, 0.35, warm, 0.022);
  box(-0.62, 4.7, -4.54, 6.39, 0.116, 0.26, white, 0.02);
  for (const x of [-3.71, 2.47]) {
    box(x, 3, -4.54, 0.137, 3.45, 0.24, white, 0.02);
    box(x + (-0.62 - x) * 0.026, 3, -4.586, 0.041, 3.3, 0.075, grey);
  }
  for (const x of [-2.35, 1.11]) box(x, 3, -4.59, 0.055, 3.37, 0.092, grey, 0.012);
  for (const side of [-1, 1]) {
    const x = side === 1 ? 5.36 : -7.06;
    box(x + side * 0.055, 3.5, 1.59, 0.11, 7, 12.46, wall);
    for (let i = 0; i < 8; i++) box(x, 2.63, -4.22 + 1.52 * i, 0.018, 4.9, 0.014, stone);
    light(x - side * 0.066, 4.98, 1.6, 0.09, 0.051, 12.46, "#90daff");
    box(x - side * 0.06, 5.08, 1.6, 0.25, 0.13, 12.5, white);
    box(x - side * 0.03, 0.087, 1.63, 0.08, 0.174, 12.4, silver);
  }
  box(-0.85, 3.5, 7.72, 12.5, 7, 0.12, wall);
  box(-0.85, 6.95, 1.57, 12.5, 0.1, 12.38, white);
  for (let i = -2; i <= 2; i++) light(i * 2.15, 6.88, 1.55, 0.09, 0.04, 10.1);
  for (const z of [-4.49, 7.53]) {
    box(-0.85, 5.06, z, 12.42, 0.12, 0.29, white, 0.028);
    light(-0.85, 4.98, z, 12.42, 0.032, 0.115, "#8cd4ff");
  }
  // Daylight bench and right-hand robot cell. Books and spare parts are
  // sorted by height and share a common front edge on each shelf.
  cabinet(-4.07, 0, -3.925, 2.93, 1.51, 1.17, 3);
  cabinet(3.92, 0, -3.95, 2.6, 1.51, 1.2, 3);
  frame([4.115, 0, -1.7], [0, -pi / 2, 0], 1, () => cabinet(0, 0, 0, 3.2, 1.51, 2.21, 4));
  cabinet(-0.31, 0, -4.09, 4.42, 0.84, 0.74, 5);
  plant(-2.11, 0.881, -4.044, 0.89);
  plant(1.5, 0.881, -4.047, 0.7);
  for (let i = 0; i < 3; i++)
    box(-1.19, 0.923 + i * 0.09, -4.035, 0.638, 0.085, 0.442, [grey, white, ink][i], 0.009);
  plant(-5.99, 0, -3.66, 1.69);
  plant(4.72, 0, 1.01, 1.57);
  function library(x, y, z, w) {
    box(x, y, z, w, 1.69, 0.138, "#e7e3dc", 0.065);
    grid(
      12,
      20,
      (u, v) => [x + (u - 0.5) * (w - 0.12), y + (v - 0.5) * 1.572, z + 0.072],
      (p) => {
        const t = p.y - y;
        return new T.Color("#b8a389")
          .lerp(
            new T.Color("#ffe2ad"),
            0.92 * Math.exp(-Math.abs(t - 0.765) * 6) + 0.63 * Math.exp(-Math.abs(t + 0.035) * 7),
          )
          .toArray();
      },
    );
    for (const side of [-1, 1])
      box(x + side * (w - 0.078) * 0.5, y, z + 0.248, 0.078, 1.68, 0.538, white, 0.026);
    for (const level of [-0.795, 0, 0.795]) {
      box(x, y + level, z + 0.26, w, 0.079, 0.59, level === 0 ? wood : white, 0.03);
      if (level >= 0) light(x, y + level - 0.049, z + 0.28, w - 0.16, 0.018, 0.21);
    }
    const edge = x - w / 2 + 0.2;
    for (let j = 0; j < 7; j++) {
      const h = 0.527 - 0.025 * j;
      box(
        edge + j * 0.115,
        y + 0.04 + h / 2,
        z + 0.285,
        0.108,
        h,
        0.338,
        [grey, ink, "#6486a0", stone, white, blue, "#c2aea2"][j],
        0.008,
      );
      box(edge + j * 0.115, y + 0.126, z + 0.456, 0.066, 0.015, 0.006, white);
    }
    plant(x + w / 2 - 0.51, y + 0.042, z + 0.302, 0.728);
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 3; i++) {
        const px = edge + 0.075 + i * 0.28;
        box(px, y - 0.628 + j * 0.256, z + 0.274, 0.263, 0.249, 0.382, grey, 0.013);
        box(px, y - 0.591 + j * 0.256, z + 0.466, 0.149, 0.053, 0.006, white);
      }
      box(x + w / 2 - 0.564, y - 0.623 + j * 0.266, z + 0.285, 0.765, 0.247, 0.405, white, 0.032);
      box(x + w / 2 - 0.564, y - 0.601 + j * 0.266, z + 0.492, 0.227, 0.034, 0.016, silver, 0.006);
    }
  }
  library(3.865, 3.14, -4.528, 2.41);
  // Rear wall. The tool bench sits flush to the wall next to the parts
  // drawers. Slim metal reveals frame a sliding door in the middle.
  frame([0, 0, 7.66], [0, pi, 0], 1, () => {
    box(0.686, 1.884, 0.03, 1.948, 3.768, 0.091, silver, 0.035);
    box(0.686, 1.85, 0.095, 1.815, 3.7, 0.072, white, 0.022);
    box(0.686, 1.85, 0.138, 0.014, 3.7, 0.01, stone);
    box(1.3, 1.64, 0.145, 0.102, 0.496, 0.026, grey, 0.014);
    box(1.3, 1.64, 0.171, 0.048, 0.412, 0.045, silver, 0.011);
    light(0.686, 3.727, 0.15, 1.656, 0.036, 0.016, "#aff4ff");
    box(1.84, 1.83, 0.057, 0.153, 0.247, 0.084, black, 0.012);
    light(1.84, 1.892, 0.108, 0.087, 0.03, 0.012, mint);
    for (const x of [-4.6, -3.35, -2.1, -0.85, 2.13, 3.38, 4.63, 5.88])
      box(x, 2.43, 0.014, 0.015, 4.85, 0.017, stone);
    library(3.226, 3.108, 0.07, 2.325);
    cabinet(5.098, 0, 0.464, 1.567, 1.47, 0.84, 2);
    plant(5.065, 1.508, 0.49, 0.826);
    plant(-4.76, 0, 1.22, 1.065);
    // A backlit drafting board above the assembly station.
    box(-3.48, 3.552, 0.07, 2.923, 1.52, 0.127, white, 0.045);
    box(-3.48, 3.552, 0.145, 2.836, 1.429, 0.028, grey, 0.015);
    light(-3.48, 4.37, 0.106, 2.865, 0.036, 0.049);
  });
  // Slatted acoustic panels and an indirect light reveal on both side walls.
  for (const side of [-1, 1]) {
    const x = side === 1 ? 5.36 : -7.06;
    const z = side === 1 ? 3.52 : 0.84;
    box(x - side * 0.057, 2.497, z, 0.1, 4.98, 2.38, "#a69681");
    for (let i = 0; i < 18; i++)
      box(x - side * 0.126, 2.497, z + (i - 8.5) * 0.13, 0.071, 4.98, 0.086, wood, 0.009);
    light(x - side * 0.176, 2.48, z - 1.208, 0.041, 4.89, 0.042);
  }
  // Each working area is grouped into one pickable mesh.
  // All joint locations are computed from the source URDF. Both arms share the same local dimensions.
  const cache = new Map();
  function instrument(model, where, yaw, scale) {
    frame(where, [0, yaw, 0], scale, () => {
      for (const part of robots[model]) {
        if (part.link) {
          xArmLink(part, { frame, tube, ball });
          continue;
        }
        if (part.pad) {
          const transform = new T.Matrix4().set(...part.matrix, 0, 0, 0, 1);
          const rotation = new T.Quaternion().setFromRotationMatrix(transform);
          frame(new T.Vector3().setFromMatrixPosition(transform).toArray(), rotation, 1, () => {
            const [x, y, z] = part.pad;
            const [, height, width] = part.dimensions;
            const axis = x < 0 ? -1 : 1;
            box(x + axis * 0.00047, y, z, 0.0016, height, width, "#26313d", 0.0007);
            // Tangential camera at the root of the contact face (Supp. I-A).
            const leap = model === "cimiLeap";
            const dir = leap ? [0, -1, 0] : [0, 0, 1];
            const center = V(
              x + axis * 0.0029,
              y + (leap ? height / 2 + 0.0044 : 0),
              z - (leap ? 0 : width / 2 + 0.0044),
            );
            box(...center.toArray(), 0.0086, leap ? 0.0054 : 0.0086, leap ? 0.0086 : 0.0054, ink, 0.0009);
            const lens = (t) =>
              center
                .clone()
                .addScaledVector(V(...dir), t)
                .toArray();
            tube(lens(0.0026), lens(0.0035), 0.00315, silver, 0.0029);
            tube(lens(0.0035), lens(0.0039), 0.00232, "#193760");
          });
          continue;
        }
        const { key, color, matrix: pose } = part;
        if (!cache.has(key)) cache.set(key, shell(robots.profiles[key]));
        add(
          cache
            .get(key)
            .clone()
            .applyMatrix4(new T.Matrix4().set(...pose, 0, 0, 0, 1)),
          color,
        );
      }
    });
  }
  // Independent rear island for both generations of contact research.
  frame([2.26, 0, 5.415], [0, pi, 0], 1, () => {
    cabinet(0, 0, 0, 3.89, 1.51, 1.57, 5);
    shade(0, 0.001, 0, 4.45, 2.026, 0.44);
    group = "cimi";
    for (const x of [-1.366, -0.145]) {
      shade(x, 1.55, -0.069, 1.232, 0.91, 0.58);
      box(x, 1.619, -0.069, 1.032, 0.141, 0.733, white, 0.03);
      tube([x, 1.689, -0.069], [x, 1.768, -0.069], 0.186, grey, 0.162, 24);
      tube([x, 1.768, -0.069], [x, 1.785, -0.069], 0.162, mint, 0.162, 24);
    }
    instrument("cimiLeap", [-1.4, 1.792, -0.111], 0.14, 4.35);
    instrument("cimiWuji", [-0.143, 1.825, -0.064], -0.2, 4.44);
    box(-0.759, 1.562, 0.511, 2.06, 0.025, 0.395, grey, 0.011);
    for (let i = 0; i < 3; i++)
      tube([-1.493 + i * 0.23, 1.575, 0.512], [-1.493 + i * 0.23, 1.593, 0.512], 0.069, "#dfb76c", 0.069, 24);
    for (let i = 0; i < 3; i++)
      box(-0.51 + i * 0.225, 1.615, 0.512, 0.081, 0.081, 0.081, [blue, white, amber][i], 0.01);
    // The force display and test probe occupy the other end of this same table.
    box(1.121, 1.594, -0.599, 0.594, 0.084, 0.278, grey, 0.021);
    box(1.121, 2.16, -0.599, 0.095, 1.055, 0.066, silver, 0.014);
    frame([-2.004, 0, 3.965], [0, 0, 0], 1, () => {
      const fx = 3.13,
        fz = -3.85;
      shade(fx, 1.55, fz, 1.45, 1.04);
      box(fx, 1.607, fz, 1.23, 0.12, 0.88, silver, 0.026);
      box(fx, 1.681, fz, 1.17, 0.039, 0.83, black, 0.009);
      box(fx - 0.295, 1.99, fz - 0.24, 0.108, 0.61, 0.112, silver, 0.012);
      box(fx - 0.295, 2.302, fz - 0.212, 0.191, 0.225, 0.181, grey, 0.018);
      box(fx - 0.181, 2.346, fz - 0.03, 0.398, 0.104, 0.49, white, 0.022);
      tube([fx, 2.15, fz + 0.084], [fx, 2.36, fz + 0.084], 0.106, black, 0.099, 18);
      tube([fx, 2.022, fz + 0.084], [fx, 2.178, fz + 0.084], 0.065, silver);
      tube([fx, 1.927, fz + 0.084], [fx, 2.023, fz + 0.084], 0.082, white, 0.065);
      ball(fx, 1.923, fz + 0.084, 0.068, grey, [1, 0.7, 1]);
      box(fx, 1.72, fz + 0.08, 0.53, 0.043, 0.445, stone, 0.01);
      for (let i = -4; i <= 4; i++)
        for (let j = -3; j <= 3; j++) {
          const a = i * i + j * j;
          box(
            fx + i * 0.052,
            1.747,
            fz + 0.08 + j * 0.052,
            0.045,
            0.012,
            0.045,
            a <= 1 ? amber : a <= 4 ? mint : a <= 9 ? blue : grey,
          );
        }
      wire(
        [
          [fx, 2.38, fz + 0.08],
          [fx - 0.03, 2.625, fz - 0.084],
          [fx - 0.368, 2.59, fz - 0.26],
          [fx - 0.397, 2.18, fz - 0.28],
          [fx - 0.46, 1.71, fz - 0.27],
        ],
        0.014,
        ink,
      );
      box(3.125, 2.92, -4.525, 1.65, 0.891, 0.12, black, 0.046);
      box(3.125, 2.92, -4.446, 1.55, 0.806, 0.043, ink, 0.02);

      tube([fx, 1.928, fz + 0.084], [fx, 1.795, fz + 0.084], 0.048, grey, 0.054, 16);
      ball(fx, 1.797, fz + 0.084, 0.055, ink, [1, 0.69, 1]);
      for (let i = 0; i < 11; i++) {
        const a = (i * pi) / 5.5;
        ball(fx + 0.36 + 0.025 * Math.cos(a), 1.69, fz + 0.328 + 0.025 * Math.sin(a), 0.005, stone);
      }
    });
  });
  // Open worktop beside the window. The wrist rotates with the actual flange.
  group = "deform";
  const base = [-4.97, 1.612, -3.964],
    scale = 2.58;
  box(base[0], 1.58, base[2], 0.59, 0.066, 0.57, grey, 0.021);
  instrument("deform", base, 0, scale);
  const flange = V(...robots.flange)
    .multiplyScalar(scale)
    .add(V(...base));
  const wrist = flange.clone().add(V(0, -0.016 * scale, 0));
  tube(flange.toArray(), wrist.toArray(), 0.09, black, 0.079, 22);
  instrument("xhand", wrist.toArray(), robots.wristYaw, scale);
  const center = V(0.076, -0.122, 0)
    .multiplyScalar(scale)
    .applyAxisAngle(V(0, 1, 0), robots.wristYaw)
    .add(wrist)
    .toArray();
  const specimen = new T.SphereGeometry(0.052 * scale, 32, 24);
  const verts = specimen.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i),
      y = verts.getY(i),
      z = verts.getZ(i);
    const a = Math.exp(-((y * y + z * z) / 0.005));
    verts.setXYZ(i, x * (1 - 0.13 * a), y * (1.035 + 0.032 * Math.sin(39 * x)), z * 1.015);
  }
  specimen.computeVertexNormals();
  add(
    specimen.clone(),
    (p) => new T.Color("#fa702f").lerp(new T.Color("#ffbf60"), (p.y - center[1] + 0.14) * 3).toArray(),
    center,
  );
  for (let j = 3; j < 24; j += 3) {
    const row = Array.from({ length: 16 }, (_, i) =>
      V()
        .fromBufferAttribute(verts, j * 33 + 2 * i)
        .multiplyScalar(1.009),
    );
    add(new T.TubeGeometry(new T.CatmullRomCurve3(row, true), 32, 0.0015, 4), "#a64924", center);
  }
  for (let j = 0; j < 8; j++) {
    const row = Array.from({ length: 25 }, (_, i) =>
      V()
        .fromBufferAttribute(verts, i * 33 + 4 * j)
        .multiplyScalar(1.01),
    );
    add(new T.TubeGeometry(new T.CatmullRomCurve3(row), 24, 0.0013, 4), "#b85824", center);
  }
  box(-3.733, 1.563, -3.89, 1.876, 0.028, 0.941, "#34455d", 0.013);
  for (let i = -8; i <= 8; i++) box(-3.733 + i * 0.1, 1.58, -3.89, 0.002, 0.002, 0.84, "#718198");
  for (let i = -4; i <= 4; i++) box(-3.733, 1.58, -3.89, 1.785, 0.002, 0.002, "#718198");
  // A second, undeformed sample rests alongside the grasp.
  ball(-4.293, 1.713, -3.813, 0.134, "#ff9e4d");
  shade(-4.293, 1.582, -3.813, 0.37, 0.37, 0.64);
  shade(-3.345, 1.582, -3.61, 0.41, 0.38, 0.26);

  // ZIP: an articulated arm between two depth cameras above a gridded test field.
  group = "zip";
  box(4.55, 1.58, -1.29, 0.587, 0.066, 0.567, grey, 0.021);
  instrument("zip", [4.55, 1.612, -1.29], 0, 2.66);
  box(3.635, 1.565, -2.262, 1.147, 0.035, 1.5, "#30405a", 0.014);
  for (let i = -5; i <= 5; i++) box(3.635 + i * 0.1, 1.584, -2.262, 0.003, 0.002, 1.4, "#6f839c");
  for (let i = -7; i <= 7; i++) box(3.635, 1.584, -2.262 + i * 0.1, 1.08, 0.002, 0.003, "#6f839c");
  box(3.482, 1.699, -2.302, 0.218, 0.226, 0.218, blue, 0.014);
  tube([3.431, 1.59, -1.881], [3.431, 1.728, -1.881], 0.121, amber, 0.121, 24);
  ball(3.94, 1.699, -2.665, 0.115, "#38c1b4");
  for (const z of [-2.975, -0.779]) {
    box(4.941, 1.592, z, 0.29, 0.07, 0.217, grey, 0.015);
    box(4.941, 2.584, z, 0.062, 2.0, 0.067, silver);
    box(4.9, 2.584, z, 0.012, 2.0, 0.02, black);
  }
  box(4.94, 3.58, -1.877, 0.105, 0.088, 2.304, silver);
  box(4.882, 3.58, -1.877, 0.01, 0.032, 2.26, grey);
  for (const z of [-2.605, -1.258]) {
    box(4.53, 3.56, z, 0.87, 0.067, 0.072, silver);
    box(4.13, 3.467, z, 0.102, 0.158, 0.104, black, 0.012);
    frame([4.123, 3.35, z], [0.58, -0.83, 0], 1, () => {
      box(0, 0, 0, 0.376, 0.115, 0.096, ink, 0.026);
      for (const x of [-0.121, 0.121]) tube([x, 0, 0.05], [x, 0, 0.058], 0.036, grey, 0.036, 16);
      ball(0, 0, 0.054, 0.015, mint);
    });
  }
  group = "Shell";
  furniture({
    add,
    box,
    tube,
    frame,
    shade,
    group: (id) => {
      group = id;
    },
  });

  const result = new Map();
  for (const [name, parts] of pieces) {
    const geo = mergeGeometries(parts);
    if (name === "toolrack" || name === "Desk") {
      const { position } = geo.attributes;
      const uv = new Float32Array(2 * position.count);
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i);
        if (Math.abs(y - (name === "Desk" ? 1.338 : 0.9995)) < 0.0001) {
          uv[i * 2] = name === "Desk" ? 0.5 + x / 3.56 : 0.5 + (x + 3.15) / 1.953;
          uv[i * 2 + 1] = name === "Desk" ? 0.47 - (z + 1.098) * 0.51 : 0.46 - (z - 7.136) * 0.97;
        } else {
          uv[i * 2 + 1] = 0.98;
        }
      }
      geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
    }
    result.set(name, geo);
  }
  return result;
}
