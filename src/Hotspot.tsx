import type { ReactNode } from "react";
import type { Object3D } from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { useStore, type HotspotId } from "./store";

// Three's raycaster also intersects invisible descendants of a group.
function visible(event: ThreeEvent<MouseEvent>) {
  for (let node: Object3D | null = event.object; node; node = node.parent) {
    if (!node.visible) return false;
  }
  return true;
}

export default function Hotspot({ id, children }: { id: HotspotId; children: ReactNode }) {
  const select = useStore((s) => s.select);
  const setHovered = useStore((s) => s.setHovered);
  return (
    <group
      onPointerOver={(event) => {
        if (!visible(event)) return;
        event.stopPropagation();
        if (event.pointerType === "mouse") setHovered(id);
      }}
      onPointerOut={() => {
        if (useStore.getState().hovered === id) setHovered(null);
      }}
      onClick={(event) => {
        if (!visible(event)) return;
        event.stopPropagation();
        if (event.delta > 5 || event.button !== 0) return;
        const { focus, viewMode } = useStore.getState();
        const returnToBench = id === "force" && focus === id && viewMode === "guided";
        select(returnToBench ? "cimi" : id, "object");
      }}
    >
      {children}
    </group>
  );
}
