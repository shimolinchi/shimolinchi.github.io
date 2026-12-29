import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { LABELS } from "./content";
import useTheme from "./useTheme";
import Overlay from "./Overlay";
import { useStore, isProject, type HotspotId } from "./store";

const Workspace = lazy(() => import("./Workspace"));

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Normalized coordinates in the 1.36:1 overview frame, shared by the
// local loading poster and the live perspective camera.
const anchors: [HotspotId, number, number][] = [
  ["toolrack", 26.4, 55.9],
  ["trophy", 43.2, 51.2],
  ["notebook", 49, 59.1],
  ["agencode", 58.5, 45.8],
  ["person", 66.1, 54],
  ["deform", 18.6, 38.6],
  ["cimi", 42.6, 28.6],
  ["force", 70.6, 26.2],
  ["zip", 91.15, 28.9],
];

function Markers() {
  const show = useStore((s) => s.focus === "overview" && s.viewMode === "guided" && s.panelMode !== "fullscreen");
  const hovered = useStore((s) => s.hovered);
  const select = useStore((s) => s.select);
  const setHovered = useStore((s) => s.setHovered);
  if (!show) return null;
  return (
    <div className="markers">
      {anchors.map(([id, x, y]) => (
        <button key={id} className={hovered === id ? "marker active" : "marker"}
          data-project={isProject(id) || undefined} data-destination={id}
          style={{ left: x + "%", top: y + "%" }} aria-label={`查看${LABELS[id]}`}
          onPointerEnter={(e) => { if (e.pointerType === "mouse") setHovered(id); }}
          onPointerLeave={() => setHovered(null)}
          onClick={(event) => {
            select(id, "object");
            if (event.detail === 0) {
              // The activated marker unmounts. Follow it into the newly opened panel.
              requestAnimationFrame(() => {
                if (document.activeElement === document.body) {
                  document.querySelector<HTMLElement>(isProject(id) ? ".selected-project .project-link" : "#resume")
                    ?.focus({ preventScroll: true });
                }
              });
            }
          }}>
          <Plus aria-hidden />
          <span>{LABELS[id]}</span>
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);
  const panelMode = useStore((s) => s.panelMode);
  const hovered = useStore((s) => s.hovered);
  return (
    <main className={`workspace is-${panelMode}`}>
      <div className="stage" aria-hidden={panelMode === "fullscreen"} style={{cursor: hovered ? "pointer" : "auto"}}>
        <link rel="preload" href="/models/v3/character.glb" as="fetch" crossOrigin="anonymous" />
        <img className="poster" src="/workspace.webp" alt="" />
        <SceneBoundary onError={() => setFailed(true)}>
          <Suspense fallback={null}>
            <Workspace dark={theme.dark} />
          </Suspense>
        </SceneBoundary>
        <Markers />
      </div>
      <Overlay staticPreview={failed} theme={theme} />
    </main>
  );
}
