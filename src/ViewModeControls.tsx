import { Compass, Orbit } from "lucide-react";
import { useStore } from "./store";

export default function ViewModeControls() {
  const mode = useStore((s) => s.viewMode);
  const setMode = useStore((s) => s.setViewMode);
  return (
    <div className="view-mode glass" role="group" aria-label="视角模式">
      <button aria-label="引导" title="滚动切换视角" aria-pressed={mode === "guided"} onClick={() => setMode("guided")}>
        <Compass aria-hidden />引导
      </button>
      <button aria-label="自由" title="中键旋转，滚轮缩放，左键平移" aria-pressed={mode === "free"} onClick={() => setMode("free")}>
        <Orbit aria-hidden />自由
      </button>
    </div>
  );
}
