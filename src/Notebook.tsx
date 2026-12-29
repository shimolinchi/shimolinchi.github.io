import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

const MODEL_URL = "/models/v3/notebook.glb";

export default function Notebook() {
  const { scene } = useGLTF(MODEL_URL);
  const model = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    model.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
  }, [model]);

  // Level the slope baked into the cover and seat its lowest point on the worktop.
  return (
    <primitive
      object={model}
      position={[-1.264, 1.3194, -0.57]}
      rotation={[-.1238,.000385,-.006216]}
      scale={0.55}
    />
  );
}

useGLTF.preload(MODEL_URL);
