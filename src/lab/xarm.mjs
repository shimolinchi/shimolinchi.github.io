import * as T from "three";

// Local measurements in mm of the white cases and machined joint planes
// from the xArm7 visuals. Each placement is the matching URDF link frame.
// The last ring of each drive meets the next link's flat mounting face.
export function xArmLink(part, { frame, tube, ball }, mount) {
  const m = new T.Matrix4().set(...part.matrix, 0, 0, 0, 1);
  const rotation = new T.Quaternion().setFromRotationMatrix(m);
  const ivory = "#f5f5f3",
    alloy = "#8e9cae",
    gasket = "#3b4655";
  const cylinder = (a, b, r, top = r, color = ivory) => tube(a, b, r, color, top, 24);
  const elbow = (p, r) => ball(...p, r, ivory);
  function drive(center, axis, start, end, r) {
    const point = (v) => center.map((c, i) => c + (axis === i ? v : 0));
    const sign = Math.sign(end - start),
      seam = end - sign * 8;
    cylinder(point(start), point(seam), r);
    cylinder(point(seam), point(end), r + 0.25, r + 0.25, alloy);
    cylinder(point(end - sign * 1.6), point(end + sign * 0.15), r + 0.4, r + 0.4, gasket);
  }
  frame(new T.Vector3().setFromMatrixPosition(m).toArray(), rotation, 0.001, () => {
    switch (part.link) {
      case "link_base":
        cylinder([0, 0, 0], [0, 0, 10], 63);
        cylinder([0, 0, 10], [0, 0, 62], 59, 48);
        drive([0, 0, 0], 2, 62, 155, 48);
        break;
      case "link1":
        cylinder([0, 0, -112], [0, -8, 0], 48, 47);
        elbow([0, -8, 0], 48);
        drive([0, 0, 0], 1, -8, 75.3, 48);
        break;
      case "link2":
        cylinder([0, 0, 75.3], [0, 0, 112], 47.5, 44);
        cylinder([0, 0, 112], [0, 0, 117], 44, 38);
        cylinder([0, 0, 117], [0, 0, 118], 31, 31, alloy);
        cylinder([0, 0, 118], [0, 0, 119], 29, 28);
        cylinder([0, 0, 89], [0, -86, 74], 29, 42);
        elbow([0, -86, 74], 42);
        cylinder([0, -86, 74], [0, -104, 0], 42);
        elbow([0, -104, 0], 42);
        drive([0, 0, 0], 1, -104, -191.9, 42);
        break;
      case "link3":
        cylinder([0, 0, -101.1], [0, 17, -43], 42);
        elbow([0, 17, -43], 42);
        cylinder([0, 17, -43], [52.5, 17, 0], 42);
        elbow([52.5, 17, 0], 42);
        drive([52.5, 0, 0], 1, 17, -67.2, 42);
        break;
      case "link4":
        cylinder([0, 0, 67.2], [0, 0, 103], 42, 39);
        cylinder([0, 0, 103], [0, 0, 106], 39, 34);
        cylinder([0, 0, 106], [0, 0, 107], 26, 26, alloy);
        cylinder([0, 0, 107], [0, 0, 108], 24, 23);
        cylinder([0, 0, 82], [77.5, -83, 64], 25, 42);
        elbow([77.5, -83, 64], 42);
        cylinder([77.5, -83, 64], [77.5, -92, 0], 42);
        elbow([77.5, -92, 0], 42);
        drive([77.5, 0, 0], 1, -92, -169.5, 42);
        break;
      case "link5":
        cylinder([0, 0, -173], [0, 0, -142], 42);
        elbow([0, 0, -142], 42);
        cylinder([0, 0, -142], [0, 50, -87], 42, 37.5);
        elbow([0, 50, -87], 37.5);
        cylinder([0, 50, -87], [0, 50, 0], 37.5);
        elbow([0, 50, 0], 37.5);
        drive([0, 0, 0], 1, 50, 4.75, 37.5);
        break;
      case "link6":
        cylinder([0, 0, -4.75], [0, 0, 26], 37.5);
        elbow([0, 0, 26], 34);
        cylinder([0, 0, 26], [76, 0, 0], 34, 37.5);
        elbow([76, 0, 0], 37.5);
        drive([76, 0, 0], 1, 0, 69, 37.5);
        break;
      case "link7":
        cylinder([0, 0, -28], [0, 0, -4], 37.5, 37.5, alloy);
        cylinder([0, 0, -4], [0, 0, 0], 38, 38, gasket);
        // All wrist hardware is placed in this drive's local millimetre frame.
        mount?.();
        break;
    }
  });
}

// Fit the two parts of the Wuji adapter in the xArm7 end frame. The input
// faces +Z. The palm bolts to the +X face at (75, -0.5, 45) mm.
export function wujiAdapter({ add, box, tube }) {
  const body = "#394657", rim = "#69798c", steel = "#c4ccd4";
  tube([0, 0, 0], [0, 0, 5], 32.5, rim, 32.5, 28);

  // The slot runs all the way through the bend. Follow its inner and
  // outer radii to keep the hollow section open.
  const bend = new T.Shape();
  const arc = (path, radius, end, reverse) => {
    const lo = Math.acos(-end / radius), hi = Math.PI - Math.asin(end / radius);
    path.absarc(45, 0, radius, reverse ? hi : lo, reverse ? lo : hi, reverse);
  };
  arc(bend, 57.5, 5.7, false);
  arc(bend, 32.5, 5.7, true);
  bend.closePath();
  const slot = new T.Path();
  arc(slot, 51, 12, true);
  arc(slot, 39, 12, false);
  slot.closePath();
  bend.holes.push(slot);
  const bracket = new T.ExtrudeGeometry(bend, {
    depth: 18, curveSegments: 7, bevelThickness: 4, bevelSize: 1.5, bevelSegments: 2,
  });
  add(bracket, body, [0, 9, 0], [Math.PI / 2, 0, 0]);

  // Opposed flats on the circular output plate, and the two cheeks
  // straddling the locating tabs at the base of the palm.
  const plate = new T.Shape();
  const a = Math.acos(26 / 30);
  plate.absarc(0, 0, 30, a, Math.PI - a, false);
  plate.absarc(0, 0, 30, Math.PI + a, 2 * Math.PI - a, false);
  plate.closePath();
  for (const [x, depth, paint] of [[40, 5, body], [45, 1.2, steel], [46.2, 8.8, rim]]) {
    add(new T.ExtrudeGeometry(plate, { depth, curveSegments: 7, bevelEnabled: false }),
      paint, [x, 0, 45], [0, Math.PI / 2, 0]);
  }
  box(60.5, 0, 45, 11, 50, 20, body, 2);
  for (const sign of [-1, 1]) {
    box(65, sign * 19.75, 45, 20, 11.5, 21, body, 2);
    for (const y of [-17.68, 17.68]) {
      tube([y, sign * 17.68, 5], [y, sign * 17.68, 6.2], 3.2, steel, 2.8, 8);
      tube([55, y, 45 + sign * 17.68], [56.2, y, 45 + sign * 17.68], 3.2, steel, 2.8, 8);
    }
  }
}

export function xhandAdapter({ tube, frame }, attach) {
  tube([0, 0, 0], [0, 0, 5], 32.5, "#59687a", 32.5, 28);
  tube([0, 0, 5], [0, 0, 13.5], 32, "#354151", 25, 28);
  tube([0, 0, 13.5], [0, 0, 16], 25, "#8594a6", 25, 28);
  frame([0, 0, 16], [0, 0, 0], 1, attach);
}
