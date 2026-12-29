import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from "lucide-react";
import { useStore } from "./store";

// Keep the original frame offsets of both synchronized views.
const times = [
  0, 100, 200, 300, 400, 500, 600, 700, 800, 896, 996, 1096, 1196, 1296, 1396, 1496, 1596, 1696, 1792, 1892,
];
const last = times.length - 1;
const views = [
  { name: "整体视角", src: new URL("./lab/media/cimi-tracking.webp", import.meta.url).href, x: 248, y: 24, w: 280, h: 376 },
  { name: "双指特写", src: new URL("./lab/media/cimi-contact.webp", import.meta.url).href, x: 144, y: 0, w: 512, h: 408 },
];

export default function ContactReplay() {
  const dialog = useRef<HTMLDialogElement>(null);
  const setOpen = useStore((s) => s.setReplayOpen);
  const [view, setView] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [slow, setSlow] = useState(false);
  const sheet = useRef<HTMLImageElement>(null);
  const viewport = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  // Store the static perimeter just once. Each tile below row 432 contains
  // the entire moving region for one frame, so seeking needs no prior frame.
  useLayoutEffect(() => {
    if (!ready) return;
    const canvas = viewport.current!;
    const ctx = canvas.getContext("2d");
    const image = sheet.current!;
    if (!ctx) {
      setReady(false);
      setPlaying(false);
      setFailed(true);
      return;
    }
    const { x, y, w, h } = views[view];
    ctx.drawImage(image, 0, 0, 768, 424, 0, 0, 768, 424);
    if (index) ctx.drawImage(image, (index % 5) * w, 432 + Math.floor(index / 5) * h, w, h, x, y, w, h);
  }, [index, ready, view]);

  useEffect(() => {
    if (!ready || !playing) return;
    if (index === last) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => setIndex(index + 1),
      (times[index + 1] - times[index]) * (slow ? 2 : 1),
    );
    return () => window.clearTimeout(timer);
  }, [index, playing, ready, slow]);

  function jump(to: number) {
    setPlaying(false);
    setIndex(Math.min(last, Math.max(0, to)));
  }
  function play() {
    if (index === last) setIndex(0);
    setPlaying(!playing);
  }
  const playLabel = playing ? "暂停" : index === last ? "重新播放" : "播放";
  return (
    <dialog
      ref={dialog}
      className="ft-replay"
      aria-labelledby="ft-title"
      onCancel={() => setOpen(false)}
      onClick={(e) => {
        if (e.target === dialog.current) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        jump(index + (e.key === "ArrowLeft" ? -1 : 1));
      }}
    >
      <div className="ft-inner">
        <header>
          <h2 id="ft-title">
            CIMI-Force <span>采集回放</span>
          </h2>
          <button aria-label="关闭回放" onClick={() => setOpen(false)}>
            <X aria-hidden />
          </button>
        </header>
        <div className="ft-options">
          <div className="ft-views" role="group" aria-label="回放视角">
            {views.map(({ name }, i) => (
              <button
                key={name}
                aria-pressed={i === view}
                onClick={() => {
                  if (i === view) return;
                  setReady(false);
                  setFailed(false);
                  setView(i);
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="ft-legend">
            <span>法向力 Fz</span>
            <span>力矩 Mxy</span>
          </div>
        </div>
        <div
          className="ft-viewport"
          role="img"
          aria-label={views[view].name + "，第 " + (index + 1) + " 帧，共 " + times.length + " 帧"}
          aria-description="实线为已走过的轨迹，虚线为后续轨迹，箭头表示受力和力矩方向。"
        >
          {!ready && <span role="status">{failed ? "回放未能加载，请切换视角重试" : "正在载入回放…"}</span>}
          <img
            key={view}
            ref={sheet}
            hidden
            src={views[view].src}
            alt=""
            draggable={false}
            onLoad={() => setReady(true)}
            onError={() => {
              setFailed(true);
              setPlaying(false);
            }}
          />
          <canvas ref={viewport} width={768} height={424} style={{visibility: ready ? "visible" : "hidden"}} />
        </div>
        <div className="ft-controls">
          <button disabled={!ready || !index} aria-label="上一帧" onClick={() => jump(index - 1)}>
            <ChevronLeft aria-hidden />
          </button>
          <button disabled={!ready} className="ft-play" onClick={play} aria-label={playLabel} title={playLabel}>
            {playing ? (
              <Pause aria-hidden />
            ) : index === last ? (
              <RotateCcw aria-hidden />
            ) : (
              <Play aria-hidden />
            )}
          </button>
          <button disabled={!ready || index === last} aria-label="下一帧" onClick={() => jump(index + 1)}>
            <ChevronRight aria-hidden />
          </button>
          <button className="ft-rate" aria-label="慢速回放" aria-pressed={slow} onClick={() => setSlow(!slow)}>
            {slow ? "0.5×" : "1×"}
          </button>
          <input
            aria-label="回放进度"
            aria-valuetext={"第 " + (index + 1) + " 帧"}
            type="range"
            min="0"
            max={last}
            value={index}
            onChange={(e) => jump(e.currentTarget.valueAsNumber)}
            disabled={!ready}
          />
          <output aria-live="off">
            {(times[index] / 1000).toFixed(2)} s · {index + 1} / {times.length}
          </output>
        </div>
      </div>
    </dialog>
  );
}
