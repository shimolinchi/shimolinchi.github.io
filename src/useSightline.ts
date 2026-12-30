import { useContext, useLayoutEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { FrontSide, MathUtils, Mesh, MeshBasicMaterial, type Group, type Material, type Vector3 } from "three";
import { DisplayedShot } from "./lab/resources";
import { SHOTS } from "./shots";

type Obstacle = "chair" | "monitor" | "capture";
type Finish = Pick<Material, "opacity" | "transparent" | "side">;
const { smoothstep } = MathUtils;

// Both sides of the desk stay furnished through the side view. Clear only
// the object between the eye and the subject when approaching a close-up.
function visibility(obstacle: Obstacle, eye: Vector3, free: boolean) {
  if (obstacle === "chair") {
    const { x, y, z } = eye;
    if (free) return Math.abs(x) < .66 && z > -.17 && z < 1.68 && y < 2.98 ? 0 : 1;
    const distance = Math.hypot(x, Math.max(0, y - 2.36), .7 * Math.max(.1 - z, z - 1.6, 0));
    return smoothstep(distance, .72, 1.22);
  }
  return obstacle === "monitor"
    ? smoothstep(eye.distanceTo(SHOTS.person.pos), 1.48, 2.52)
    : smoothstep(eye.distanceTo(SHOTS.force.pos), .38, 1.42);
}

function restore(materials: Map<Material, Finish>) {
  for (const [material, saved] of materials) {
    Object.assign(material, saved);
    material.needsUpdate = true;
  }
  materials.clear();
}

export function useSightline(obstacle: Obstacle, onVisibilityChange?: () => void) {
  const node = useRef<Group>(null);
  const free = useContext(DisplayedShot) === "free";
  const [reduceMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)"));
  const opacity = useRef(1);
  const originals = useRef(new Map<Material, Finish>());
  const masks = useRef<Mesh[]>([]);

  useLayoutEffect(() => {
    const materials = originals.current;
    if (obstacle !== "chair") return () => restore(materials);

    // Write only the nearest surface before blending the seated figure.
    // This keeps glasses and hands from showing through the head or chair.
    // The masks share the original buffers and are off for all still shots.
    const depth = new MeshBasicMaterial({ colorWrite: false, transparent: true });
    const solids: Mesh[] = [];
    node.current?.traverse((object) => {
      if (object instanceof Mesh && !("isInstancedMesh" in object) && !object.material.transparent) {
        solids.push(object);
      }
    });
    const layers = masks.current;
    for (const solid of solids) {
      const mask = new Mesh(solid.geometry, depth);
      mask.visible = false;
      mask.renderOrder = -1;
      mask.raycast = () => {};
      solid.add(mask);
      layers.push(mask);
    }
    return () => {
      restore(materials);
      for (const layer of layers) layer.removeFromParent();
      layers.length = 0;
      depth.dispose();
    };
  }, []);

  useFrame(({ camera, invalidate }, delta) => {
    const root = node.current;
    if (!root) return;
    let alpha = visibility(obstacle, camera.position, free);
    if (free) {
      // A user can stop orbiting anywhere. Finish a fade even if they
      // release the mouse in the middle of the clearance zone.
      const goal = Math.round(alpha);
      const step = reduceMotion.matches ? 1 : Math.min(delta, .04) / .16;
      alpha = MathUtils.clamp(goal, opacity.current - step, opacity.current + step);
      if (alpha !== goal) invalidate();
    }
    opacity.current = alpha;
    if (root.visible !== (alpha > 0)) {
      root.visible = alpha > 0;
      onVisibilityChange?.();
    }
    const materials = originals.current;
    if (alpha === 0 || alpha === 1) {
      if (materials.size) {
        restore(materials);
        for (const mask of masks.current) mask.visible = false;
      }
      return;
    }

    // Preserve tinted lenses and prevent the far side of a double-sided
    // surface (notably the face) showing through the nearer side.
    for (const mask of masks.current) mask.visible = true;
    root.traverse((child) => {
      const mesh = child as Mesh;
      if (!mesh.isMesh) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (!m.colorWrite) continue;
        if (!materials.has(m)) {
          materials.set(m, { opacity: m.opacity, transparent: m.transparent, side: m.side });
          m.transparent = true;
          m.side = FrontSide;
          m.needsUpdate = true;
        }
        m.opacity = materials.get(m)!.opacity * alpha;
      }
    });
  }, -0.25);

  return node;
}
