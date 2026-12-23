import { useEffect, useMemo } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";

// A tile of fine, low-contrast grain shared by the two maple tops. The
// untextured parts of each combined mesh sample the solid white margin.
function veneer() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#fffaf4";
  ctx.fillRect(0, 10, 512, 246);
  for (let i = 0; i < 320; i++) {
    const x = ((i * 119) % 587) - 100,
      y = 12.5 + ((i * 17.89) % 245);
    ctx.strokeStyle = i % 4 ? "#a775421c" : "#ffffffca";
    ctx.lineWidth = 0.3 + (i % 6) * 0.14;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 25, y - 0.6, x + 78, y + 1.2, x + 108 + (i % 73), y);
    ctx.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function Furniture({ model }: { model: THREE.Mesh }) {
  const material = useMemo(() => {
    const top = (model.material as THREE.MeshStandardMaterial).clone();
    top.map = veneer();
    return top;
  }, [model]);
  useEffect(
    () => () => {
      material.map?.dispose();
      material.dispose();
    },
    [material],
  );
  return <primitive object={model} material={material} castShadow receiveShadow />;
}

function stopAtDesk(e: ThreeEvent<MouseEvent>) {
  e.stopPropagation();
}

export default function Desk({ model }: { model: THREE.Mesh }) {
  return (
    <group onClick={stopAtDesk} onPointerOver={stopAtDesk}>
      <Furniture model={model} />
    </group>
  );
}
