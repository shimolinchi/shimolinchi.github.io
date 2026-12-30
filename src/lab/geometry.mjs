import layout from "./layout.json" with { type: "json" };
import { photonStation } from "./photon.mjs";
import { xArmLink, wujiAdapter, xhandAdapter } from "./xarm.mjs";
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
  const { left, right, front, back, ceiling } = layout.walls;
  const width = right - left, depth = back - front;
  const midX = (left + right) / 2, midZ = (front + back) / 2;
  // The two work areas share a clear central aisle.
  grid(
    22,
    18,
    (u, v) => [left + u * width, -0.013, back - v * depth],
    (p) => {
      const shade = Math.min(1, 0.46 + Math.max(0, p.z - front - .8) * 0.16);
      return new T.Color("#b7b5b3").multiplyScalar(shade).toArray();
    },
  );
  for (let i = 0; i < 3; i++) {
    const start = -3.64 + i * 1.55;
    grid(
      6,
      4,
      (u, v) => [start + u * 1.39 + v * 2.22, -0.008, 2.87 - u * .55 - v * 5.94],
      (p) => {
        const t = (p.x - start + (2.22 / 5.94) * (p.z - 2.87)) / (1.39 - .55 * 2.22 / 5.94);
        return [1, 0.87, 0.61, Math.min(1, Math.max(0, Math.min(t, 1 - t) * 8)) * 0.51];
      },
      "Occlusion",
    );
  }
  for (let i = -3; i <= 3; i++) {
    box(1.42 * i, -0.011, midZ, 0.009, 0.001, depth, "#aeb4bd");
    box(midX, -0.011, midZ + 1.42 * i, width, 0.001, 0.009, "#aeb4bd");
  }
  const { x: windowX, width: span, bottom, top } = layout.window;
  const low = windowX - span / 2, high = windowX + span / 2;
  const windowY = (bottom + top) / 2;
  const wall = "#e2e6eb";
  for (const [from, to] of [[left, low], [high, right]]) {
    grid(
      6,
      38,
      (u, v) => [from + u * (to - from), v * ceiling, front],
      (p) => new T.Color(wall).lerp(new T.Color("#75c5ff"), Math.exp(-Math.abs(p.y - 4.99) * 4)).toArray(),
    );
  }
  box(windowX, bottom / 2, front - .07, span + .04, bottom, .14, white);
  box(windowX, (top + ceiling) / 2, front - .07, span + .04, ceiling - top, .14, white);
  box(windowX, bottom, front + .08, span + .18, .11, .35, warm, .022);
  box(windowX, top, front + .07, span + .18, .116, .26, white, .02);
  for (const side of [-1, 1]) {
    const jamb = side === 1 ? high : low;
    box(jamb, windowY, front + .07, .137, top - bottom, .24, white, .02);
    box(jamb - side * .08, windowY, front + .024, .041, top - bottom - .1, .075, grey);
    box(windowX + side * span * .325, windowY, front + .02, .055, top - bottom - .05, .092, grey, .012);
    const x = side === 1 ? right : left;
    box(x + side * .055, ceiling / 2, midZ, .11, ceiling, depth + .12, wall);
    for (let i = 1; i < 7; i++) box(x, 2.63, front + depth * i / 7, .018, 4.9, .014, stone);
    light(x - side * .066, 4.98, midZ, .09, .051, depth, "#90daff");
    box(x - side * .06, 5.08, midZ, .25, .13, depth, white);
    box(x - side * .03, .087, midZ, .08, .174, depth, silver);
  }
  box(midX, ceiling / 2, back + .06, width, ceiling, .12, wall);
  box(midX, ceiling + .05, midZ, width, .1, depth, white);
  for (let i = -2; i <= 2; i++) light(midX + i * 1.78, ceiling - .016, midZ, .08, .03, depth - 1.64);
  for (const z of [front + .12, back - .13]) {
    box(midX, 5.06, z, width, .12, .29, white, .028);
    light(midX, 4.98, z, width, .032, .115, "#8cd4ff");
  }

  // The cabinets follow the two robot bases. A shallow return bridges
  // the space behind the desk, leaving the glazing and its sill clear.
  const benchLeft = layout.deform.x + .9;
  const benchRight = layout.zip.x - .63;
  cabinet(benchLeft, 0, layout.deform.z + .039, 2.93, 1.51, 1.17, 3);
  cabinet(benchRight, 0, layout.zip.z - 2.66, 2.6, 1.51, 1.2, 3);
  frame([layout.zip.x - .435, 0, layout.zip.z - .41], [0, -pi / 2, 0], 1, () =>
    cabinet(0, 0, 0, 3.2, 1.51, 2.21, 4)
  );
  const bayLeft = benchLeft + 1.51, bayRight = benchRight - 1.345;
  cabinet((bayLeft + bayRight) / 2, 0, front + .64, bayRight - bayLeft, .84, .93, 4);
  plant(-.99, .881, front + .68, .78);
  plant(1.23, .881, front + .68, .64);
  for (let i = 0; i < 3; i++)
    box(-.12, .923 + i * .09, front + .66, .638, .085, .442, [grey, white, ink][i], .009);
  plant(left + .79, 0, -1.38, 1.02);
  plant(right - 1.02, 0, 2.13, 1.15);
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
    plant(x + w / 2 - 0.51, y + 0.042, z + 0.365, 0.548);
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
  library(3.122, 3.09, front + .082, 2.30);
  // Rear wall. The tool bench sits flush to the wall next to the parts
  // drawers. Slim metal reveals frame a sliding door in the middle.
  frame([0, 0, back], [0, pi, 0], 1, () => {
    box(1.014, 1.884, 0.03, 1.8, 3.768, 0.091, silver, 0.035);
    box(1.014, 1.85, 0.095, 1.68, 3.7, 0.072, white, 0.022);
    box(1.014, 1.85, 0.138, 0.014, 3.7, 0.01, stone);
    box(1.615, 1.64, 0.145, 0.102, 0.496, 0.026, grey, 0.014);
    box(1.615, 1.64, 0.171, 0.048, 0.412, 0.045, silver, 0.011);
    light(1.014, 3.727, 0.15, 1.656, 0.036, 0.016, "#aff4ff");
    box(1.99, 1.83, 0.057, 0.153, 0.247, 0.084, black, 0.012);
    light(1.99, 1.892, 0.108, 0.087, 0.03, 0.012, mint);
    for (const x of [-4.25, -3.2, -2.15, -1.10, 0, 2.08, 3.24, 4.4])
      box(x, 2.43, 0.014, 0.015, 4.85, 0.017, stone);
    library(-layout.toolrack.x, 3.108, 0.07, 2.325);
    // A backlit drafting board above the assembly station.
    const { x, y, width: w } = layout.drawing;
    box(-x, y, .07, w + .114, w / 2 + .115, .127, white, .045);
    box(-x, y, .145, w + .026, w / 2 + .024, .028, grey, .015);
    light(-x, y + w / 4 + .116, .106, w + .055, .036, .049);
  });
  // A parts trolley occupies the short wall between the two benches.
  frame([left + .72, 0, .92], [0, pi / 2, 0], 1, () => {
    cabinet(0, 0, 0, 1.56, 1.12, .98, 2);
    box(0, 1.18, 0, 1.32, .046, .74, "#485869", .02);
    for (const x of [-.6, .015, .6]) box(x, 1.229, 0, .036, .057, .68, silver, .008);
    for (const z of [-.323, .323]) box(0, 1.229, z, 1.23, .057, .034, silver, .008);
    for (const x of [-.435, -.15]) for (const z of [-.16, .16]) {
      tube([x, 1.203, z], [x, 1.283, z], .102, silver, .102, 14);
      tube([x, 1.283, z], [x, 1.306, z], .074, stone, .074, 14);
      tube([x, 1.306, z], [x, 1.307, z], .031, grey, .031, 8);
    }
    for (const [z, color] of [[-.18, blue], [0, grey], [.18, silver]]) {
      tube([.09, 1.26, z], [.55, 1.26, z], .032, silver, .032, 8);
      tube([.275, 1.26, z], [.56, 1.26, z], .057, color, .057, 10);
    }
  });
  // Short return against the wall, outside the tool cabinet drawer swing.
  frame([left + .5, 0, 3.02], [0, pi / 2, 0], 1, () => {
    cabinet(0, 0, 0, 1.57, .96, .74, 2);
    for (const [x, count] of [[-.37, 2], [.37, 1]]) {
      for (let i = 0; i < count; i++) {
        const h = 1.092 + .20 * i;
        box(x, h, 0, .658, .19, .53, white, .035);
        box(x, h + .025, 0, .66, .016, .532, grey, .007);
        box(x, h, .269, .174, .067, .018, silver, .008);
      }
    }
  });
  // Slatted acoustic panels and an indirect light reveal on both side walls.
  for (const side of [-1, 1]) {
    const x = side === 1 ? right : left;
    const z = side === 1 ? 2.26 : .85;
    box(x - side * 0.057, 2.497, z, 0.1, 4.98, 2.38, "#a69681");
    for (let i = 0; i < 18; i++)
      box(x - side * 0.126, 2.497, z + (i - 8.5) * 0.13, 0.071, 4.98, 0.086, wood, 0.009);
    light(x - side * 0.176, 2.48, z - 1.208, 0.041, 4.89, 0.042);
  }
  // Each working area is grouped into one pickable mesh.
  // All joint locations are computed from the source URDF. Both arms share the same local dimensions.
  const cache = new Map();
  function instrument(model, where, yaw, scale, mount) {
    frame(where, [0, yaw, 0], scale, () => {
      for (const part of robots[model]) {
        if (part.link) {
          xArmLink(part, { frame, tube, ball }, mount);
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
  // A ray through the gap between fingers should still pick the hand in
  // overview. Measure just the mounted hand, before merging the workbench.
  const handBounds = new Map();
  function mountedHand(model) {
    const parts = pieces.get(group);
    const start = parts.length;
    // Profiles are in metres, the end assembly uses millimetres.
    instrument(model, [0, 0, 0], 0, 1000);
    const bounds = new T.Box3();
    for (let i = start; i < parts.length; i++) {
      parts[i].computeBoundingBox();
      bounds.union(parts[i].boundingBox);
    }
    handBounds.set(group, bounds);
  }
  // Independent rear island for both generations of contact research.
  frame([layout.cimi.x, 0, layout.cimi.z], [0, pi, 0], 1, () => {
    cabinet(0, 0, 0, 3.89, 1.51, 1.57, 5);
    shade(0, 0.001, 0, 4.45, 2.026, 0.44);
    group = "cimi";
    for (const x of [-1.366, -0.145]) {
      shade(x, 1.55, -0.069, 1.232, 0.91, 0.58);
      box(x, 1.619, -0.069, 1.032, 0.141, 0.733, white, 0.03);
      tube([x, 1.689, -0.069], [x, 1.768, -0.069], 0.186, grey, 0.162, 24);
      tube([x, 1.768, -0.069], [x, 1.785, -0.069], 0.162, mint, 0.162, 24);
    }
    // Register the bottom face of each palm to its stand before yawing
    // around the vertical axis. LEAP has a flat foot, Wuji has locating tabs.
    frame([-1.366, 1.785, -0.069], [0, 0.08, 0], 4.35, () => {
      box(0, 0.003, 0, 0.094, 0.006, 0.043, silver, 0.001);
      instrument("cimiLeap", [-0.007, 0.008, -0.00909], 0, 1);
    });
    frame([-0.145, 1.785, -0.069], [0, -0.08, 0], 4.44, () => {
      tube([0, 0, 0], [0, 0.005, 0], 0.030, silver, 0.025, 24);
      for (const sign of [-1, 1]) {
        box(0, 0.0095, sign * 0.0175, 0.038, 0.009, 0.008, grey, 0.001);
      }
      instrument("cimiWuji", [0.00037, 0.014, 0], 0, 1);
    });
    box(-0.759, 1.562, 0.511, 2.06, 0.025, 0.395, grey, 0.011);
    for (let i = 0; i < 3; i++)
      tube([-1.493 + i * 0.23, 1.575, 0.512], [-1.493 + i * 0.23, 1.593, 0.512], 0.069, "#dfb76c", 0.069, 24);
    for (let i = 0; i < 3; i++)
      box(-0.51 + i * 0.225, 1.615, 0.512, 0.081, 0.081, 0.081, [blue, white, amber][i], 0.01);
    photonStation({frame,add,tube,box,shade,selectGroup: name => {group=name;}});
  });
  // The compression axis passes between the thumb and the opposing fingers.
  // Keep the surface and its grid in the same frame throughout the grasp.
  function heldSample() {
    const center = [76.353, -0.076, 123.075];
    const axis = V(0.58, 0.10, -0.809).normalize();
    const specimen = new T.SphereGeometry(52, 32, 24);
    const verts = specimen.attributes.position;
    for (let i = 0; i < verts.count; i++) {
      const c = verts.getX(i) / 52;
      const pinch = 0.13 * Math.exp(-(1 - c * c) / 0.26);
      const radial = 1 / Math.sqrt((c / (1 - pinch)) ** 2 + (1 - c * c) / 1.018 ** 2);
      verts.setXYZ(i, verts.getX(i) * radial, verts.getY(i) * radial, verts.getZ(i) * radial);
    }
    specimen.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(1, 0, 0), axis));
    specimen.computeVertexNormals();
    const ink = "#a64924";
    const point = (i) => V().fromBufferAttribute(verts, i).multiplyScalar(1.009);
    for (let j = 3; j < 24; j += 3) {
      const row = Array.from({ length: 16 }, (_, i) => point(j * 33 + 2 * i));
      add(new T.TubeGeometry(new T.CatmullRomCurve3(row, true), 32, 0.58, 4), ink, center);
    }
    for (let j = 0; j < 8; j++) {
      const row = Array.from({ length: 25 }, (_, i) => point(i * 33 + 4 * j));
      add(new T.TubeGeometry(new T.CatmullRomCurve3(row), 24, 0.5, 4), ink, center);
    }
    const orange = new T.Color("#fa702f"), amber = new T.Color("#ffbf60");
    add(specimen, (p) => orange.clone().lerp(amber, (center[2] - p.z + 53) / 112).toArray(), center);
  }

  // Open worktop beside the window. The wrist rotates with the actual flange.
  frame([layout.deform.x, 0, layout.deform.z], [0, 0, 0], 1, () => {
    group = "deform";
    const base = [0, 1.612, 0],
      scale = 2.58;
    box(base[0], 1.58, base[2], 0.59, 0.066, 0.57, grey, 0.021);
    instrument("deform", base, 0, scale, () => {
      xhandAdapter({ tube, frame }, () => {
        mountedHand("xhand");
        heldSample();
      });
    });
    box(1.237, 1.563, 0.074, 1.876, 0.028, 0.941, "#34455d", 0.013);
    for (let i = -8; i <= 8; i++) box(1.237 + i * 0.1, 1.58, 0.074, 0.002, 0.002, 0.84, "#718198");
    for (let i = -4; i <= 4; i++) box(1.237, 1.58, 0.074, 1.785, 0.002, 0.002, "#718198");
    // A second, undeformed sample rests alongside the grasp.
    ball(0.677, 1.713, 0.151, 0.134, "#ff9e4d");
    shade(0.677, 1.582, 0.151, 0.37, 0.37, 0.64);
    shade(1.6, 1.582, 0.35, 0.41, 0.38, 0.26);
  });

  // ZIP: an articulated arm between two depth cameras above a gridded test field.
  frame([layout.zip.x, 0, layout.zip.z], [0, 0, 0], 1, () => {
    group = "zip";
    box(0, 1.58, 0, 0.587, 0.066, 0.567, grey, 0.021);
    instrument("zip", [0, 1.612, 0], 0, 2.66, () => {
      wujiAdapter({ add, box, tube });
      mountedHand("zipHand");
    });
    box(-0.915, 1.565, -0.972, 1.147, 0.035, 1.5, "#30405a", 0.014);
    for (let i = -5; i <= 5; i++) box(-0.915 + i * 0.1, 1.584, -0.972, 0.003, 0.002, 1.4, "#6f839c");
    for (let i = -7; i <= 7; i++) box(-0.915, 1.584, -0.972 + i * 0.1, 1.08, 0.002, 0.003, "#6f839c");
    box(-1.068, 1.699, -1.012, 0.218, 0.226, 0.218, blue, 0.014);
    tube([-1.119, 1.59, -0.591], [-1.119, 1.728, -0.591], 0.121, amber, 0.121, 24);
    ball(-0.61, 1.699, -1.375, 0.115, "#38c1b4");
    for (const z of [-1.685, 0.511]) {
      box(0.391, 1.592, z, 0.29, 0.07, 0.217, grey, 0.015);
      box(0.391, 2.584, z, 0.062, 2.0, 0.067, silver);
      box(0.35, 2.584, z, 0.012, 2.0, 0.02, black);
    }
    box(0.39, 3.58, -0.587, 0.105, 0.088, 2.304, silver);
    box(0.332, 3.58, -0.587, 0.01, 0.032, 2.26, grey);
    for (const z of [-1.315, 0.032]) {
      box(-0.02, 3.56, z, 0.87, 0.067, 0.072, silver);
      box(-0.42, 3.467, z, 0.102, 0.158, 0.104, black, 0.012);
      frame([-0.427, 3.35, z], [0.58, -0.83, 0], 1, () => {
        box(0, 0, 0, 0.376, 0.115, 0.096, ink, 0.026);
        for (const x of [-0.121, 0.121]) tube([x, 0, 0.05], [x, 0, 0.058], 0.036, grey, 0.036, 16);
        ball(0, 0, 0.054, 0.015, mint);
      });
    }
  });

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
    if (handBounds.has(name)) geo.userData.handBounds = handBounds.get(name);
    if (name === "toolrack" || name === "Desk") {
      const { position } = geo.attributes;
      const uv = new Float32Array(2 * position.count);
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i);
        if (Math.abs(y - (name === "Desk" ? 1.338 : 0.9995)) < 0.0001) {
          uv[i * 2] = name === "Desk" ? 0.5 + x / 3.56 : 0.5 + (x - layout.toolrack.x) / 1.953;
          uv[i * 2 + 1] = name === "Desk" ? 0.47 - (z + 1.098) * 0.51 : 0.46 - (z - layout.toolrack.z) * 0.97;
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
