import { useEffect, useLayoutEffect, useRef } from "react";
import {
  ArrowUpRight, BookOpen, Box, BriefcaseBusiness, CodeXml, Cpu,
  FileText, Github, GraduationCap, Maximize2, Minimize2, Monitor, Mouse,
  PanelRightClose, PanelRightOpen, Shapes, Trophy, UserRound, Wrench,
} from "lucide-react";
import { LABELS, PANELS, PROFILE } from "./content";
import { GUIDED_FOCUSES, useStore, type Section } from "./store";
import useTheme from "./useTheme";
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
          <button key={id} aria-current={focus === id ? "true" : undefined}
            aria-label={LABELS[id]} className={hovered === id ? "highlight" : undefined}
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

function Resume({ section }: { section: Section }) {
  const panel = PANELS[section];
  const person = section === "person";
  return (
    <div className="resume">
      <header className="intro">
        <h1 aria-live="polite">{panel.title}{person && <span lang="en">{PROFILE.nameEn}</span>}</h1>
        <p>{panel.subtitle}</p>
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
            <li key={item.title}>
              <span className={`entry-icon tone-${person ? i : GUIDED_FOCUSES.indexOf(section) - 1}`}>
                <Icon aria-hidden />
              </span>
              <div>
                {item.date && <span className="entry-meta">{item.date}</span>}
                <h2>{item.title}</h2>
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

export default function Overlay({ staticPreview }: { staticPreview: boolean }) {
  const focus = useStore((s) => s.focus);
  const mode = useStore((s) => s.viewMode);
  const panel = useStore((s) => s.panelMode);
  const setPanel = useStore((s) => s.setPanelMode);
  const collapsed = panel === "collapsed";
  const fullscreen = panel === "fullscreen";
  const section = focus === "overview" ? "person" : focus;
  const Icon = icons[section];
  const toggle = useRef<HTMLButtonElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const previousPanel = useRef(panel);

  useLayoutEffect(() => {
    if (previousPanel.current === "collapsed" && panel === "rail" && document.activeElement === document.body) {
      toggle.current?.focus({ preventScroll: true });
    }
    if (collapsed) toggle.current?.focus({ preventScroll: true });
    previousPanel.current = panel;
  }, [panel, collapsed]);

  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
  }, [focus]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setPanel(panel === "rail" ? "collapsed" : "rail");
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [panel, setPanel]);

  const theme = useTheme();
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
          {staticPreview ? (
            <span role="status" className="scene-message" title="3D 场景暂时不可用，仍可通过导航浏览简历">静态预览</span>
          ) : <ViewModeControls />}
          {themeButton}
        </header>
      )}
      <div className="navigation">
        {!fullscreen && !staticPreview && (focus === "overview" || mode === "free") && (
          <p className={mode === "free" ? "hint free-hint" : "hint"}>
            <Mouse aria-hidden />
            {mode === "free" ? "中键旋转 · 滚轮缩放 · 左键平移" : "滚动切换视角 · 点击物品查看详情"}
          </p>
        )}
        <Navigation />
      </div>
      <article className="panel" aria-label="个人简历">
        <header className="panel-tools">
          {!collapsed && (
            <>
              <div className="section-label">
                <Icon aria-hidden />{section === "person" ? "个人简介" : "个人简历"}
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
          <Resume section={section} />
        </div>
      </article>
    </>
  );
}
