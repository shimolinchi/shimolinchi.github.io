import { Compass, Orbit } from "lucide-react";
import { useStore } from "./store";

export default function ViewModeControls() {
  const mode = useStore((s) => s.viewMode);
  const setMode = useStore((s) => s.setViewMode);
  return (
    <div className="view-mode glass" role="group" aria-label="视角模式">
      <button aria-label="引导" aria-pressed={mode === "guided"} onClick={() => setMode("guided")}>
        <Compass aria-hidden />引导
      </button>
      <button aria-label="自由" aria-pressed={mode === "free"} onClick={() => setMode("free")}>
        <Orbit aria-hidden />自由
      </button>
    </div>
  );
}
