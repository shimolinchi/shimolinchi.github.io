import { useDeferredValue, useEffect, useReducer, useState, type ReactNode } from "react";
import { useLoader } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { TextureLoader } from "three";
import CameraRig from "./CameraRig";
import Lab, { WindowView } from "./Lab";
import Character from "./Character";
import { KeyboardAndMouse, Monitor } from "./DeskEquipment";
import Hotspot from "./Hotspot";
import Notebook from "./Notebook";
import Trophy from "./Trophy";
import { DisplayedShot, initial, screen, visibleAssets } from "./lab/resources";
import { preloadModel } from "./lab/model";
import { useStore } from "./store";

// Start the smaller props with the scene build, after the engine has arrived.
if (initial.character) preloadModel("character");
if (initial.desk) {
  for (const key of ["monitor", "peripherals", "notebook", "trophy"] as const) preloadModel(key);
  useLoader.preload(TextureLoader, screen);
}

function Layer({ needed, children }: { needed: boolean; children: ReactNode }) {
  const [loaded, setLoaded] = useState(needed);
  useEffect(() => {
    if (needed) setLoaded(true);
  }, [needed]);
  return loaded || needed ? children : null;
}

export default function Scene({ dark }: { dark: boolean }) {
  // Keep the previous camera and objects visible until any new GLBs resolve.
  // The résumé responds to navigation immediately, even on a slow connection.
  const requested = useStore((s) => s.viewMode === "free" ? "free" : s.focus);
  const shot = useDeferredValue(requested);
  const show = visibleAssets(shot);
  // The floor uses a one-frame contact shadow. Refresh it once when the
  // chair enters or leaves, without rebaking on every camera frame.
  const [, refreshShadows] = useReducer((version: number) => version + 1, 0);
  return (
    <DisplayedShot.Provider value={shot}>
      <ContactShadows position={[0, 0, 0]} frames={1} resolution={512}
        scale={10} opacity={0.52} blur={1.5} far={2.6} color="#233454" />
      <Lab />
      <Layer needed={show.window}><WindowView dark={dark} /></Layer>
      <Layer needed={show.character}>
        <Hotspot id="person"><Character onVisibilityChange={refreshShadows} /></Hotspot>
      </Layer>
      <Layer needed={show.desk}>
        <Hotspot id="agencode"><Monitor /></Hotspot>
        <Hotspot id="computer"><KeyboardAndMouse /></Hotspot>
        <Hotspot id="notebook"><Notebook /></Hotspot>
        <Hotspot id="trophy"><Trophy /></Hotspot>
      </Layer>
      <CameraRig />
    </DisplayedShot.Provider>
  );
}
