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
  const rotations = [
    [0, 0, 0],
    [0, -Math.PI / 2, 0],
    [-Math.PI / 2, 0, 0],
    [0, Math.PI / 2, 0],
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

// Millimetre-scale approximations of the outer envelopes, not print files.
function sleeve(role, tools) {
  const thumb = role === "thumb";
  const { frame, box, add, tube } = tools;
  const width = thumb ? 46.9 : 45.5;
  const h = thumb ? 25.2 : 22.2;
  const d = thumb ? 39.5 : 35;
  const bore = thumb ? 10.7 : 9.1;
  const paint = thumb ? "#c47655" : role === "index" ? "#449989" : "#8c9dac";
  const half = width / 2;
  // Leave the mounting bore open from front to back.
  const section = new T.Shape();
  section.moveTo(-half + 3, 0);
  section.lineTo(half - 4, 0);
  section.quadraticCurveTo(half, 0, half, 4);
  section.lineTo(half, h - 5);
  section.lineTo(half - 5, h);
  section.lineTo(-half + 4, h);
  section.quadraticCurveTo(-half, h, -half, h - 4);
  section.lineTo(-half, 3);
  section.closePath();
  const hole = new T.Path();
  hole.absarc(0, h / 2, bore, 0, Math.PI * 2, true);
  section.holes.push(hole);
  add(
    new T.ExtrudeGeometry(section, {
      depth: d - 1,
      curveSegments: 10,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.45,
      bevelThickness: 0.45,
    }),
    paint,
    [0, 0, -d / 2 + 0.5],
  );
  for (const z of [d / 2, -d / 2]) {
    add(new T.TorusGeometry(bore + 0.47, 0.7, 5, 24), alloy, [0, h / 2, z]);
  }
  const inner = bore - 1.05;
  for (const z of [d / 2, -d / 2]) {
    add(new T.RingGeometry(inner, bore + 0.18, 24), rubber, [0, h / 2, z], [0, z > 0 ? 0 : Math.PI, 0]);
  }
  const lining = new T.CylinderGeometry(inner, inner, d, 24, 1, true);
  // Look into the opening, so the liner faces the bore rather than the case.
  const indices = lining.index.array;
  for (let i = 0; i < indices.length; i += 3) [indices[i], indices[i + 2]] = [indices[i + 2], indices[i]];
  const normals = lining.attributes.normal;
  for (let i = 0; i < normals.count; i++)
    normals.setXYZ(i, -normals.getX(i), -normals.getY(i), -normals.getZ(i));
  add(lining, rubber, [0, h / 2, 0], [Math.PI / 2, 0, 0]);
  // A dark contact pad, metallic sensor inset and two screw seats.
  const sign = thumb ? -1 : 1;
  box(sign * half, h / 2, -1, 1.4, h * 0.71, d * 0.74, rubber, 0.6);
  box(-sign * 15, h / 2, d / 2, 5.2, 8.5, 1.1, graphite, 0.5);
  box(-sign * 15, h / 2, d / 2 + 0.55, 3.25, 5, 0.32, alloy);
  for (const x of [-17, 17]) {
    tube([x, h - 1.5, -7], [x, h + 0.48, -7], 1.62, graphite, 1.62, 10);
    tube([x, h + 0.48, -7], [x, h + 0.64, -7], 0.87, alloy, 0.87, 8);
  }
  box(0, h + 1, 4.1, 29, 2.9, 22, graphite, 1);
  box(0, h + 3, 4.1, 24, 1.8, 20, alloy, 0.8);
  frame([0, h + 13.35, 4.1], [0, 0, 0], 1, () => marker(role, tools));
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
  // Arrange the four independent sensor modules on a single arced fixture.
  // The neutral housings have no recorded force channels in this excerpt.
  for (const [role, x, z, turn, cable] of [
    ["ring", -78, 82, 0.39, -30],
    ["middle", -21, 115, 0.2, -10],
    ["index", 39, 119, -0.115, 10],
    ["thumb", 103, 93, -0.53, 30],
  ]) {
    const pivot = new T.Vector3(cable, 107, 31).applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
    const socket = [x - 16 * Math.sin(turn), 22, z - 16 * Math.cos(turn)];
    const outlet = [pivot.x, 100, pivot.z + 5];
    tube(pivot.toArray(), outlet, 2.16, trim, 1.96, 8);
    ribbon(
      [outlet, [cable * 0.64 - 12, 82, 43], [x * 0.6 - 4, 61, z - 32], [socket[0], 43, socket[2] - 13], socket],
      1.32,
    );
    tube([socket[0], 25, socket[2] - 1], socket, 2.5, trim, 2.6);

    frame([x, 0, z], [0, turn, 0], 1, () => {
      box(0, 3.2, 0, 47, 6.4, 41, graphite, 2);
      frame([0, 6.85, 0], [0, 0, 0], 1, () => sleeve(role, tools));
    });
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
