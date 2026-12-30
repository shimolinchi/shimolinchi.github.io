import { toolrack } from "./lab/layout.json";
import type { Mesh } from "three";
import * as THREE from "three";
import Hotspot from "./Hotspot";
import { Display } from "./Display";
import { Furniture } from "./Desk";

// The holes are a single printed surface over the front face, leaving the
// back of the bench solid and the six mounted tools fully three-dimensional.
function pegboard() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const panel = ctx.createLinearGradient(0, 0, 0, 512);
  panel.addColorStop(0, "rgba(216,237,255,.38)");
  panel.addColorStop(0.22, "rgba(159,184,207,.14)");
  panel.addColorStop(1, "rgba(0,10,20,.08)");
  ctx.fillStyle = panel;
  ctx.fillRect(0, 0, 1024, 512);
  for (let y = 31; y < 504; y += 35)
    for (let x = 22; x < 1024; x += 35) {
      ctx.fillStyle = "#758397";
      ctx.beginPath();
      ctx.roundRect(x - 3, y - 4, 6, 13, 3);
      ctx.fill();
      ctx.fillStyle = "#162335";
      ctx.beginPath();
      ctx.roundRect(x - 3, y - 5, 6, 12, 3);
      ctx.fill();
    }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function ToolCabinet({ model }: { model: Mesh }) {
  return (
    <Hotspot id="toolrack">
      <Furniture model={model} />
      <Display
        draw={pegboard}
        position={[toolrack.x, 1.454, toolrack.z + .334]}
        rotation={[0, Math.PI, 0]}
        size={[1.745, 0.856]}
      />
    </Hotspot>
  );
}
