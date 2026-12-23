import { useEffect, useLayoutEffect, useRef } from "react";
import {
  ChevronLeft, ChevronRight, Scan, ArrowUpRight, BookOpen, Box, BriefcaseBusiness, CodeXml, Cpu,
  FileText, Github, GraduationCap, Maximize2, Minimize2, Monitor, Mouse,
  PanelRightClose, PanelRightOpen, Shapes, Trophy, UserRound, Wrench,
} from "lucide-react";
import { LABELS, PANELS, PROFILE } from "./content";
import { GUIDED_FOCUSES, PROJECTS, isProject, navigationFocus, useStore, type Section } from "./store";
import type useTheme from "./useTheme";
import ViewModeControls from "./ViewModeControls";

const icons = {
  overview: Box, person: UserRound, computer: Monitor, notebook: BookOpen, trophy: Trophy, toolrack: Wrench,
};
const personalIcons = [GraduationCap, Shapes, BookOpen, CodeXml, BriefcaseBusiness];
const mobileLabels = ["全景", "简介", "算法", "论文", "获奖", "结构"];

function Navigation() {
  const focus = useStore((s) => s.focus);
  const select = useStore((s) => s.select);
  const hovered = useStore((s) => s.hovered);
  return (
    <nav className="dock glass" aria-label="工作空间导航">
      {GUIDED_FOCUSES.map((id, i) => {
        const Icon = icons[id];
        return (
          <button key={id} aria-current={navigationFocus(focus) === id ? "true" : undefined}
            aria-label={LABELS[id]} className={hovered && navigationFocus(hovered) === id ? "highlight" : undefined}
            onClick={() => select(id)}>
            <Icon aria-hidden />
            <span className="long-label">{LABELS[id]}</span>
            <span className="short-label">{mobileLabels[i]}</span>
          </button>
        );
      })}
    </nav>
  );
}

function Resume({ section, staticPreview }: { section: Section; staticPreview: boolean }) {
  const focus = useStore((s) => s.focus);
  const select = useStore((s) => s.select);
  const panel = PANELS[section];
  const person = section === "person";
  return (
    <div className="resume">
      <header className="intro">
        <h1 aria-live="polite">{panel.title}{person && <span lang="en">{PROFILE.nameEn}</span>}</h1>
        <p>{panel.subtitle}</p>
        {section === "computer" && !staticPreview && (
          <p className="project-hint"><Scan aria-hidden />点击项目，前往对应实验位</p>
        )}
        {person && (
          <a className="github" href={`https://github.com/${PROFILE.github}`} target="_blank" rel="noreferrer">
            <Github aria-hidden />{PROFILE.github}<ArrowUpRight aria-hidden />
          </a>
        )}
      </header>
      <ul className="entries">
        {panel.items.map((item, i) => {
          const Icon = person ? personalIcons[i] ?? UserRound
            : section === "notebook" ? FileText : section === "computer" ? Cpu : icons[section];
          const links = item.links ?? (item.href ? [{ label: item.linkLabel ?? "查看详情", href: item.href }] : []);
          return (
            <li key={item.title} data-project={item.project}
              className={item.project && focus === item.project ? "selected-project" : undefined}>
              <span className={`entry-icon tone-${person ? i : GUIDED_FOCUSES.indexOf(section) - 1}`}>
                <Icon aria-hidden />
              </span>
              <div>
                {item.date && <span className="entry-meta">{item.date}</span>}
                <h2>{item.project && !staticPreview ? (
                  <button type="button" className="project-link" aria-label={`前往 ${item.title} 实验位`}
                    aria-current={focus === item.project ? "location" : undefined}
                    onClick={() => item.project && select(item.project)}>
                    {item.title}<Scan aria-hidden />
                  </button>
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
                {item.description && <p>{item.description}</p>}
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
  const collapsed = panel === "collapsed";
  const fullscreen = panel === "fullscreen";
  const page = navigationFocus(focus);
  const section = page === "overview" ? "person" : page;
  const select = useStore((s) => s.select);
  const current = isProject(focus) ? PROJECTS.indexOf(focus) : -1;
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
    if (!isProject(focus) && previousFocus.current === focus) return;
    previousFocus.current = focus;
    const active = container.querySelector<HTMLElement>(".selected-project");
    container.scrollTop = active
      ? container.scrollTop + active.getBoundingClientRect().top - container.getBoundingClientRect().top - 12
      : 0;
  }, [focus, collapsed, fullscreen]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setPanel(panel === "rail" ? "collapsed" : "rail");
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [panel, setPanel]);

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
          {current >= 0 && !staticPreview && (
            <div className="project-tour glass" role="group" data-active={focus} aria-label="切换算法项目">
              <button aria-label="上一个项目" onClick={() => stepProject(-1)}>
                <ChevronLeft aria-hidden />
              </button>
              <span aria-live="polite">{LABELS[focus]}</span>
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
        {!fullscreen && !staticPreview && (focus === "overview" || mode === "free") && (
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
                <Icon aria-hidden />{section === "person" ? "个人简介" : LABELS[section]}
              </div>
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
    </>
  );
}
