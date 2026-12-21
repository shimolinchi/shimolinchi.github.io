import { create } from "zustand";

export const GUIDED_FOCUSES = ["overview", "person", "computer", "notebook", "trophy", "toolrack"] as const;
export type Focus = (typeof GUIDED_FOCUSES)[number];
export type Section = Exclude<Focus, "overview">;
export type ViewMode = "guided" | "free";
export type PanelMode = "rail" | "fullscreen" | "collapsed";
export type GuidedTransitionStage =
  | "idle"
  | "person-to-computer-before"
  | "person-to-computer-after"
  | "computer-to-person-before"
  | "computer-to-person-after";

interface State {
  focus: Focus;
  hovered: Section | null;
  viewMode: ViewMode;
  panelMode: PanelMode;
  guidedTransitionStage: GuidedTransitionStage;
  select: (focus: Focus, source?: "navigation" | "object") => void;
  setHovered: (focus: Section | null) => void;
  setViewMode: (mode: ViewMode) => void;
  setPanelMode: (mode: PanelMode) => void;
  setGuidedTransitionStage: (stage: GuidedTransitionStage) => void;
}

export const useStore = create<State>((set) => ({
  focus: "overview",
  hovered: null,
  viewMode: "guided",
  panelMode: "rail",
  guidedTransitionStage: "idle",
  // Free exploration only changes the article when an object is clicked.
  // Explicit navigation always goes to the corresponding preset.
  select: (focus, source = "navigation") =>
    set((state) => ({
      focus,
      viewMode: source === "object" ? state.viewMode : "guided",
      hovered: null,
      panelMode: state.panelMode === "fullscreen" ? "fullscreen" : "rail",
    })),
  setHovered: (hovered) => set({ hovered }),
  setViewMode: (viewMode) => set({ viewMode, hovered: null }),
  setPanelMode: (panelMode) => set({ panelMode, hovered: null }),
  setGuidedTransitionStage: (guidedTransitionStage) => set({ guidedTransitionStage }),
}));
