import { useModel } from "./lab/model";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

export default function Trophy() {
  const { scene } = useModel("trophy");
  const model = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    model.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
  }, [model]);

  return <primitive object={model} position={[-1.264, 1.338, -1.536]} scale={0.52} />;
}
