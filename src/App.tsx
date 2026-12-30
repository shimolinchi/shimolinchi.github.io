import { Component, lazy, Suspense, useState, type ReactNode } from "react";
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

// The meshes handle all pointer input. Keep the same destinations reachable
// by keyboard without placing controls on top of the models.
const shortcuts = {
  overview: ["trophy", "notebook", "agencode", "person", "deform", "zip"],
  rear: ["cimi", "toolrack"],
} satisfies Record<"overview" | "rear", HotspotId[]>;

function SceneShortcuts({ failed }: { failed: boolean }) {
  const room = useStore((s) => s.viewMode === "guided" &&
    (s.focus === "overview" || (s.focus === "rear" && !failed)) ? s.focus : null);
  const select = useStore((s) => s.select);
  if (!room) return null;

  function open(id: HotspotId) {
    select(id, "object");
    // The shortcut unmounts. Move keyboard focus into the new section.
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) {
        document.querySelector<HTMLElement>(isProject(id) ? ".selected-project .project-link" : "#resume")
          ?.focus({ preventScroll: true });
      }
    });
  }

  return (
    <div className="scene-shortcuts" data-room={room}>
      {shortcuts[room].map((id) => (
        <button key={id} data-destination={id} onClick={() => open(id)}>
          查看{LABELS[id]}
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
      <div className="stage" style={{cursor: hovered ? "pointer" : "auto"}}>
        {initial.window && <link rel="preload" href={sky} as="image" crossOrigin="anonymous" />}
        <img className="poster" src="/workspace.webp" alt="" />
        <SceneBoundary onError={() => setFailed(true)}>
          <Suspense fallback={null}>
            <Workspace dark={theme.dark} />
          </Suspense>
        </SceneBoundary>
        <SceneShortcuts failed={failed} />
      </div>
      <Overlay staticPreview={failed} theme={theme} />
    </main>
  );
}
