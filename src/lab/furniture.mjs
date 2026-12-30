import layout from "./layout.json" with { type: "json" };
import * as T from "three";
const porcelain = "#f7f8fb",
  frost = "#dfe6ef",
  brushed = "#a0adbd",
  slate = "#374559",
  rubber = "#1b2532";
const maple = "#dcb487",
  cyan = "#358cfc";
const halfPi = Math.PI / 2;

// An extruded radius stays constant even on the thin desktop and fascia.
function profile(width, height, depth, radius) {
  const x = width / 2,
    y = height / 2;
  const s = new T.Shape();
  s.absarc(x - radius, -y + radius, radius, -halfPi, 0, false);
  s.absarc(x - radius, y - radius, radius, 0, halfPi, false);
  s.absarc(-x + radius, y - radius, radius, halfPi, Math.PI, false);
  s.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI + halfPi, false);
  return new T.ExtrudeGeometry(s, { curveSegments: 3, steps: 1, depth, bevelEnabled: false }).translate(
    0,
    0,
    -depth / 2,
  );
}

export function furniture({ add, box, tube, frame, shade, group }) {
  const slab = (x, y, z, w, h, d, r, c) => add(profile(w, d, h, r), c, [x, y, z], [-halfPi, 0, 0]);
  const face = (x, y, z, w, h, d, r, c) => add(profile(w, h, d, r), c, [x, y, z]);
  function bank(x, z, width, depth, heights, split = false) {
    const height = heights.reduce((a, b) => a + b, 0);
    const bottom = 0.108,
      front = z + depth / 2;
    // Recessed shadow plinth and a single folded wrap around the sides.
    slab(x, 0.054, z, width - 0.126, 0.108, depth - 0.138, 0.066, slate);
    face(x, bottom + height / 2, z, width, height, depth, 0.059, frost);
    face(x, bottom + height / 2, front + 0.002, width - 0.054, height - 0.058, 0.016, 0.032, slate);
    const drawer = (cx, cy, w, h) => {
      face(cx, cy, front + 0.027, w, h, 0.042, 0.022, porcelain);
      const py = cy + h * 0.5 - 0.055;
      face(cx, py, front + 0.049, w * 0.56, 0.024, 0.004, 0.011, greyHandle);
      box(cx, py + 0.012, front + 0.055, w * 0.57, 0.01, 0.017, brushed, 0.004);
    };
    const greyHandle = "#6c7988";
    const drawerWidth = split ? width * 0.59 : width - 0.072;
    const left = x - width * 0.5 + 0.036;
    let y = bottom + 0.036;
    for (const h of heights) {
      const dh = (h * (height - 0.072)) / height;
      drawer(left + drawerWidth * 0.5, y + dh * 0.5, drawerWidth, dh - 0.013);
      y += dh;
    }
    if (split) {
      const w = width - 0.086 - drawerWidth;
      drawer(left + drawerWidth + 0.014 + w * 0.5, bottom + height / 2, w, height - 0.085);
    }
    box(x + width * 0.5 - 0.112, bottom + height - 0.094, front + 0.05, 0.053, 0.011, 0.006, cyan);
    shade(x, 0.001, z, width * 1.3, depth * 1.25, 0.36);
  }
  // Low-profile chair mat, just above the tile joints and under the foot shadows.
  slab(0, -.0058, -.2, 4.15, .002, 3.78, .26, "#8e9da9");
  slab(0, -.0036, -.2, 4.10, .002, 3.73, .24, "#b0bdc7");
  group("Desk");
  // Cable raceway, steel apron and a replaceable pale maple work surface.
  slab(0, 1.313, -1.098, 3.56, 0.05, 1.797, 0.158, maple);
  slab(0, 1.275, -1.098, 3.538, 0.028, 1.776, 0.154, porcelain);
  slab(0, 1.25, -1.098, 3.404, 0.024, 1.655, 0.136, slate);
  bank(-1.185, -1.1, 0.796, 1.388, [0.466, 0.372, 0.292]);
  box(0.242, 1.164, -1.727, 2.42, 0.137, 0.224, brushed, 0.023);
  // The freestanding end is a telescopic column on a low sled.
  const leg = 1.439;
  slab(leg, 1.207, -1.094, 0.263, 0.065, 1.398, 0.065, porcelain);
  slab(leg, 0.907, -1.13, 0.164, 0.564, 0.265, 0.045, frost);
  slab(leg, 0.647, -1.13, 0.192, 0.046, 0.29, 0.047, slate);
  slab(leg, 0.356, -1.13, 0.204, 0.564, 0.306, 0.055, porcelain);
  slab(leg, 0.076, -1.11, 0.25, 0.079, 1.443, 0.097, porcelain);
  for (const z of [-1.7, -0.52]) slab(leg, 0.021, z, 0.207, 0.042, 0.184, 0.045, slate);
  shade(leg, 0.001, -1.11, 0.49, 1.72, 0.28);
  // Rounded desk mat, rear wiring grommet and flush power module.
  slab(0, 1.341, -0.535, 1.778, 0.006, 0.575, 0.051, "#5a6679");
  slab(0, 1.34, -1.766, 0.494, 0.004, 0.093, 0.038, "#9d8268");
  slab(0, 1.342, -1.766, 0.431, 0.004, 0.054, 0.022, rubber);
  slab(1.17, 1.34, -1.536, 0.389, 0.005, 0.104, 0.033, slate);
  for (const x of [1.057, 1.129, 1.201]) slab(x, 1.343, -1.536, 0.041, 0.003, 0.015, 0.006, rubber);
  slab(1.3, 1.343, -1.536, 0.041, 0.003, 0.014, 0.006, cyan);
  face(1.055, 1.224, -0.254, 0.336, 0.069, 0.091, 0.022, rubber);
  box(0.97, 1.225, -0.207, 0.072, 0.024, 0.004, "#45678b");
  for (let i = 0; i < 3; i++)
    tube([1.057 + i * 0.055, 1.225, -0.207], [1.057 + i * 0.055, 1.225, -0.201], 0.011, brushed, 0.011, 8);

  group("toolrack");
  frame([layout.toolrack.x, 0, layout.toolrack.z], [0, Math.PI, 0], 1, () => {
    const cx = 0, back = -.365;
    bank(cx, -.012, 1.881, 0.78, [0.33, 0.262, 0.21], true);
    slab(cx, 0.924, 0, 1.938, 0.03, 0.902, 0.079, slate);
    slab(cx, 0.969, 0, 1.953, 0.061, 0.921, 0.083, maple);
    face(cx, 1.477, back - 0.049, 1.908, 1.016, 0.098, 0.087, porcelain);
    face(cx, 1.466, back + 0.013, 1.785, 0.908, 0.031, 0.056, slate);
    // Forward lips keep light off the rear face, with clearance for the drill.
    slab(cx, 1.925, back + 0.075, 1.85, 0.055, 0.285, 0.062, porcelain);
    box(cx, 1.895, back + 0.172, 1.652, 0.012, 0.041, "#ffe6af");
    for (const side of [-1, 1])
      box(cx + side * 0.922, 1.457, back + 0.03, 0.06, 0.905, 0.138, porcelain, 0.018);
    hangTools(cx, back + 0.03, { add, box, tube, face });
  });
}

// The six tools are built in front of the board, in local mounting planes.
function hangTools(cx, board, { add, box, tube, face }) {
  const steel = "#c7d2de";
  const z = board + 0.089;
  const mount = (x, y, w = 0.091) => box(x, y, board + 0.031, w, 0.038, 0.063, rubber, 0.009);
  for (const [x, y, length, color] of [
    [cx - 0.747, 1.648, 0.368, "#f5ac42"],
    [cx - 0.58, 1.601, 0.236, cyan],
  ]) {
    mount(x, y - 0.035);
    tube([x, y - 0.121, z], [x, y + 0.092, z], 0.032, color, 0.041, 14);
    tube([x, y + 0.092, z], [x, y + 0.121, z], 0.041, rubber, 0.034, 14);
    tube([x, y - 0.116, z], [x, y - 0.081, z], 0.04, rubber, 0.036, 14);
    tube([x, y - 0.12 - length, z], [x, y - 0.12, z], 0.009, steel, 0.011, 10);
    box(x, y - 0.14 - length, z, 0.015, 0.04, 0.012, brushed);
    for (const side of [-1, 1]) box(x + side * 0.016, y + 0.007, z + 0.033, 0.009, 0.119, 0.007, slate, 0.003);
  }
  const wrench = cx - 0.373;
  mount(wrench, 1.567);
  box(wrench, 1.44, z, 0.039, 0.379, 0.025, steel, 0.009);
  add(new T.TorusGeometry(0.046, 0.013, 6, 16), steel, [wrench, 1.219, z]);
  add(
    new T.TorusGeometry(0.045, 0.017, 6, 18, Math.PI * 1.6),
    steel,
    [wrench, 1.656, z],
    [0, 0, Math.PI * 0.7],
  );
  const x = cx - 0.025;
  mount(x, 1.606, 0.192);
  box(x + 0.055, 1.416, z, 0.09, 0.272, 0.096, rubber, 0.023, [0, 0, 0.18]);
  box(x + 0.064, 1.287, z, 0.198, 0.084, 0.139, rubber, 0.019);
  box(x + 0.064, 1.327, z, 0.18, 0.019, 0.127, "#387ab6", 0.009);
  tube([x - 0.076, 1.615, z], [x + 0.126, 1.615, z], 0.076, "#387ab6", 0.096, 18);
  tube([x + 0.125, 1.615, z], [x + 0.167, 1.615, z], 0.096, rubber, 0.084, 18);
  tube([x - 0.158, 1.615, z], [x - 0.075, 1.615, z], 0.058, slate, 0.081, 16);
  tube([x - 0.219, 1.615, z], [x - 0.157, 1.615, z], 0.029, brushed, 0.057, 16);
  tube([x - 0.261, 1.615, z], [x - 0.219, 1.615, z], 0.009, steel, 0.009, 8);
  box(x - 0.009, 1.508, z, 0.046, 0.06, 0.063, amberPaint, 0.009);
  for (let i = 0; i < 4; i++)
    box(x + 0.023 + i * 0.019, 1.617, z + 0.088, 0.009, 0.06, 0.007, slate, 0.003, [0, 0, -0.22]);
  const saw = cx + 0.357;
  mount(saw, 1.63);
  const blade = new T.Shape();
  blade.moveTo(-0.068, 0);
  blade.lineTo(-0.011, -0.433);
  blade.lineTo(0.047, -0.433);
  for (let i = 0; i < 18; i++) {
    const y = -0.433 + i * 0.024;
    blade.lineTo(0.068, y + 0.014);
    blade.lineTo(0.047, y + 0.024);
  }
  blade.closePath();
  add(new T.ExtrudeGeometry(blade, { depth: 0.012, bevelEnabled: false }), steel, [saw, 1.628, z]);
  for (const d of [-1, 1]) {
    box(saw + d * 0.073, 1.688, z, 0.03, 0.136, 0.044, amberPaint, 0.012);
    box(saw, 1.688 + d * 0.053, z, 0.149, 0.036, 0.044, amberPaint, 0.012);
  }
  const hammer = cx + 0.681;
  mount(hammer, 1.585);
  box(hammer, 1.444, z, 0.052, 0.473, 0.054, maple, 0.014);
  box(hammer, 1.274, z, 0.062, 0.169, 0.065, rubber, 0.016);
  box(hammer, 1.697, z, 0.134, 0.082, 0.081, brushed, 0.014);
  tube([hammer - 0.122, 1.697, z], [hammer - 0.049, 1.697, z], 0.046, brushed, 0.026);
  box(hammer + 0.091, 1.687, z, 0.113, 0.046, 0.069, brushed, 0.009, [0, 0, -0.48]);
}
const amberPaint = "#efac49";
