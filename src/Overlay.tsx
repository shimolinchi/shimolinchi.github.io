import { useEffect, useLayoutEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import {
  ChevronLeft, ChevronRight, CirclePlay, ArrowUpRight, BookOpen, Box, Rotate3D, Cpu,
  Download, FileText, Github, Mail, GraduationCap, Monitor,
  PanelRightClose, PanelRightOpen, Shapes, Trophy, UserRound, Wrench,
} from "lucide-react";
import { LABELS, PROFILE } from "./content";
import { highlights } from "./highlights";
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
    <nav className="dock glass" aria-label="工作空间导航"
      style={{ "--selection": GUIDED_FOCUSES.indexOf(navigationFocus(focus)) / (GUIDED_FOCUSES.length - 1) } as CSSProperties}>
      {GUIDED_FOCUSES.map((id) => {
        const Icon = icons[id];
        return (
          <a key={id} href={`#${id}`} aria-current={navigationFocus(focus) === id ? "true" : undefined}
            aria-label={LABELS[id]} title={LABELS[id]}
            className={hovered && navigationFocus(hovered) === id ? "highlight" : undefined}
            onClick={(event) => follow(event, id)}>
            <Icon aria-hidden />
          </a>
        );
      })}
    </nav>
  );
}

function Resume({ section, staticPreview }: { section: Section; staticPreview: boolean }) {
  const focus = useStore((s) => s.focus);
  const setReplayOpen = useStore(s=>s.setReplayOpen);
  const person = section === "person";
  return (
    <div className="resume">
      {person && (
        <header className="intro">
          <h1>{PROFILE.name}<span lang="en">{PROFILE.nameEn}</span></h1>
          <div className="contact">
            <a href={`mailto:${PROFILE.email}`}><Mail aria-hidden />{PROFILE.email}</a>
            <a href={`https://github.com/${PROFILE.github}`} target="_blank" rel="noreferrer"
              aria-label={`GitHub · ${PROFILE.github}`} title={`GitHub · ${PROFILE.github}`}>
              <Github aria-hidden /><span>{PROFILE.github}</span><ArrowUpRight aria-hidden />
            </a>
          </div>
        </header>
      )}
      <ul className="entries">
        {highlights[section].map((item, i) => {
          const Icon = person ? personalIcons[i] ?? UserRound
            : section === "notebook" ? FileText : section === "computer" ? Cpu : icons[section];
          const links = item.links ?? [];
          const hasRig = item.project === "cimi" && !staticPreview;
          return (
            <li key={item.title} data-project={item.project}
              className={item.project && projectAt(focus) === item.project ? "selected-project" : undefined}>
              <span className={`entry-icon tone-${person ? i : GUIDED_FOCUSES.indexOf(section) - 1}`}>
                <Icon aria-hidden />
              </span>
              <div>
                <h2>
                  {item.project ? (
                    <a href={`#${item.project}`} className="project-link"
                      aria-label={staticPreview ? `选择 ${item.title}` : `前往 ${LABELS[item.project]} 实验位`}
                      aria-keyshortcuts="ArrowLeft ArrowRight"
                      aria-current={(hasRig ? focus : projectAt(focus)) === item.project ? "location" : undefined}
                      onClick={(event) => item.project && follow(event, item.project)}>
                      {hasRig ? LABELS.cimi : item.title}
                    </a>
                  ) : item.title}
                  {hasRig && (
                    <>
                      <span aria-hidden="true">/</span>
                      <a href="#force" className="rig-link" aria-label="前往 CIMI-Force 数采设备"
                        aria-keyshortcuts="ArrowLeft ArrowRight"
                        aria-current={focus === "force" ? "location" : undefined}
                        onClick={(event) => follow(event, "force")}>CIMI-Force</a>
                    </>
                  )}
                </h2>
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
                {links.length > 0 && (
                  <div className="entry-links">
                    {links.map(({ label, href }) => (
                      <a key={href} href={href} target="_blank" rel="noreferrer" aria-label={`${item.title} · ${label}`}>
                        {label}<ArrowUpRight aria-hidden />
                      </a>
                    ))}
                    {item.project === "cimi" && (
                      <button aria-label="采集回放" aria-haspopup="dialog" onClick={() => setReplayOpen(true)}>
                        回放<CirclePlay aria-hidden />
                      </button>
                    )}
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
  const panel = useStore((s) => s.panelMode);
  const setPanel = useStore((s) => s.setPanelMode);
  const replayOpen = useStore(s=>s.replayOpen);
  const collapsed = panel === "collapsed";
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
  const panelSize = useRef({ height: 0, width: 0 });
  const resize = useRef<Animation>();

  useLayoutEffect(() => {
    if (previousPanel.current === "collapsed" && panel === "rail" && document.activeElement === document.body) {
      toggle.current?.focus({ preventScroll: true });
    }
    if (collapsed) toggle.current?.focus({ preventScroll: true });
    previousPanel.current = panel;
  }, [panel, collapsed]);

  // Let the contents change immediately, and ease the desktop rail to
  // their new height. An interrupted resize continues from its visible size.
  useLayoutEffect(() => {
    const node = scroll.current?.parentElement;
    if (!node) return;
    const previous = panelSize.current;
    const from = resize.current?.playState === "running" ? node.offsetHeight : previous.height;
    resize.current?.cancel();
    const height = node.offsetHeight;
    const width = node.offsetWidth;
    panelSize.current = { height, width };
    if (!collapsed && previous.width === width && from !== height &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      resize.current = node.animate([{ height: from + "px" }, { height: height + "px" }], {
        duration: 310, easing: "cubic-bezier(.22,.72,.25,1)",
      });
    }
  }, [section, collapsed]);

  useLayoutEffect(() => {
    const container = scroll.current;
    if (!container || collapsed) return;
    if (!activeProject && previousFocus.current === focus) return;
    const moving = activeProject && projectAt(previousFocus.current) && previousFocus.current !== focus;
    previousFocus.current = focus;
    const active = container.querySelector<HTMLElement>(".selected-project");
    if (!active) {
      container.scrollTop = 0;
      return;
    }
    // A rotation can change line wrapping above the selected project by hundreds of pixels.
    const align = (smooth: boolean) => {
      const area = container.getBoundingClientRect();
      const row = active.getBoundingClientRect();
      if (row.top >= area.top && row.bottom <= area.bottom) return;
      const top = container.scrollTop + row.top - area.top - 12;
      container.scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
    };
    align(!!moving && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    let width = container.clientWidth, viewportHeight = window.innerHeight;
    const observer = new ResizeObserver(() => {
      if (width === container.clientWidth && viewportHeight === window.innerHeight) return;
      width = container.clientWidth;
      viewportHeight = window.innerHeight;
      align(false);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [focus, activeProject, collapsed, staticPreview]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (useStore.getState().replayOpen || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === "Escape") {
        setPanel(panel === "rail" ? "collapsed" : "rail");
        return;
      }
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (event.key === " " && target.matches(".dock a, .project-link, .rig-link")) {
        event.preventDefault();
        target.click();
        return;
      }
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      // Limit shortcuts to project controls and the otherwise unfocused scene.
      const step = event.key === "ArrowRight" ? 1 : -1;
      if (target.matches(".project-link, .rig-link") && scroll.current?.contains(target)) {
        const links = Array.from(scroll.current.querySelectorAll<HTMLAnchorElement>(".project-link"));
        const entry = target.closest("[data-project]");
        const index = links.findIndex((link) => entry?.contains(link));
        if (index < 0) return;
        const next = links[(index + step + links.length) % links.length];
        next.focus({ preventScroll: true });
        next.click();
      } else if (current >= 0 && (target === document.body || target.closest(".project-tour"))) {
        stepProject(step);
      } else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [panel, setPanel, current]);

  const toggleLabel = collapsed ? "显示简历" : "收起简历";
  return (
    <>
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
        <button type="button" className="theme-toggle glass"
          aria-label={theme.label} title={theme.label} onClick={theme.toggle}>
          <span className="theme-symbol" aria-hidden="true" />
        </button>
      </header>
      <div className="navigation">
        <Navigation />
      </div>
      <article className="panel" aria-label="个人简历">
        <header className="panel-tools">
          {!collapsed && (
            <>
              <div className="section-label" role={section === "person" ? undefined : "heading"}
                aria-level={section === "person" ? undefined : 1}>
                <Icon aria-hidden />
                <span className="long-label">{section === "person" ? "个人简介" : LABELS[section]}</span>
                <span className="short-label">{mobileLabels[GUIDED_FOCUSES.indexOf(section)]}</span>
              </div>
              <a className="round download" href={cvURL} onClick={downloadCV} download aria-label="下载中文简历（PDF）" title="下载中文简历（PDF）">
                <Download aria-hidden />PDF
              </a>
            </>
          )}
          <button ref={toggle} className={collapsed ? "round glass" : "round"}
            aria-label={toggleLabel} title={toggleLabel} aria-expanded={!collapsed} aria-controls="resume"
            onClick={() => setPanel(collapsed ? "rail" : "collapsed")}>
            {collapsed ? <PanelRightOpen aria-hidden /> : <PanelRightClose aria-hidden />}
          </button>
        </header>
        <div id="resume" ref={scroll} hidden={collapsed} tabIndex={0} role="region" aria-label={section === "person" ? PROFILE.name : LABELS[section]}>
          <Resume key={section} section={section} staticPreview={staticPreview} />
        </div>
      </article>
      {replayOpen && <ContactReplay />}
    </>
  );
}
