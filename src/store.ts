import { create } from "zustand";

export const GUIDED_FOCUSES = ["overview", "person", "computer", "notebook", "trophy", "toolrack"] as const;
export type Focus = (typeof GUIDED_FOCUSES)[number];
export type Section = Exclude<Focus, "overview">;
export const PROJECTS = ["cimi", "agencode", "zip", "deform"] as const;
export type Project = (typeof PROJECTS)[number];
export type Destination = Focus | Project | "rear" | "force";
export type HotspotId = Section | Project | "force";
export function isProject(id: string): id is Project {
  return PROJECTS.some((project) => id === project);
}
// Treat the capture rig as a detail view of the CIMI project.
export function projectAt(id: Destination): Project | undefined {
  if (id === "force") return "cimi";
  return isProject(id) ? id : undefined;
}
export function navigationFocus(id: Destination): Focus {
  if (id === "rear") return "overview";
  return id === "force" || isProject(id) ? "computer" : id;
}
export function readDestination(): Destination {
  const id = window.location.hash.slice(1);
  if (id === "rear" || id === "force") return id;
  return GUIDED_FOCUSES.find((focus) => focus === id) ?? PROJECTS.find((project) => project === id) ?? "overview";
}

export type ViewMode = "guided" | "free";
export type PanelMode = "rail" | "fullscreen" | "collapsed";
export type GuidedTransitionStage =
  | "idle"
  | "leaving-screen"
  | "person-to-computer-before"
  | "person-to-computer-after"
  | "computer-to-person-before"
  | "computer-to-person-after";

interface State {
  focus: Destination;
  hovered: HotspotId | null;
  viewMode: ViewMode;
  panelMode: PanelMode;
  replayOpen: boolean;
  setReplayOpen: (open: boolean) => void;
  guidedTransitionStage: GuidedTransitionStage;
  select: (focus: Destination, source?: "navigation" | "object" | "history") => void;
  setHovered: (focus: HotspotId | null) => void;
  setViewMode: (mode: ViewMode) => void;
  setPanelMode: (mode: PanelMode) => void;
  setGuidedTransitionStage: (stage: GuidedTransitionStage) => void;
}

export const useStore = create<State>((set) => ({
  focus: readDestination(),
  hovered: null,
  viewMode: "guided",
  panelMode: "rail",
  replayOpen: false,
  setReplayOpen: (replayOpen) => set({ replayOpen, hovered: null }),
  guidedTransitionStage: "idle",
  // A project is an explicit request for a camera shot, even from the reader or free view.
  select: (focus, source = "navigation") => {
    // Keep Pages at the site root. History traversal must never add an entry.
    if (source !== "history" && readDestination() !== focus) {
      window.history.pushState(null, "", "#" + focus);
    }
    set((state) => ({
      focus,
      replayOpen: false,
      viewMode: source === "object" && !projectAt(focus) ? state.viewMode : "guided",
      hovered: null,
      panelMode: state.panelMode === "collapsed" &&
        ((projectAt(focus) && projectAt(state.focus)) ||
         (navigationFocus(focus) === "overview" && navigationFocus(state.focus) === "overview"))
        ? "collapsed"
        : !projectAt(focus) && state.panelMode === "fullscreen" ? "fullscreen" : "rail",
    }));
  },
  setHovered: (hovered) => set({ hovered }),
  setViewMode: (viewMode) => set({ viewMode, hovered: null }),
  setPanelMode: (panelMode) => set({ panelMode, hovered: null }),
  setGuidedTransitionStage: (guidedTransitionStage) => set({ guidedTransitionStage }),
}));
