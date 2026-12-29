import * as T from "three";

// A simplified display of the two instrumented sleeves in the replay.
// The contact shell, sensor insert and optical tracking cube are separate parts.
const alloy = "#a7b4c1";
const graphite = "#263342";
const porcelain = "#f4f6f8";
const rubber = "#11202d";

// The four printed faces on each 19 mm cube, including the black border.
// Render coplanar runs of ink as strips; no texture loads per fiducial.
const faces = [
  ["ffa5d1838f95f7ff", "ffd9bbfb95adb7ff", "ffeb8fc5ebcfefff", "ffafdfa3b5cbbfff"],
  ["fff3d9b58d8fb1ff", "ffefcbf5f3a3a9ff", "ffb7a5f3e18bc9ff", "ffc7efb7fddb89ff"],
];

function marker(block, { frame, box, add }) {
  box(0, 0, 0, 19, 19, 19, porcelain, 0.44);
  const orientations = [
    [0, 0, 0],
    [0, -Math.PI / 2, 0],
    [-Math.PI / 2, 0, 0],
    [0, Math.PI / 2, 0],
  ];
  for (let side = 0; side < 4; side++) {
    const rot = orientations[side];
    frame([0, 0, 0], rot, 1, () => {
      const rows = block[side].match(/../g);
      const cell = 14.82 / 8;
      rows.forEach((row, y) => {
        const bits = parseInt(row, 16).toString(2).padStart(8, "0");
        for (const run of bits.matchAll(/1+/g)) {
          const width = run[0].length;
          add(new T.PlaneGeometry(width * cell, cell), "#080e14", [
            (run.index + width / 2 - 4) * cell,
            (3.5 - y) * cell,
            9.56,
          ]);
        }
      });
    });
  }
}

// Millimetre-scale approximations of the outer envelopes, not print files.
function sleeve(thumb, tools) {
  const { frame, box, add, tube } = tools;
  const width = thumb ? 46.9 : 45.5;
  const h = thumb ? 25.2 : 22.2;
  const d = thumb ? 39.5 : 35;
  const bore = thumb ? 10.7 : 9.1;
  const paint = thumb ? "#c47655" : "#449989";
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
  frame([0, h + 13.35, 4.1], [0, 0, 0], 1, () => marker(faces[Number(thumb)], tools));
}

export function photonStation(tools) {
  const { box, shade, frame } = tools;
  // The rear island faces -Z. Screen plane and housing use the same centre.
  box(1.033, 1.574, -0.49, 0.703, 0.056, 0.357, alloy, 0.017);
  box(1.033, 1.952, -0.6, 0.138, 0.724, 0.062, graphite, 0.017);
  box(1.033, 2.695, -0.515, 1.79, 1.192, 0.14, graphite, 0.048);
  box(1.033, 2.695, -0.438, 1.752, 1.15, 0.025, "#0e1721", 0.012);
  // Low sample tray with the index and thumb modules in the UI reference colours.
  shade(1.137, 1.55, 0.258, 1.54, 0.94, 0.42);
  box(1.137, 1.583, 0.258, 1.378, 0.071, 0.728, alloy, 0.025);
  box(1.137, 1.624, 0.258, 1.346, 0.02, 0.7, graphite, 0.009);
  for (const [i, x] of [0.815, 1.46].entries()) {
    box(x, 1.64, 0.258, 0.555, 0.016, 0.539, rubber, 0.006);
    box(x, 1.636, 0.565, 0.246, 0.006, 0.012, i ? "#f29369" : "#46cfb8");
    frame([x, 1.652, 0.246], [0, i ? -0.345 : 0.345, 0], 0.0088, () => sleeve(i === 1, tools));
  }
}
