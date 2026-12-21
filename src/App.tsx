import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { LABELS } from "./content";
import Overlay from "./Overlay";
import { useStore, type Section } from "./store";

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
const anchors: [Section, number, number][] = [
  ["toolrack", 22, 45],
  ["trophy", 44.8, 22],
  ["notebook", 56, 43],
  ["computer", 66, 26],
  ["person", 81, 41],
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
          style={{ left: x + "%", top: y + "%" }} aria-label={`查看${LABELS[id]}`}
          onPointerEnter={(e) => { if (e.pointerType === "mouse") setHovered(id); }}
          onPointerLeave={() => setHovered(null)}
          onClick={() => select(id, "object")}>
          <Plus aria-hidden />
          <span>{LABELS[id]}</span>
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const [failed, setFailed] = useState(false);
  const panelMode = useStore((s) => s.panelMode);
  const hovered = useStore((s) => s.hovered);
  return (
    <main className={`workspace is-${panelMode}`}>
      <div className="stage" aria-hidden={panelMode === "fullscreen"} style={{cursor: hovered ? "pointer" : "auto"}}>
        <img className="poster" src="/workspace.webp" alt="" />
        <SceneBoundary onError={() => setFailed(true)}>
          <Suspense fallback={null}>
            <Workspace />
          </Suspense>
        </SceneBoundary>
        <Markers />
      </div>
      <Overlay staticPreview={failed} />
    </main>
  );
}
