import { useEffect, useLayoutEffect, useRef, type MouseEvent } from "react";
import {
  ChevronLeft, ChevronRight, CirclePlay, Scan, ArrowUpRight, BookOpen, Box, Rotate3D, Cpu,
  Download, FileText, Github, Mail, GraduationCap, Maximize2, Minimize2, Monitor, Mouse,
  PanelRightClose, PanelRightOpen, Shapes, Trophy, UserRound, Wrench,
} from "lucide-react";
import { LABELS, PANELS, PROFILE } from "./content";
import { GUIDED_FOCUSES, PROJECTS, projectAt, navigationFocus, useStore, type Destination, type Section } from "./store";
import type useTheme from "./useTheme";
import ViewModeControls from "./ViewModeControls";
import ContactReplay from "./ContactReplay";

const icons = {
  overview: Box, person: UserRound, computer: Monitor, notebook: BookOpen, trophy: Trophy, toolrack: Wrench,
};
const personalIcons = [GraduationCap, Shapes];
const mobileLabels = ["全景", "简介", "算法", "论文", "获奖", "结构"];

// Native fragment links support copying the URL and opening a new tab.
// A normal click also reselects the current shot when leaving free view.
function follow(event: MouseEvent<HTMLAnchorElement>, id: Destination) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  useStore.getState().select(id);
}

// The custom domain serves scripts and models, but its file routes exclude PDFs.
const externalCV = /^(www\.)?wangrui\.win$/.test(location.hostname);
const cvURL = externalCV ? new URL(PROFILE.resume, PROFILE.site).href : PROFILE.resume;

async function downloadCV(event: MouseEvent<HTMLAnchorElement>) {
  if (!externalCV || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  try {
    const file = await fetch(cvURL, { credentials: "omit" });
    if (!file.ok || !file.headers.get("content-type")?.startsWith("application/pdf")) throw new Error();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await file.blob());
    link.download = PROFILE.resume.slice(1);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  } catch {
    location.assign(cvURL);
  }
}

function Navigation() {
  const focus = useStore((s) => s.focus);
  const hovered = useStore((s) => s.hovered);
  return (
    <nav className="dock glass" aria-label="工作空间导航">
      {GUIDED_FOCUSES.map((id, i) => {
        const Icon = icons[id];
        return (
          <a key={id} href={`#${id}`} aria-current={navigationFocus(focus) === id ? "true" : undefined}
            aria-label={LABELS[id]} className={hovered && navigationFocus(hovered) === id ? "highlight" : undefined}
            onClick={(event) => follow(event, id)}>
            <Icon aria-hidden />
            <span className="long-label">{LABELS[id]}</span>
            <span className="short-label">{mobileLabels[i]}</span>
          </a>
        );
      })}
    </nav>
  );
}

function Resume({ section, staticPreview }: { section: Section; staticPreview: boolean }) {
  const focus = useStore((s) => s.focus);
  const panel = PANELS[section];
  const setReplayOpen = useStore(s=>s.setReplayOpen);
  const person = section === "person";
  return (
    <div className="resume">
      <header className="intro">
        <h1 aria-live="polite">{panel.title}{person && <span lang="en">{PROFILE.nameEn}</span>}</h1>
        {person && (
          <div className="contact">
            <a href={`mailto:${PROFILE.email}`}><Mail aria-hidden />{PROFILE.email}</a>
            <a href={`https://github.com/${PROFILE.github}`} target="_blank" rel="noreferrer">
              <Github aria-hidden />{PROFILE.github}<ArrowUpRight aria-hidden />
            </a>
          </div>
        )}
        <p>{panel.subtitle}</p>
        {section === "computer" && !staticPreview && (
          <p className="project-hint"><Scan aria-hidden />选择项目查看实验位，可用左右方向键切换</p>
        )}
      </header>
      <ul className="entries">
        {panel.items.map((item, i) => {
          const Icon = person ? personalIcons[i] ?? UserRound
            : section === "notebook" ? FileText : section === "computer" ? Cpu : icons[section];
          const links = item.links ?? [];
          return (
            <li key={item.title} data-project={item.project}
              className={item.project && projectAt(focus) === item.project ? "selected-project" : undefined}>
              <span className={`entry-icon tone-${person ? i : GUIDED_FOCUSES.indexOf(section) - 1}`}>
                <Icon aria-hidden />
              </span>
              <div>
                {item.date && <span className="entry-meta">{item.date}</span>}
                <h2>{item.project ? (
                  <a href={`#${item.project}`} className="project-link"
                    aria-label={staticPreview ? `查看 ${item.title} 介绍` : `前往 ${item.title} 实验位`}
                    aria-keyshortcuts="ArrowLeft ArrowRight"
                    aria-current={projectAt(focus) === item.project ? "location" : undefined}
                    onClick={(event) => item.project && follow(event, item.project)}>
                    {item.title}{!staticPreview && <Scan aria-hidden />}
                  </a>
                ) : item.title}</h2>
                {item.education && (
                  <dl className="education">
                    {item.education.map(({ degree, detail }) => (
                      <div key={degree}>
                        <dt>{degree}</dt>
                        <dd>{detail}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {item.project === "cimi" && (
                  <div className="capture-actions">
                    {!staticPreview && (
                      <a className="replay-link" href={focus === "force" ? "#cimi" : "#force"}
                        onClick={(e) => follow(e, focus === "force" ? "cimi" : "force")}>
                        <Scan aria-hidden />{focus === "force" ? "返回实验台" : "设备近景"}
                      </a>
                    )}
                    <button className="replay-link" aria-haspopup="dialog" onClick={() => setReplayOpen(true)}>
                      <CirclePlay aria-hidden />采集回放
                    </button>
                  </div>
                )}
                {item.description && <p>{item.description}</p>}
                {item.sceneNote && <p>{item.sceneNote}</p>}
                {item.contribution && <p className="contribution"><strong>我的工作</strong>{item.contribution}</p>}
                {links.length > 0 && (
                  <div className="entry-links">
                    {links.map(({ label, href }) => (
                      <a key={href} href={href} target="_blank" rel="noreferrer" aria-label={`${item.title} · ${label}`}>
                        {label}<ArrowUpRight aria-hidden />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Overlay({ staticPreview, theme }: { staticPreview: boolean; theme: ReturnType<typeof useTheme> }) {
  const focus = useStore((s) => s.focus);
  const mode = useStore((s) => s.viewMode);
  const panel = useStore((s) => s.panelMode);
  const setPanel = useStore((s) => s.setPanelMode);
  const replayOpen = useStore(s=>s.replayOpen);
  const collapsed = panel === "collapsed";
  const fullscreen = panel === "fullscreen";
  const page = navigationFocus(focus);
  const section = page === "overview" ? "person" : page;
  const select = useStore((s) => s.select);
  const activeProject = projectAt(focus);
  const current = activeProject ? PROJECTS.indexOf(activeProject) : -1;
  const stepProject = (step: number) => select(PROJECTS[(current + step + PROJECTS.length) % PROJECTS.length]);
  const Icon = icons[section];
  const toggle = useRef<HTMLButtonElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const previousPanel = useRef(panel);
  const previousFocus = useRef(focus);

  useLayoutEffect(() => {
    if (previousPanel.current === "collapsed" && panel === "rail" && document.activeElement === document.body) {
      toggle.current?.focus({ preventScroll: true });
    }
    if (collapsed) toggle.current?.focus({ preventScroll: true });
    previousPanel.current = panel;
  }, [panel, collapsed]);

  useLayoutEffect(() => {
    const container = scroll.current;
    if (!container || collapsed) return;
    if (!activeProject && previousFocus.current === focus) return;
    previousFocus.current = focus;
    const active = container.querySelector<HTMLElement>(".selected-project");
    if (!active) {
      container.scrollTop = 0;
      return;
    }
    // A rotation can change line wrapping above the selected project by hundreds of pixels.
    const align = () => {
      container.scrollTop += active.getBoundingClientRect().top - container.getBoundingClientRect().top - 12;
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(container);
    return () => observer.disconnect();
  }, [focus, activeProject, collapsed, fullscreen, staticPreview]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (useStore.getState().replayOpen || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === "Escape") {
        setPanel(panel === "rail" ? "collapsed" : "rail");
        return;
      }
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (event.key === " " && target.matches(".dock a, .project-link")) {
        event.preventDefault();
        target.click();
        return;
      }
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      // Limit shortcuts to project controls and the otherwise unfocused scene.
      const step = event.key === "ArrowRight" ? 1 : -1;
      if (target.matches(".project-link") && scroll.current?.contains(target)) {
        const links = Array.from(scroll.current.querySelectorAll<HTMLAnchorElement>(".project-link"));
        const index = links.findIndex((link) => link === target);
        const next = links[(index + step + links.length) % links.length];
        next.focus();
        next.click();
      } else if (current >= 0 && !fullscreen && (target === document.body || target.closest(".project-tour"))) {
        stepProject(step);
      } else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [panel, setPanel, current]);

  const themeButton = (
    <button type="button" className={fullscreen ? "theme-toggle round" : "theme-toggle glass"}
      aria-label={theme.label} title={theme.label} onClick={theme.toggle}>
      <span className="theme-symbol" aria-hidden="true" />
    </button>
  );
  const expandLabel = fullscreen ? "退出全屏阅读" : "全屏阅读";
  const toggleLabel = collapsed ? "显示简历" : "收起简历";
  return (
    <>
      {!fullscreen && (
        <header className="toolbar">
          {!staticPreview && page === "overview" && (
            <button type="button" className="turn-around glass"
              aria-label={focus === "rear" ? "转到前区" : "转到后区"}
              onClick={() => select(focus === "rear" ? "overview" : "rear")}>
              <Rotate3D aria-hidden />
              <span>{focus === "rear" ? "看前区" : "看后区"}</span>
            </button>
          )}
          {current >= 0 && (
            <div className="project-tour glass" role="group" data-active={activeProject} aria-label="切换算法项目" aria-keyshortcuts="ArrowLeft ArrowRight">
              <button aria-label="上一个项目" onClick={() => stepProject(-1)}>
                <ChevronLeft aria-hidden />
              </button>
              <span aria-live="polite">{focus === "deform" ? <>Deformable<wbr />DexGrasp</> : LABELS[focus]}</span>
              <button aria-label="下一个项目" onClick={() => stepProject(1)}>
                <ChevronRight aria-hidden />
              </button>
            </div>
          )}
          {staticPreview ? (
            <span role="status" className="scene-message" title="3D 场景暂时不可用，仍可通过导航浏览简历">静态预览</span>
          ) : <ViewModeControls />}
          {themeButton}
        </header>
      )}
      <div className="navigation">
        {!fullscreen && !staticPreview && (page === "overview" || mode === "free") && (
          <p className="hint">
            <Mouse aria-hidden />
            {mode === "free" ? "中键旋转 · 滚轮缩放 · 左键平移" : "蓝色标记探索算法项目 · 滚动切换视角"}
          </p>
        )}
        <Navigation />
      </div>
      <article className="panel" aria-label="个人简历">
        <header className="panel-tools">
          {!collapsed && (
            <>
              <div className="section-label">
                <Icon aria-hidden />
                <span className="long-label">{section === "person" ? "个人简介" : LABELS[section]}</span>
                <span className="short-label">{mobileLabels[GUIDED_FOCUSES.indexOf(section)]}</span>
              </div>
              <a className="round" href={`mailto:${PROFILE.email}`} aria-label="邮件联系王锐" title={PROFILE.email}>
                <Mail aria-hidden />
              </a>
              <a className="round download" href={cvURL} onClick={downloadCV} download aria-label="下载中文简历（PDF）" title="下载中文简历（PDF）">
                <Download aria-hidden />PDF
              </a>
              {fullscreen && themeButton}
              <button className="round" aria-label={expandLabel} title={expandLabel}
                aria-expanded={fullscreen} aria-controls="resume" onClick={() => setPanel(fullscreen ? "rail" : "fullscreen")}>
                {fullscreen ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
              </button>
            </>
          )}
          <button ref={toggle} className={collapsed ? "round glass" : "round"}
            aria-label={toggleLabel} title={toggleLabel} aria-expanded={!collapsed} aria-controls="resume"
            onClick={() => setPanel(collapsed ? "rail" : "collapsed")}>
            {collapsed ? <PanelRightOpen aria-hidden /> : <PanelRightClose aria-hidden />}
          </button>
        </header>
        <div id="resume" ref={scroll} hidden={collapsed} tabIndex={0} role="region" aria-label={PANELS[section].title}>
          <Resume section={section} staticPreview={staticPreview} />
        </div>
      </article>
      {replayOpen && <ContactReplay />}
    </>
  );
}
