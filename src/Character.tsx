import { useMemo } from "react";
import * as THREE from "three";
import { useModel } from "./lab/model";
import { useSightline } from "./useSightline";

export default function Character({ onVisibilityChange }: { onVisibilityChange: () => void }) {
  const chair = useSightline("chair", onVisibilityChange);
  const { scene } = useModel("character");
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      // The tinted lenses must not cast solid shadows over the eyes.
      object.castShadow = !object.material.transparent;
      object.receiveShadow = !object.material.transparent;
    });
    return clone;
  }, [scene]);

  return (
    <group ref={chair} position={[0, 0.07, -0.06]} rotation={[0, Math.PI, 0]} scale={2.4}>
      <primitive object={model} />
    </group>
  );
}
