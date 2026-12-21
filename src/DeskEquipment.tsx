import { useGLTF } from "@react-three/drei";
import { useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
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

const MONITOR_URL = "/models/compact/monitor-v3.glb";
const PERIPHERALS_URL = "/models/compact/peripherals.glb";
const SCREEN_PREVIEW = "/models/compact/screen.webp";

function MonitorScreen() {
  const preview = useLoader(THREE.TextureLoader, SCREEN_PREVIEW);
  const gl = useThree((state) => state.gl);
  const [full, setFull] = useState<THREE.Texture | null>(null);

  // Keep the preview visible during download or if the 4K texture is unavailable.
  useEffect(() => {
    let image: THREE.Texture | undefined;
    const loadWhenClose = ({ focus, viewMode }: ReturnType<typeof useStore.getState>) => {
      if (image || (focus !== "computer" && viewMode !== "free")) return;
      image = new THREE.TextureLoader().load("/models/workspace-4k.webp", (texture) => {
        if (image) setFull(texture);
      });
    };
    loadWhenClose(useStore.getState());
    const unsubscribe = useStore.subscribe(loadWhenClose);
    return () => {
      unsubscribe();
      image?.dispose();
      image = undefined;
    };
  }, []);

  const texture = full ?? preview;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());

  // Match the slightly angled glass in monitor-v3, covering the old status bar on the lower bezel.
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

  return (
    <group position={[0, 1.36, -0.98]} scale={1.18} visible={!hideMonitorForPersonShot}>
      <PropModel url={MONITOR_URL} position={[0, 0, 0]} scale={1} />
      <MonitorScreen />
    </group>
  );
}

export function KeyboardAndMouse() {
  // The desktop slopes down slightly towards the front edge.
  return (
    <PropModel
      url={PERIPHERALS_URL}
      position={[0.025, 1.339, -0.535]}
      rotation={[0.011, 0, 0]}
      scale={1}
    />
  );
}

useGLTF.preload(MONITOR_URL);
useLoader.preload(THREE.TextureLoader, SCREEN_PREVIEW);
useGLTF.preload(PERIPHERALS_URL);
