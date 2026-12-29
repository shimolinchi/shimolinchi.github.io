import * as T from "three";

// Table coordinates are in room units. The acquisition rig is built in mm
// relative to its display stand, with the wrist cube as the camera datum.
const alloy = "#a7b4c1";
const graphite = "#263342";
const porcelain = "#f4f6f8";
const rubber = "#11202d";

const trim = "#597186";
const shell = "#e5ebef";
const lens = "#132838";

// Printed tag36h11 faces. The hand-back marker has four tags per face;
// the smaller markers each have a single tag per face.
const wrist = [
  ["ffdbabfdc191dbff", "ff91e5df95fb87ff", "ff93f9ebb3c3bdff", "ffb1cbe3bfa5ddff"],
  ["fffbadb1efe5c5ff", "ff8b87e1b3a9e7ff", "ffd195899d95f3ff", "ffd595e5cb8bd3ff"],
  ["fff9a9d5edcd9fff", "ffb9ad9da79bfdff", "ffdfc7fb95e5cfff", "ffb5c99bd7dfa5ff"],
  ["ff9bf1af97e1cbff", "ffb58ba9d985cfff", "ffefc5a1b3a7cfff", "ffdbefc79bf389ff"],
  ["ffd9d3e3abf5efff", "ffe1d3d9899befff", "ffd785b5859bcfff", "fff3d9fba7f7b1ff"],
];
const fingers = {
  index: ["ffa5dbd5e7d7efff", "ff8beddfaff1cdff", "fffbd381f7edf7ff", "ffefa9f1c18ba5ff"],
  thumb: ["ff8df1b1ad9bcfff", "ffedd1e399dff9ff", "ffd5e187d1f99bff", "ffc7efb7fddb89ff"],
  middle: ["ffc5cdebf3edebff", "fffba993ff8be7ff", "ffa1f5cded9dcbff", "ffd9ad97b7e1adff"],
  ring: ["ffc39bf9b1c991ff", "ffd3cdc195d78fff", "ffe5e18bdda3f3ff", "ffcbf9a3939de7ff"],
};

// Ink strips are merged into the station mesh at construction time.
function marker(role, { frame, box, add }) {
  const wide = role === "back";
  const size = wide ? 62.5 : 19;
  const cell = (wide ? 26.3 : 14.82) / 8;
  const sides = wide ? wrist : fingers[role].map((code) => [code]);
  const rotations = wide
    ? [
        [0, 0, 0],
        [0, -Math.PI / 2, 0],
        [-Math.PI / 2, 0, 0],
        [0, Math.PI / 2, 0],
        [0, Math.PI, 0],
      ]
    : [
        [0, 0, 0],
        [0, -Math.PI / 2, -Math.PI / 2],
        role === "index" ? [Math.PI / 2, 0, 0] : [-Math.PI / 2, 0, Math.PI],
        [0, Math.PI, 0],
      ];
  box(0, 0, 0, size, size, size, porcelain, wide ? 1.2 : 0.45);
  sides.forEach((face, i) => {
    frame([0, 0, 0], rotations[i], 1, () => {
      const vertices = [],
        triangles = [];
      face.forEach((code, slot) => {
        const dx = wide ? ((slot % 2) - 0.5) * 29.6 : 0;
        const dy = wide ? (0.5 - Math.floor(slot / 2)) * 29.6 : 0;
        code.match(/../g).forEach((row, y) => {
          const bits = parseInt(row, 16).toString(2).padStart(8, "0");
          for (const run of bits.matchAll(/1+/g)) {
            const x0 = dx + (run.index - 4) * cell,
              x1 = x0 + run[0].length * cell;
            const y0 = dy + (3 - y) * cell,
              y1 = y0 + cell;
            const j = vertices.length / 3,
              z = size * 0.5 + 0.095;
            vertices.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z);
            triangles.push(j, j + 1, j + 2, j, j + 2, j + 3);
          }
        });
      });
      const ink = new T.BufferGeometry();
      ink.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      ink.setIndex(triangles);
      ink.computeVertexNormals();
      add(ink, "#090f16");
    });
  });
}

// Photon v1, in mm. The origin is the centre of the contact plane. +Z
// points out of the finger opening, +Y away from the contact surface.
// The three narrow thimbles share a shell but have different marker mounts.
const white = "#fafaf9";
const ceramic = "#e9ebee";
const titanium = "#939da7";
const seat = "#535e68";

function outline(points) {
  return new T.Shape(points.map(([u, v]) => new T.Vector2(u, v)));
}

// A side profile swept across the finger. Leave the mouth open so the
// perforated front and the tapered liner can meet the same rim.
function sidePlate({ add }, yz, x0, x1, finish, lip = 0.35, opening) {
  const shape = outline(yz.map(([y, z]) => [-z, y]));
  const g = new T.ExtrudeGeometry(shape, {
    depth: x1 - x0 - 2 * lip,
    bevelEnabled: true,
    bevelSize: lip,
    bevelThickness: lip,
    bevelSegments: 1,
  });
  if (opening) {
    const { normal, position } = g.attributes;
    const keep = [];
    const bounds = new T.Box3();
    const vertex = new T.Vector3();
    for (let i = 0; i < normal.count; i += 3) {
      if (normal.getX(i) > -0.999) keep.push(i, i + 1, i + 2);
      else for (let j = i; j < i + 3; j++) bounds.expandByPoint(vertex.fromBufferAttribute(position, j));
    }
    g.setIndex(keep);
    const { min, max } = bounds;
    const left = x0 + lip + min.z,
      right = x0 + lip + max.z;
    const face = outline([
      [left, min.y],
      [right, min.y],
      [right, max.y],
      [left, max.y],
    ]);
    face.holes.push(opening);
    add(new T.ShapeGeometry(face, linerSides / 2), finish, [0, 0, -min.x]);
  }
  add(g, finish, [x0 + lip, 0, 0], [0, Math.PI / 2, 0]);
}

const linerSides = 24;
function thimble(thumb, tools) {
  const { add } = tools;
  const w = thumb ? 12 : 10.5;
  const z = thumb ? 26.64 : 23.3;
  const y = thumb ? 16 : 15;
  const rx = thumb ? 11.1 : 9.4;
  const ry = thumb ? 10.55 : 8.4;
  const top = thumb ? 33.04 : 30.1;
  const back = thumb ? -3.46 : -5.26;
  const seam = thumb ? 8.55 : 6.87;
  const tail = thumb ? 13.86 : 12.2;
  const edge = 0.46;
  const front = z - edge;
  const side = [
    [-1.6, front],
    [top, front],
    [top, back],
    [seam, thumb ? -10.8 : -10.35],
    [seam, tail],
    [2.65, tail],
    [2.65, tail + 1.6],
    [-2.7, z - 4.7],
    [-2.7, z - 1.35],
  ];
  const hole = new T.Path();
  const n = linerSides;
  hole.absellipse(0, y, rx + 0.29, ry + 0.29, 0, Math.PI * 2, true);
  sidePlate(tools, side, -w, w, white, edge, hole);

  // The lining follows the measured, off-centre oval sections. Rib spacing
  // is 2 mm. Build the rings into a single surface, including the blind end.
  const sections = thumb
    ? [
        [0, 16, 11.1, 10.55],
        [4, 15.92, 10.42, 9.94],
        [8, 16.36, 10, 8.84],
        [12, 16.71, 9.32, 8.33],
        [16, 17.05, 8.62, 7.86],
        [20, 17.52, 7.7, 7.12],
        [24, 18.67, 6.32, 5.61],
        [28, 19.44, 4.94, 4.53],
      ]
    : [
        [0, 15, 9.4, 8.4],
        [4, 15.1, 8.94, 7.84],
        [8, 15.59, 8.68, 7.48],
        [12, 15.95, 8.24, 7.14],
        [16, 16.11, 7.76, 6.95],
        [20, 16.58, 7.11, 6.02],
        [24, 16.9, 5.8, 4.25],
      ];
  const vertices = [],
    indices = [];
  function ring(depth, cy, a, b) {
    const first = vertices.length / 3;
    for (let i = 0; i < n; i++) {
      const angle = (i * Math.PI * 2) / n;
      vertices.push(a * Math.cos(angle), cy + b * Math.sin(angle), z - depth);
      if (!first) continue;
      const u = first + i,
        v = first + ((i + 1) % n);
      indices.push(u - n, v - n, u, u, v - n, v);
    }
  }
  ring(0, y, rx + 0.29, ry + 0.29);
  ring(0.34, y, rx, ry);
  for (let k = 1; k < sections.length; k++) {
    const prev = sections[k - 1],
      next = sections[k];
    for (const [d, ridge] of [
      [1.75, 0.48],
      [2, 0],
      [3.75, 0.48],
      [4, 0],
    ]) {
      const [depth, cy, a, b] = prev.map((p, i) => T.MathUtils.lerp(p, next[i], d / 4));
      ring(depth, cy, a - ridge, b - ridge);
    }
  }
  const [end, cy] = sections.at(-1);
  const centre = vertices.length / 3;
  vertices.push(0, cy, z - end - 1);
  for (let i = 0; i < n; i++) indices.push(centre - n + i, centre - n + ((i + 1) % n), centre);
  const liner = new T.BufferGeometry();
  liner.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  liner.setIndex(indices);
  liner.computeVertexNormals();
  const shade = new T.Color(white).toArray();
  add(liner, (p) => {
    const depth = z - p.z;
    const rib = Math.round(depth * 4) % 8 === 7 ? 1 : 0.73;
    const value = depth < 0.1 ? 0.56 : rib * (0.18 + 0.79 * Math.max(0, 1 - depth / end));
    return shade.map((c) => c * value);
  });

  // Sloping shoulders either side of the notch at the back of the finger.
  const rise = thumb ? 41.94 : 40.54;
  const crest = thumb ? 22.6 : 19.97;
  const fin = [
    [top + 0.05, back + 0.45],
    [rise - 0.45, crest],
    [rise - 0.51, crest + 0.53],
    [top + (thumb ? 0.7 : 3.6), front],
    [top + 0.05, front],
  ];
  for (const left of [false, true])
    sidePlate(tools, fin, left ? -w + 0.08 : 5.5, left ? -5.5 : w - 0.08, white, 0.39);
  sidePlate(
    tools,
    [
      [top, back + 0.58],
      [rise - 2.1, crest - 5.4],
      [top, crest - 5.4],
    ],
    -5.53,
    5.53,
    ceramic,
    0.18,
  );
  tools.tube([-5.6, rise - 4.85, crest - 0.9], [5.6, rise - 4.85, crest - 0.9], 1.25, titanium, 1.25, 12);

  // Rolled contact shoe and the relieved heel under the finger opening.
  const r = w + 1;
  const length = thumb ? 26.72 : 23.4;
  const pad = outline([
    [-r, seam - 0.65],
    [-r, seam - 2.48],
    [-r + 0.85, seam - 3.69],
    [-r + 3.1, 1.47],
    [-r + 5.2, 0.47],
    [-3.6, 0.07],
    [3.6, 0.07],
    [r - 5.2, 0.47],
    [r - 3.1, 1.47],
    [r - 0.85, seam - 3.69],
    [r, seam - 2.48],
    [r, seam - 0.65],
  ]);
  add(
    new T.ExtrudeGeometry(pad, {
      depth: length - 0.54,
      bevelThickness: 0.27,
      bevelSize: 0.21,
      bevelSegments: 1,
    }),
    ceramic,
    [0, 0, -length / 2 + 0.27],
  );
  tools.box(0, seam - 0.26, 0, 2 * w - 1, 0.79, length - 1.4, titanium, 0.28);
  sidePlate(
    tools,
    [
      [0.05, z - 2],
      [-2.7, z - 1.8],
      [-4.81, z - 4.46],
      [-4.76, z - 6.31],
      [0.78, tail + 0.23],
      [3.35, tail + 0.23],
    ],
    -w + 2.25,
    w - 2.25,
    ceramic,
    0.24,
  );
}

function sleeve(role, tools) {
  const { frame, tube, box } = tools;
  const thumb = role === "thumb";
  const extended = role === "middle" || role === "ring";
  const side = thumb || role === "ring" ? 1 : -1;
  const w = thumb ? 12 : 10.5;
  thimble(thumb, tools);

  // The two longer marker arms are handed. Their bases share the same
  // screw pattern as the short index mount.
  const bracket = extended
    ? [
        [2.91, 17.5],
        [24.91, 8.93],
        [27.27, 9.01],
        [61.72, 25.09],
        [68.59, 41.72],
        [57.5, 46.31],
        [53.41, 36.41],
        [25.33, 23.3],
        [4, 23.3],
        [1.55, 22],
        [1.1, 19.48],
      ]
    : thumb
      ? [
          [9.59, 14.66],
          [7.88, 16.18],
          [7.69, 18.68],
          [13.5, 26.64],
          [32.5, 26.64],
          [32.5, 7.64],
          [13.5, 7.64],
          [12.31, 11.93],
        ]
      : [
          [3.03, 23.3],
          [29.5, 23.3],
          [29.5, 4.3],
          [10.5, 4.3],
          [9.96, 8.33],
          [8.37, 12.07],
          [5.84, 15.26],
          [1.25, 19.1],
          [1.09, 21.04],
          [1.49, 21.94],
        ];
  sidePlate(tools, bracket, side * w - (side < 0 ? 5 : 0), side * w + (side > 0 ? 5 : 0), white);
  for (const sign of [-1, 1]) {
    const x = sign * (w + (sign === side ? 5 : 0));
    const bolts = thumb
      ? [
          [27.73, 12.73],
          [29, 23.64],
          [sign === side ? 10.5 : 2, sign === side ? 17.5 : 23.64],
        ]
      : [
          [26, 11.73],
          [26, 20.3],
          [4, 20.3],
        ];
    for (const [h, d] of bolts) {
      tube([x - sign * 0.06, h, d], [x + sign * 0.14, h, d], 1.87, seat, 1.64, 10);
      tube([x + sign * 0.14, h, d], [x + sign * 0.22, h, d], 1.45, titanium, 1.35, 10);
      tube([x + sign * 0.22, h, d], [x + sign * 0.32, h, d], 0.79, graphite, 0.79, 6);
    }
  }

  // Transform from the tag cube's axes to the contact-plane frame.
  const pose = new T.Matrix4().makeBasis(
    new T.Vector3(0, 0, -1),
    new T.Vector3(1, 0, 0),
    new T.Vector3(0, -1, 0),
  );
  if (extended) {
    pose.multiply(new T.Matrix4().makeRotationZ(Math.PI / 4));
    pose.premultiply(new T.Matrix4().makeRotationX(-Math.asin(0.3821)));
  }
  const centre = extended ? [0, 64.85, 48.38] : thumb ? [26.5, 23, 17.14] : [-25, 20, 13.8];
  frame(centre, new T.Quaternion().setFromRotationMatrix(pose), 1, () => {
    if (role === "ring") box(12.98, -2, 0, 7, 15, 12, white, 0.42);
    if (role === "middle") box(2, -12.98, 0, 15, 7, 12, white, 0.42);
    marker(role, tools);
  });
}

function acquisitionRig(tools) {
  const { frame, add, tube, box } = tools;
  function ribbon(points, radius = 1.15, color = rubber) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(new T.TubeGeometry(path, 12, radius, 6), color);
  }
  function rail(a, b, width, depth, paint = graphite) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b);
    const delta = to.clone().sub(from);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), delta.clone().normalize());
    box(...from.lerp(to, 0.5).toArray(), width, depth, delta.length() + 1, paint, 1.1, q);
  }

  // Camera housings and optical axes are relative to the large wrist marker.
  // +X, +Y, +Z in the wrist assembly map to forward, left and down here.
  function camera(p, axis, side) {
    const facing = new T.Vector3(...axis).normalize();
    const basis = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), facing);
    frame(p, basis, 1, () => {
      const edge = side ? 42 : 38;
      const depth = side ? 23 : 12;
      const face = depth / 2;
      box(0, 0, 0, edge, edge, depth, graphite, 3.1);
      box(0, 0, face, edge - 2, edge - 2, 1.7, rubber, 0.77);
      tube([0, 0, face], [0, 0, face + 3.6], 13.7, trim, 13.1, 24);
      tube([0, 0, face + 3.6], [0, 0, face + 6.7], 12.7, rubber, 11.9, 24);
      tube([0, 0, face + 6.7], [0, 0, face + 7.4], 9.35, lens, 9.35, 24);
      tube([0, 0, face + 7.4], [0, 0, face + 7.7], 5.8, "#24475e", 5.6, 18);
      tube([-3, 3, face + 7.71], [-3, 3, face + 7.84], 1.54, "#92c7da", 1.54, 10);
      for (const x of [-1, 1])
        for (const y of [-1, 1]) {
          const a = x * (edge / 2 - 5),
            b = y * (edge / 2 - 5);
          tube([a, b, face + 0.8], [a, b, face + 1.4], 1.43, alloy, 1.38, 8);
        }
    });
  }

  // A low display rest supports the wrist band, leaving the sensor leads visible.
  const yaw = -0.81;
  frame([0, 0, 0], [0, yaw, 0], 1, () => {
    box(0, 4, -9, 97, 8, 61, trim, 3.5);
    box(0, 34, -21, 25, 61, 10, alloy, 2);
    box(0, 64, -9, 36, 7, 37, trim, 2.5);
    const band = new T.Shape();
    band.absellipse(0, 0, 38, 24, 0, Math.PI * 2, false, 0);
    const aperture = new T.Path();
    aperture.absellipse(0, 0, 33, 19, 0, Math.PI * 2, true, 0);
    band.holes.push(aperture);
    add(
      new T.ExtrudeGeometry(band, { depth: 30, bevelEnabled: false, curveSegments: 16 }),
      rubber,
      [0, 87, -11],
    );
    box(0, 109, 20, 88, 7, 85, shell, 2.4);
    box(0, 114, 12, 84, 5, 66, graphite, 1.8);
    box(0, 126, 1, 42, 23, 41, trim, 2);
    box(0, 137, 0, 47, 6, 41, graphite, 1.4);
    for (const x of [-32, 32])
      for (const z of [-12, 33]) {
        tube([x, 116.4, z], [x, 118, z], 3.1, alloy, 3, 12);
        tube([x, 118, z], [x, 118.4, z], 1.27, graphite, 1.27, 6);
      }
    frame([0, 171, 0], [0, 0, 0], 1, () => marker("back", tools));

    // The two outer camera mounts are asymmetric on the hand-back frame.
    for (const [x, y, z, dir, anchor] of [
      [-56.9, 66.7, -0.37, [0.69, -0.34, 0.64], -30],
      [121.83, 98.96, 15.7, [-0.68, -0.37, 0.63], 30],
    ]) {
      const p = [x, y, z];
      const seat = p.map((n, i) => n - 12 * dir[i]);
      for (const offset of [-10, 10]) {
        rail([anchor, 111, 4 + offset], [seat[0], seat[1], seat[2] + offset], 5, 6, trim);
      }
      rail([seat[0], seat[1], seat[2] - 11], [seat[0], seat[1], seat[2] + 11], 8, 8, trim);
      tube([anchor, 111, 4], [anchor, 111, 22], 4.8, graphite, 4.8, 14);
      camera(p, dir, true);
      ribbon(
        [[anchor, 116, 7], [anchor * 1.38, 119, 3], [seat[0] * 0.91, seat[1] + 7, seat[2]], [...seat]],
        1.4,
      );
    }
    // The third camera is cantilevered in front of the wrist plate.
    for (const x of [-33, 3]) {
      rail([x, 110, 52], [x, 193, 64], 5, 6, trim);
    }
    box(-15, 201, 82, 44, 5, 54, alloy, 1.7, [-0.42, 0, 0]);
    camera([-15, 196, 91], [0, -0.906, 0.423], false);
    ribbon(
      [
        [-31, 114, 45],
        [-40, 153, 55],
        [-35, 204, 68],
        [-16, 207, 86],
      ],
      1.35,
    );
  });
  // The contact shoes sit on inclined rests. The cables enter the rear
  // slope of each housing, independently of its marker position.
  for (const [role, x, z, turn, cable] of [
    ["ring", -86, 85, -0.79, -30],
    ["middle", -36, 106, 0.44, -10],
    ["index", 33, 111, 0.22, 10],
    ["thumb", 100, 89, 0.17, 30],
  ]) {
    const pivot = new T.Vector3(cable, 107, 31).applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
    const outlet = [pivot.x, 100, pivot.z + 5];
    const pitch = -0.26;
    const position = new T.Vector3(x, 9.3, z);
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(pitch, turn, 0, "YXZ"));
    const entry = (y, d) => new T.Vector3(0, y, d).applyQuaternion(rotation).add(position).toArray();
    const socket = entry(11, -9);
    const plug = entry(12.5, -14.5);
    tube(pivot.toArray(), outlet, 2.16, trim, 1.96, 8);
    ribbon(
      [outlet, [cable * 0.64 - 12, 82, 43], [x * 0.6 - 4, 61, z - 32], [plug[0], 33, plug[2] - 12], plug],
      1.32,
    );
    tube(socket, plug, 2.28, seat, 1.8, 10);
    frame([x, 0, z], [0, turn, 0], 1, () => {
      box(0, 2.2, 3, 35, 4.4, 38, graphite, 1.55);
      sidePlate(
        tools,
        [
          [4, -10],
          [6.38, -10],
          [12.26, 12],
          [4, 12],
        ],
        -9,
        9,
        trim,
        0.24,
      );
    });
    frame(position.toArray(), rotation, 1, () => sleeve(role, tools));
  }
}

export function photonStation(tools) {
  const { box, shade, frame } = tools;
  tools.selectGroup("captureScreen");
  // Raise the screen behind the rig, with a clear sightline over the top camera.
  box(1.041, 1.579, -0.587, 0.67, 0.062, 0.297, alloy, 0.019);
  box(1.041, 2.33, -0.656, 0.114, 1.48, 0.086, graphite, 0.012);
  box(1.041, 3.502, -0.598, 1.735, 1.146, 0.11, graphite, 0.043);
  box(1.041, 3.502, -0.536, 1.694, 1.1, 0.021, "#0e1721", 0.009);

  tools.selectGroup("force");
  shade(1.127, 1.549, 0.16, 1.636, 1.286, 0.49);
  box(1.127, 1.573, 0.16, 1.518, 0.053, 1.113, alloy, 0.024);
  box(1.127, 1.608, 0.16, 1.492, 0.02, 1.082, graphite, 0.009);
  frame([1.136, 1.618, -0.11], [0, 0.055, 0], 0.0051, () => acquisitionRig(tools));
}
