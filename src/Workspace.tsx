import { Canvas } from "@react-three/fiber";
import { Suspense, useState, useEffect } from "react";
import Scene from "./Scene";
import CameraRig from "./CameraRig";
import { SHOTS } from "./shots";
import { useStore } from "./store";

function Ready({ onReady }: { onReady: (ready: boolean) => void }) {
  useEffect(() => onReady(true), [onReady]);
  return null;
}

export default function Workspace({ dark }: { dark: boolean }) {
  // Only set the starting pose here. CameraRig owns subsequent transitions.
  const [initialPosition] = useState(() => SHOTS[useStore.getState().focus].pos.toArray());
  const [ready, setReady] = useState(false);
  const setHovered = useStore((s) => s.setHovered);
  return (
    <div className={ready ? "canvas is-ready" : "canvas"} onPointerLeave={() => setHovered(null)}>
      <Canvas
        shadows
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ position: initialPosition, fov: 40 }}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={dark ? 0.36 : 0.96} />
        <hemisphereLight args={[dark ? "#819fd4" : "#f9fbff", "#c5bbae", dark ? .68 : 1.12]} />
        <directionalLight
          position={[4, 8, 5]}
          intensity={dark ? 1.02 : 2.05}
          color={dark ? "#96b5ef" : "#fff9f2"}
          castShadow
          shadow-normalBias={0.012}
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-4, 5, -4]} intensity={dark ? .75 : 1.5} color={dark ? "#ffddbc" : "#e8f1ff"} />
        <Suspense fallback={null}>
          <Scene dark={dark} />
          <Ready onReady={setReady} />
        </Suspense>
        <CameraRig />
      </Canvas>
    </div>
  );
}
