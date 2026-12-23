import xhandProfile from "./xhand-profile.json";
import { useEffect, useState } from "react";
import * as THREE from "three";

type Vec = [number, number, number];

export function Display({
  draw,
  position,
  rotation,
  size,
}: {
  draw: () => THREE.CanvasTexture;
  position: Vec;
  rotation?: Vec;
  size: [number, number];
}) {
  const [texture] = useState(draw);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={texture} toneMapped={false} transparent depthWrite={false} />
    </mesh>
  );
}

export function sign(text: string, detail: string, centered = false, darkSurface = false) {
  return () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 112;
    const context = canvas.getContext("2d")!;
    context.fillStyle = darkSurface ? "#eaf0f8" : "#253447";
    context.font = "bold 64px system-ui";
    if (centered) context.textAlign = "center";
    context.fillText(text, centered ? 512 : 10, 78);
    const x = context.measureText(text).width + 45;
    context.fillStyle = darkSurface ? "#b2c8ec" : "#557089";
    context.font = "36px monospace";
    context.fillText(detail, x, 72);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
}

// Conceptual view of the development loop, independent of the full 4K desktop texture.
export function codeDisplay() {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 864;
  const ctx = canvas.getContext("2d")!;
  const label = (text: string, x: number, y: number, size: number, color: string, font = "monospace") => {
    ctx.font = `500 ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  };
  const blue = "#7abaff",
    mint = "#6fe9cd",
    white = "#f3f6ff",
    dim = "#93a9c5";
  ctx.fillStyle = "#111926";
  ctx.fillRect(0, 0, 1536, 864);
  ctx.fillStyle = "#202c40";
  ctx.fillRect(0, 0, 1536, 110);
  label("AGenCode", 52, 75, 60, white, "system-ui");
  label("DEXTEROUS GRASPING   /   XHand", 868, 68, 33, blue);
  label("01    SYNTHESIZE", 56, 204, 32, mint);
  label("02    SIMULATE", 896, 204, 32, mint);
  label("03    REFINE", 56, 692, 32, mint);
  const code = [
    ["# Policy sketch", dim],
    ["def policy(obs):", "#d5adff"],
    ["    goal = plan(obs)", white],
    ["    q = control(obs, goal)", white],
    ["    return q", "#d5adff"],
  ];
  code.forEach(([line, color], i) => label(line, 56, 291 + i * 65, 43, color));
  ctx.fillStyle = "#1f3049";
  ctx.fillRect(896, 242, 580, 344);
  ctx.strokeStyle = "#46658b";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    ctx.beginPath();
    ctx.moveTo(896 + 58 * i, 242);
    ctx.lineTo(896 + 58 * i, 586);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(896, 242 + 34 * i);
    ctx.lineTo(1476, 242 + 34 * i);
    ctx.stroke();
  }
  // The projected surfaces are baked from the same XHAND1 links as the rig.
  ctx.save();
  ctx.translate(990, 511);
  ctx.scale(1.94, 1.94);
  ctx.fillStyle = "#ee9c41";
  ctx.beginPath();
  ctx.arc(123, -77, 45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = mint;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = "round";
  ctx.fillStyle = "#375983";
  for (const outline of xhandProfile) {
    const path = new Path2D(outline);
    ctx.fill(path);
    ctx.stroke(path);
  }
  ctx.restore();
  label("Execution feedback → revised program", 56, 780, 35, white);
  label("HELD-OUT SIMULATION", 896, 692, 30, dim);
  label("98.95%", 896, 789, 72, blue, "system-ui");
  label("18,200 cases", 1198, 780, 32, white);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
