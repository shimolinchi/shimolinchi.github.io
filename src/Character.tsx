import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStore } from "./store";

const MODEL_URL = "/models/v3/character.glb";

export default function Character() {
  const hideForComputerShot = useStore(
    (state) => {
      if (state.viewMode === "free") return false;
      if (state.guidedTransitionStage === "leaving-screen") return true;
      if (state.guidedTransitionStage === "person-to-computer-before") return false;
      if (state.guidedTransitionStage === "person-to-computer-after") return true;
      if (state.guidedTransitionStage === "computer-to-person-before") return true;
      if (state.guidedTransitionStage === "computer-to-person-after") return false;
      return state.focus === "computer" || state.focus === "agencode";
    },
  );
  const { scene } = useGLTF(MODEL_URL);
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

  // Keep the monitor readable when free orbit starts at a screen close-up.
  // Restore the seated figure as soon as the camera clears the chair.
  useFrame(({ camera }) => {
    const { x, y, z } = camera.position;
    const behindChair = Math.abs(x) < .66 && z > -.17 && z < 1.68 && y < 2.98;
    model.visible = !hideForComputerShot && !(behindChair && useStore.getState().viewMode === "free");
  });

  return (
    <primitive
      object={model}
      visible={!hideForComputerShot}
      position={[0, 0.07, -0.06]}
      rotation={[0, Math.PI, 0]}
      scale={2.4}
    />
  );
}

useGLTF.preload(MODEL_URL);
