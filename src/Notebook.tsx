import { useModel } from "./lab/model";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

export default function Notebook() {
  const { scene } = useModel("notebook");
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
