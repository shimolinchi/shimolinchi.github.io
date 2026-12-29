import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { LABELS } from "./content";
import useTheme from "./useTheme";
import Overlay from "./Overlay";
import { useStore, isProject, type HotspotId } from "./store";
import { initial, models, sky } from "./lab/resources";

const Workspace = lazy(() => {
  const workspace = import("./Workspace");
  // Warm the largest model alongside the engine. ModelLoader handles errors.
  if (initial.character) void models.character().catch(() => {});
  return workspace;
});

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
const front: [HotspotId, number, number][] = [
  ["trophy", 43, 50.4],
  ["notebook", 45, 59.4],
  ["agencode", 53.6, 46.1],
  ["person", 62.6, 56.4],
  ["deform", 20.2, 37.6],
  ["zip", 92.1, 29.6],
];

const rear: typeof front = [["cimi", 21.6, 55.1], ["toolrack", 73.2, 49]];

function Markers({ failed }: { failed: boolean }) {
  const anchors = useStore((s) => s.focus === "rear" ? rear : front);
  const show = useStore((s) => (s.focus === "overview" || (s.focus === "rear" && !failed)) && s.viewMode === "guided" && s.panelMode !== "fullscreen");
  const hovered = useStore((s) => s.hovered);
  const select = useStore((s) => s.select);
  const setHovered = useStore((s) => s.setHovered);
  if (!show) return null;
  return (
    <div className="markers" data-room={anchors === rear ? "rear" : "overview"}>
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
        {initial.window && <link rel="preload" href={sky} as="image" crossOrigin="anonymous" />}
        <img className="poster" src="/workspace.webp" alt="" />
        <SceneBoundary onError={() => setFailed(true)}>
          <Suspense fallback={null}>
            <Workspace dark={theme.dark} />
          </Suspense>
        </SceneBoundary>
        <Markers failed={failed} />
      </div>
      <Overlay staticPreview={failed} theme={theme} />
    </main>
  );
}
