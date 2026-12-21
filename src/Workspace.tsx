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

export default function Workspace() {
  const [ready, setReady] = useState(false);
  const setHovered = useStore((s) => s.setHovered);
  return (
    <div className={ready ? "canvas is-ready" : "canvas"} onPointerLeave={() => setHovered(null)}>
      <Canvas
        shadows
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ position: SHOTS.overview.pos.toArray(), fov: 40 }}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={0.95} />
        <hemisphereLight args={["#f9fbff", "#c5bbae", 1.15]} />
        <directionalLight
          position={[4, 8, 5]}
          intensity={2.05}
          castShadow
          shadow-normalBias={0.012}
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-4, 5, -4]} intensity={1.5} color="#e8f1ff" />
        <Suspense fallback={null}>
          <Scene />
          <Ready onReady={setReady} />
        </Suspense>
        <CameraRig />
      </Canvas>
    </div>
  );
}
