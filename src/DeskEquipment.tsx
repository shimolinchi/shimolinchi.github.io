import { useGLTF } from "@react-three/drei";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Display, codeDisplay } from "./Display";
import { useStore } from "./store";

function PropModel({ url, position, rotation = [0, 0, 0], scale }: {
  url: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale: number;
}) {
  const { scene } = useGLTF(url);
  const gl = useThree((state) => state.gl);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    const anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    clone.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || object.material.transparent) return;
      if (object.material.map) object.material.map.anisotropy = anisotropy;
      object.castShadow = true;
      object.receiveShadow = true;
    });
    return clone;
  }, [gl, scene]);

  return (
    <primitive
      object={model}
      position={position}
      rotation={rotation}
      scale={scale}
    />
  );
}

const MONITOR_URL = "/models/v3/monitor-v3.glb";
const PERIPHERALS_URL = "/models/v3/peripherals.glb";
const SCREEN_PREVIEW = "/models/v3/screen.webp";

function MonitorScreen() {
  const preview = useLoader(THREE.TextureLoader, SCREEN_PREVIEW);
  const gl = useThree((state) => state.gl);
  const [full, setFull] = useState<THREE.Texture | null>(null);

  const request = useRef<THREE.Texture>();
  const toScreen = useMemo(() => new THREE.Vector3(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);

  // A close-up of another instrument never needs the 4K desktop. In free
  // mode request it only when the screen is close and faces the viewer.
  useFrame(({ camera }) => {
    if (request.current) return;
    const { focus, viewMode } = useStore.getState();
    if (focus === "agencode") return;
    if (viewMode === "guided") {
      if (focus !== "computer") return;
    } else {
      toScreen.set(0, 2.05, -1.06).sub(camera.position);
      if (toScreen.z >= 0 || toScreen.lengthSq() > 12.25) return;
      if (toScreen.normalize().dot(camera.getWorldDirection(direction)) < .82) return;
    }
    request.current = new THREE.TextureLoader().load("/models/workspace-4k.webp", (texture) => {
      if (request.current === texture) setFull(texture);
    });
  });
  useEffect(() => () => {
    request.current?.dispose();
    request.current = undefined;
  }, []);

  const demo = useStore((state) => state.focus === "agencode");
  if (demo) {
    return <Display draw={codeDisplay} position={[0, 0.4255, -0.03095]} rotation={[0, -0.006085, 0]} size={[0.966, 0.558]} />;
  }
  const texture = full ?? preview;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());

  // Match the angled glass and cover the baked status bar on the bezel.
  return (
    <mesh position={[0, 0.4255, -0.03095]} rotation={[0, -0.006085, 0]}>
      <planeGeometry args={[0.966, 0.558]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

export function Monitor() {
  const hideMonitorForPersonShot = useStore(
    (state) => {
      if (state.viewMode === "free") return false;
      if (state.guidedTransitionStage === "person-to-computer-before") return true;
      if (state.guidedTransitionStage === "person-to-computer-after") return false;
      if (state.guidedTransitionStage === "computer-to-person-before") return false;
      if (state.guidedTransitionStage === "computer-to-person-after") return true;
      return state.focus === "person";
    },
  );

  // The GLB includes a 0.207-unit riser below the display base. The desk here is at y=1.338.
  return (
    <group position={[0, 1.547, -1.022]} scale={1.18} visible={!hideMonitorForPersonShot}>
      <PropModel url={MONITOR_URL} position={[0, 0, 0]} scale={1} />
      <MonitorScreen />
    </group>
  );
}

export function KeyboardAndMouse() {
  // Align the keyboard feet and mouse with the top of the desk mat.
  return (
    <PropModel
      url={PERIPHERALS_URL}
      position={[0.025, 1.347, -0.535]}
      rotation={[0.011, 0, 0]}
      scale={1}
    />
  );
}

useGLTF.preload(MONITOR_URL);
useLoader.preload(THREE.TextureLoader, SCREEN_PREVIEW);
useGLTF.preload(PERIPHERALS_URL);
