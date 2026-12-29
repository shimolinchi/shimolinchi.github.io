import * as THREE from "three";

// Line drawing from the joint transforms and measured profiles in cimi.py.
export function drawing(hands: string[][]) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 600;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#254359";
  ctx.fillRect(0, 0, 1200, 600);
  ctx.strokeStyle = "#33556a";
  for (let y = 0; y <= 600; y += 30) ctx.strokeRect(0, y, 1200, 30);
  for (let x = 0; x <= 1200; x += 30) ctx.strokeRect(x, 0, 30, 600);
  ctx.strokeStyle = "#92b9cf";
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 1164, 564);
  for (const [i, hand] of hands.entries()) {
    ctx.save();
    ctx.translate(i ? 925 : 255, 488);
    ctx.scale(1.78, -1.78);
    ctx.fillStyle = "#30536a";
    ctx.strokeStyle = "#d1ebff";
    ctx.lineWidth = 1.22;
    for (const path of hand) {
      const outline = new Path2D(path);
      ctx.fill(outline);
      ctx.stroke(outline);
    }
    ctx.restore();
  }
  ctx.strokeStyle = "#8fdadb";
  ctx.beginPath();
  for (const x of [84, 1116]) {
    ctx.moveTo(x, 84);
    ctx.lineTo(x, 494);
    for (const y of [84, 494]) {
      ctx.moveTo(x - 11, y);
      ctx.lineTo(x + 11, y);
    }
  }
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
