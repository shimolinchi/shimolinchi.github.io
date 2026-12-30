import layout from "./lab/layout.json";
import { drawing } from "./lab/drawing";
import { STUDIO } from "./lab/studio";
import { StudioLoader } from "./lab/assemble";
import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import Hotspot from "./Hotspot";
import Desk from "./Desk";
import ToolCabinet from "./ToolCabinet";
import { Display, sign } from "./Display";
import { useStore, isProject, type Project } from "./store";
import { useSightline } from "./useSightline";
import { sky } from "./lab/resources";

const MONITOR = new URL("./lab/media/cimi-monitor.webp", import.meta.url).href;

function ReplayMonitor({ housing }: { housing: THREE.Mesh }) {
  const monitor = useSightline("capture");
  const inView = useStore(
    (s) => s.viewMode === "free" || ["cimi", "rear", "person", "toolrack"].includes(s.focus),
  );
  const [requested, setRequested] = useState(inView);
  const [screen, setScreen] = useState<THREE.Texture | null>(null);

  // Keep the first visit to the front of the room free of replay downloads.
  useEffect(() => {
    if (inView) setRequested(true);
  }, [inView]);
  useEffect(() => {
    if (!requested) return;
    let active = true;
    const texture = new THREE.TextureLoader().load(MONITOR, (image) => {
      if (!active) return;
      image.colorSpace = THREE.SRGBColorSpace;
      image.anisotropy = 4;
      setScreen(image);
    });
    return () => {
      active = false;
      texture.dispose();
    };
  }, [requested]);

  return (
    <group ref={monitor}>
      <Hotspot id="cimi">
        <primitive object={housing} />
        <mesh
          position={[layout.cimi.x - 1.041, 3.502, layout.cimi.z + .522]}
          rotation={[0, Math.PI, 0]}
          onClick={(event) => {
            if (!monitor.current?.visible || event.button !== 0 || event.delta > 5) return;
            event.stopPropagation();
            const state = useStore.getState();
            if (state.focus !== "cimi" && state.focus !== "force") state.select("cimi", "object");
            state.setReplayOpen(true);
          }}
        >
          <planeGeometry args={[1.656, 1.078]} />
          <meshBasicMaterial
            key={screen?.uuid ?? "off"}
            map={screen}
            color={screen ? "#fff" : "#171b21"}
            toneMapped={false}
          />
        </mesh>
      </Hotspot>
    </group>
  );
}

function HandTarget({ bounds }: { bounds: THREE.Box3 }) {
  const overview = useStore((s) => s.viewMode === "guided" && s.focus === "overview");
  if (!overview) return null;
  return (
    <mesh position={bounds.getCenter(new THREE.Vector3())} scale={bounds.getSize(new THREE.Vector3())}>
      <boxGeometry />
      <meshBasicMaterial visible={false} />
    </mesh>
  );
}

function StationLabel({ id }: { id: Project }) {
  if (id !== "cimi") return null;
  return (
    <>
      <Display
        draw={sign("LEAP Hand", "", true)}
        position={[layout.cimi.x + 1.366, 1.62, layout.cimi.z - .302]}
        rotation={[0, Math.PI, 0]}
        size={[0.86, 0.11]}
      />
      <Display
        draw={sign("Wuji Hand", "", true)}
        position={[layout.cimi.x + .145, 1.62, layout.cimi.z - .302]}
        rotation={[0, Math.PI, 0]}
        size={[0.86, 0.11]}
      />
    </>
  );
}

export default function Lab() {
  const data = useLoader(StudioLoader, STUDIO);
  const parts = useMemo(
    () =>
      data.map((mesh) => {
        const id = mesh.name;
        const project: Project | null = isProject(id) ? id : null;
        const equipment = !!project || id === "force" || id === "captureScreen";
        mesh.castShadow = equipment || id === "Leaves";
        mesh.receiveShadow = equipment || id === "Shell";
        return { mesh, project };
      }),
    [data],
  );

  return (
    <group>
      <Display
        draw={() => drawing(data.find((m) => m.name === "cimi")!.userData.drawing)}
        position={[layout.drawing.x, layout.drawing.y, layout.walls.back - .164]}
        rotation={[0, Math.PI, 0]}
        size={[layout.drawing.width, layout.drawing.width / 2]}
      />
      {parts.map(({ mesh, project }) =>
        mesh.name === "toolrack" ? (
          <ToolCabinet key={mesh.name} model={mesh} />
        ) : mesh.name === "Desk" ? (
          <Desk key={mesh.name} model={mesh} />
        ) : mesh.name === "captureScreen" ? (
          <ReplayMonitor key="captureScreen" housing={mesh} />
        ) : mesh.name === "force" ? (
          <Hotspot key="force" id="force">
            <primitive object={mesh} />
          </Hotspot>
        ) : project ? (
          <Hotspot key={project} id={project}>
            <primitive object={mesh} />
            {mesh.geometry.userData.handBounds && <HandTarget bounds={mesh.geometry.userData.handBounds} />}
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

export function WindowView({ dark }: { dark: boolean }) {
  const texture = useLoader(THREE.TextureLoader, sky);
  const { x, top, bottom } = layout.window;
  const skyHeight = top - bottom + .31;
  texture.colorSpace = THREE.SRGBColorSpace;
  return (
    <mesh position={[x, (top + bottom) / 2, layout.walls.front - .17]}>
      <planeGeometry args={[2 * skyHeight, skyHeight]} />
      <meshBasicMaterial map={texture} color={dark ? "#6080b4" : "#ffffff"} toneMapped={false} />
    </mesh>
  );
}
