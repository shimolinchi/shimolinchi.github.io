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
  // Room envelope. A window on the left occupies the gap in the rear wall.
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
    const start = -5.7 + i * 1.86;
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
  grid(
    12,
    54,
    (u, v) => [-2.75 + u * 9.9, v * 7.3, -4.61],
    (p) => {
      const edge = Math.exp(-Math.abs(p.y - 4.98) * 4.5);
      return new T.Color("#e1e2e4").lerp(new T.Color("#62b9ff"), edge).toArray();
    },
  );
  box(-4.9, 0.49, -4.68, 4.4, 0.98, 0.14, white);
  box(-4.9, 6.12, -4.68, 4.4, 2.3, 0.14, white);
  box(-4.9, 1.04, -4.54, 4.45, 0.12, 0.34, warm, 0.025);
  for (const x of [-7, -5.52, -2.75]) box(x, 3, -4.59, 0.07, 4, 0.11, grey, 0.012);
  box(-2.67, 2.96, -4.5, 0.15, 4.18, 0.29, white, 0.04);
  box(-0.4, 5.06, -4.54, 13.4, 0.12, 0.39, white, 0.031);
  light(-0.4, 4.98, -4.49, 13.4, 0.028, 0.11, "#8cd4ff");
  // Recessed honey-colored display wall and cove lights.
  box(-0.041, 2.94, -4.49, 5.05, 2.74, 0.26, "#dedad4", 0.12);
  grid(
    21,
    19,
    (u, v) => [-2.48 + u * 4.88, 1.63 + v * 2.57, -4.35],
    (p) => {
      const glow = Math.exp(-(4.2 - p.y) * 4.1) + 0.37 * Math.exp(-Math.abs(2.38 - p.y) * 6);
      return new T.Color("#bba997").lerp(new T.Color("#ffde96"), glow).toArray();
    },
  );
  box(-0.04, 4.23, -4.16, 5.01, 0.12, 0.77, white, 0.048);
  light(-0.04, 4.16, -4.02, 4.83, 0.025, 0.27);
  for (const x of [-2.51, 2.43]) box(x, 2.9, -4.13, 0.103, 2.7, 0.67, white, 0.038);
  // Quarter-round returns between the side reveals and overhead light.
  for (const side of [-1, 1]) {
    const edge = side === 1 ? 2.38 : -2.46,
      r = 0.34;
    const corner = (t) => [
      edge - side * r * (1 - Math.sin((t * pi) / 2)),
      4.17 - r * (1 - Math.cos((t * pi) / 2)),
    ];
    grid(
      12,
      1,
      (u, v) => {
        const [x, y] = corner(side === 1 ? u : 1 - u);
        return [x, y, -4.365 + 0.57 * v];
      },
      warm,
    );
    grid(
      12,
      1,
      (u, v) => {
        const [x, y] = corner(side === 1 ? u : 1 - u);
        return [x + v * (edge - x), y + v * (4.17 - y), -3.795];
      },
      white,
    );
  }
  box(-0.04, 2.43, -4.03, 4.97, 0.07, 0.71, wood, 0.022);
  light(-0.04, 2.387, -3.972, 4.83, 0.018, 0.22);
  for (let i = 0; i < 7; i++) {
    const h = 0.36 + 0.045 * (i % 4);
    box(
      0.65 + i * 0.122,
      2.461 + h / 2,
      -4.03,
      0.113,
      h,
      0.33,
      [grey, ink, stone, "#d4baa2", blue][i % 5],
      0.008,
    );
    box(0.65 + i * 0.122, 2.53, -3.862, 0.079, 0.016, 0.009, white);
  }
  plant(1.93, 2.47, -4.01, 0.75);
  shade(1.93, 2.471, -4.01, 0.56, 0.42);
  // Two trailing vines with alternating folded leaves.
  for (let i = 0; i < 2; i++) {
    const x = 1.91 + i * 0.203;
    const stem = new T.CatmullRomCurve3(
      [
        [x, 2.71, -3.94],
        [x + 0.06, 2.8, -3.76],
        [x + 0.115, 2.497, -3.58],
        [x + 0.09, 1.96 + i * 0.246, -3.543],
      ].map((a) => V(...a)),
    );
    add(new T.TubeGeometry(stem, 16, 0.009, 5), "#547644");
    for (let j = 0; j < 7 - i * 2; j++) {
      const side = j % 2 ? 1 : -1;
      const p = stem.getPointAt(0.28 + (0.68 * j) / (6 - i * 2));
      const length = 0.157 - j * 0.008;
      grid(
        4,
        6,
        (u, v) => {
          const edge = (u - 0.5) * 2,
            width = edge * Math.sin(pi * v ** 0.74) ** 0.78;
          return [
            p.x + length * (0.71 * v * side + 0.399 * width),
            p.y + length * (-v + 0.243 * width * side),
            p.z + 0.08 * v + 0.024 * width * width,
          ];
        },
        ["#3e7132", "#799642", "#62903d"][j % 3],
        "Leaves",
      );
    }
  }
  cabinet(-0.03, 0, -3.973, 5.0, 1.51, 1.07, 6);
  cabinet(-4.07, 0, -3.925, 2.93, 1.51, 1.17, 3);
  cabinet(3.86, 0, -3.95, 2.72, 1.51, 1.2, 3);
  frame([4.17, 0, -1.7], [0, -pi / 2, 0], 1, () => cabinet(0, 0, 0, 3.2, 1.51, 2.14, 4));
  grid(
    18,
    34,
    (u, v) => [5.36, v * 7.3, -5 + u * 14],
    (p) => {
      const edge = Math.exp(-Math.abs(p.y - 4.98) * 4.4);
      return new T.Color("#d6dae3").lerp(new T.Color("#79bfff"), edge).toArray();
    },
  );
  for (let i = 0; i < 8; i++) box(5.34, 2.69, -4.3 + i * 1.24, 0.012, 5.06, 0.014, stone);
  box(5.24, 5.06, 0, 0.32, 0.12, 16, white, 0.03);
  light(5.21, 4.98, 0, 0.14, 0.028, 16, "#8cd4ff");

  plant(-4.95, 0, -1.34, 1.44);
  plant(4.52, 0, 1.24, 1.86);
  // Behind the seated figure, visible on reverse shots.
  box(0, 3.5, 7.72, 22, 7, 0.1, "#eef1f5");
  box(-7.12, 3.5, 1.56, 0.12, 7, 12.5, white);
  for (const x of [-3.6, -2.25, -0.9, 0.45, 1.8, 3.15]) box(x, 3.5, 7.653, 0.012, 7, 0.015, stone);
  light(0, 3.78, 7.61, 15, 0.04, 0.03, "#c0ebff");
  box(0, 0.11, 7.6, 16, 0.2, 0.14, silver);
  plant(2.94, 0, 6.42, 1.87);
  shade(2.94, 0.001, 6.42, 1.56, 1.48);
  box(-3.2, 0.65, 7.08, 3.6, 1.3, 0.78, stone, 0.03);
  box(-3.2, 1.33, 7.08, 3.69, 0.077, 0.8, wood, 0.022);
  plant(-2.18, 1.38, 7.08, 1.14);
  for (let j = 0; j < 6; j++)
    box(-3.78 + j * 0.143, 1.645, 7.08, 0.135, 0.54, 0.46, [grey, ink, white, blue][j % 4], 0.01);
  box(0, 6.95, 1.57, 16, 0.1, 12.38, white);
  for (let i = -2; i <= 2; i++) light(i * 2.15, 6.88, -0.7, 0.09, 0.04, 6.9);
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
  group = "cimi";
  for (const x of [-1.91, -0.73]) {
    shade(x, 2.466, -3.984, 0.99, 0.64, 0.42);
    box(x, 2.537, -3.984, 0.886, 0.142, 0.59, white, 0.036);
    box(x, 2.54, -3.688, 0.738, 0.113, 0.008, "#e2e7ea", 0.004);
    tube([x, 2.608, -3.984], [x, 2.648, -3.984], 0.166, grey, 0.142, 20);
    tube([x, 2.648, -3.984], [x, 2.66, -3.984], 0.142, mint, 0.142, 20);
  }
  instrument("leap", [-1.794, 3.026, -4.041], 0.19, 3.69);
  instrument("wuji", [-0.73, 2.696, -3.984], -0.28, 4.16);
  // Force: a small pressure probe and sensor array on an isolated bench.
  group = "force";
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
  box(3.394, 2.99, -4.525, 1.65, 0.891, 0.12, black, 0.046);
  box(3.394, 2.99, -4.446, 1.55, 0.806, 0.043, ink, 0.02);

  tube([fx, 1.928, fz + 0.084], [fx, 1.795, fz + 0.084], 0.048, grey, 0.054, 16);
  ball(fx, 1.797, fz + 0.084, 0.055, ink, [1, 0.69, 1]);
  for (let i = 0; i < 11; i++) {
    const a = (i * pi) / 5.5;
    ball(fx + 0.36 + 0.025 * Math.cos(a), 1.69, fz + 0.328 + 0.025 * Math.sin(a), 0.005, stone);
  }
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
  box(3.74, 1.565, -2.262, 1.147, 0.035, 1.5, "#30405a", 0.014);
  for (let i = -5; i <= 5; i++) box(3.74 + i * 0.1, 1.584, -2.262, 0.003, 0.002, 1.4, "#6f839c");
  for (let i = -7; i <= 7; i++) box(3.74, 1.584, -2.262 + i * 0.1, 1.08, 0.002, 0.003, "#6f839c");
  box(3.482, 1.699, -2.302, 0.218, 0.226, 0.218, blue, 0.014, [0, 0.2, 0]);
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
  // Small objects, spare parts and books on the low bench.
  group = "Shell";
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 4; i++) {
      box(-2.16 + i * 0.252, 1.66 + j * 0.221, -3.91, 0.238, 0.207, 0.445, grey, 0.019);
      box(-2.16 + i * 0.252, 1.684 + j * 0.221, -3.682, 0.128, 0.053, 0.012, stone);
    }
  for (let j = 0; j < 3; j++)
    box(-0.435, 1.598 + j * 0.094, -3.923, 0.598, 0.083, 0.48, [ink, stone, grey][j], 0.011, [0, 0.13 * j, 0]);
  for (let j = 0; j < 2; j++) {
    const x = 1.76;
    box(x, 1.68 + j * 0.27, -3.905, 0.72, 0.246, 0.625, "#e3e7ec", 0.044);
    box(x, 1.68 + j * 0.27, -3.587, 0.222, 0.04, 0.019, grey, 0.008);
  }
  plant(0.54, 1.55, -3.904, 0.52);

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
          uv[i * 2] = name === "Desk" ? 0.5 + x / 3.56 : 0.5 + (x + 2.967) / 1.953;
          uv[i * 2 + 1] = name === "Desk" ? 0.47 - (z + 1.098) * 0.51 : 0.46 - (z + 1.441) * 0.97;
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
