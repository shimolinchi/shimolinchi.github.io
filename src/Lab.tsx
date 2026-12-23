import { STUDIO } from "./lab/studio";
import { StudioLoader } from "./lab/assemble";
import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import Hotspot from "./Hotspot";
import Desk from "./Desk";
import ToolCabinet from "./ToolCabinet";
import { Display, sign } from "./Display";
import { isProject, type Project } from "./store";

const SKY = "/models/v3/shenzhen.webp";

function instrumentPanel() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 400;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#101e34";
  ctx.fillRect(0, 0, 768, 400);
  ctx.fillStyle = "#e2f6ff";
  ctx.font = "600 36px system-ui";
  ctx.fillText("CIMI-Force", 36, 60);
  ctx.font = "18px monospace";
  ctx.fillStyle = "#7bb5d9";
  ctx.fillText("CONTACT   /   CONCEPT", 502, 54);
  ctx.strokeStyle = "#26415d";
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.moveTo(368 + 21 * i, 99);
    ctx.lineTo(368 + 21 * i, 354);
    ctx.stroke();
  }
  for (let i = 0; i < 13; i++) {
    ctx.beginPath();
    ctx.moveTo(368, 99 + i * 21);
    ctx.lineTo(725, 99 + i * 21);
    ctx.stroke();
  }
  for (let j = -6; j <= 6; j++)
    for (let i = -7; i <= 7; i++) {
      const strength = Math.exp(-(0.066 * i * i + 0.12 * j * j));
      ctx.fillStyle = `hsl(${208 - strength * 190}, 90%, ${23 + strength * 43}%)`;
      ctx.beginPath();
      ctx.arc(184 + i * 19, 226 + j * 19, 6.8, 0, Math.PI * 2);
      ctx.fill();
    }
  ["#46dbff", "#ffa850", "#7496fa"].forEach((color, i) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let u = 0; u <= 357; u++) {
      const v = Math.exp(-(((u - 153 - i * 34) / 67) ** 2));
      ctx.lineTo(368 + u, 316 - i * 12 - (188 - i * 46) * v - 9 * Math.sin(0.061 * u + i));
    }
    ctx.stroke();
  });
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function StationLabel({ id }: { id: Project }) {
  switch (id) {
    case "force":
      return <Display draw={instrumentPanel} position={[3.394, 2.99, -4.42]} size={[1.53, 0.79]} />;
    case "deform":
      return (
        <Display
          draw={sign("xArm7 + XHAND1", "/ FEM", false, true)}
          position={[-3.682, 1.582, -3.501]}
          rotation={[-Math.PI / 2, 0, 0]}
          size={[1.14, 0.104]}
        />
      );
    case "cimi":
      return (
        <>
          <Display
            draw={sign("CIMI", "/ CONTACT IMITATION")}
            position={[-1.19, 3.85, -4.337]}
            size={[1.83, 0.211]}
          />
          <Display draw={sign("LEAP Hand", "", true)} position={[-1.91, 2.54, -3.681]} size={[0.735, 0.095]} />
          <Display draw={sign("Wuji Hand", "", true)} position={[-0.73, 2.54, -3.681]} size={[0.735, 0.095]} />
        </>
      );
    case "zip":
      return (
        <Display
          draw={sign("ZIP", "/ xArm7 + Wuji Hand")}
          position={[5.316, 3.08, -1.68]}
          rotation={[0, -Math.PI / 2, 0]}
          size={[1.7, 0.19]}
        />
      );
    default:
      return null;
  }
}

export default function Lab({ dark }: { dark: boolean }) {
  const data = useLoader(StudioLoader, STUDIO);
  const sky = useLoader(THREE.TextureLoader, SKY);
  sky.colorSpace = THREE.SRGBColorSpace;
  const parts = useMemo(
    () =>
      data.map((mesh) => {
        const id = mesh.name;
        const project: Project | null = isProject(id) ? id : null;
        mesh.castShadow = !!project || id === "Leaves";
        mesh.receiveShadow = !!project || id === "Shell";
        return { mesh, project };
      }),
    [data],
  );

  return (
    <group>
      <mesh position={[-2.1, 3.18, -4.75]}>
        <planeGeometry args={[9.7, 4.95]} />
        <meshBasicMaterial map={sky} color={dark ? "#6080b4" : "#ffffff"} toneMapped={false} />
      </mesh>
      {parts.map(({ mesh, project }) =>
        mesh.name === "toolrack" ? (
          <ToolCabinet key={mesh.name} model={mesh} />
        ) : mesh.name === "Desk" ? (
          <Desk key={mesh.name} model={mesh} />
        ) : project ? (
          <Hotspot key={project} id={project}>
            <primitive object={mesh} />
            <StationLabel id={project} />
          </Hotspot>
        ) : (
          <primitive key={mesh.name} object={mesh} />
        ),
      )}
    </group>
  );
}

useLoader.preload(StudioLoader, STUDIO);
useLoader.preload(THREE.TextureLoader, SKY);
