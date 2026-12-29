import { createContext } from "react";
import { useStore, type Destination } from "../store";

export const models = {
  character: () => import("../../public/models/v3/character.glb?packed"),
  monitor: () => import("../../public/models/v3/monitor-v3.glb?packed"),
  peripherals: () => import("../../public/models/v3/peripherals.glb?packed"),
  notebook: () => import("../../public/models/v3/notebook.glb?packed"),
  trophy: () => import("../../public/models/v3/trophy.glb?packed"),
};

export const sky = "/models/v3/shenzhen.webp";
export const screen = "/models/v3/screen.webp";

// The displayed camera may lag the UI while a newly visible model loads.
export const DisplayedShot = createContext<Destination | "free">("overview");

export function visibleAssets(focus: Destination | "free") {
  const rear = ["rear", "force", "cimi", "toolrack"].includes(focus);
  const desk = !rear && focus !== "zip" && focus !== "deform";
  return {
    desk,
    character: desk && focus !== "computer" && focus !== "agencode",
    window: !rear && focus !== "person",
  };
}

export const initial = visibleAssets(useStore.getState().focus);
