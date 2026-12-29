import { renderToStaticMarkup } from "react-dom/server";
import { PROFILE, PANELS, education, research, internship, papers, hand, patents, type PanelItem } from "../src/content";
import styles from "./resume.css?inline";

export const filename = PROFILE.resume.slice(1);
const view = (id: string) => PROFILE.site + "#" + id;

function Links({ links }: Pick<PanelItem, "links">) {
  return <span className="links">{links?.map(({ href, label }) =>
    <a key={href} href={href}>{label}</a>)}</span>;
}

function Footer({ page }: { page: number }) {
  return <footer>
    <a href={PROFILE.site}>shimolinchi.github.io</a>
    <span>{PROFILE.name}　/　{PROFILE.nameEn}　　 {page} / 2</span>
  </footer>;
}

function Research() {
  return <main>
    <header>
      <div>
        <h1>{PROFILE.name} <small>{PROFILE.nameEn}</small></h1>
        <strong>灵巧手设计　/　机器人学习</strong>
      </div>
      <div className="contact">
        <a href={"mailto:" + PROFILE.email}>{PROFILE.email}</a>
        <a href={"https://github.com/" + PROFILE.github}>github.com/{PROFILE.github}</a>
        <a href={PROFILE.site}>shimolinchi.github.io</a>
      </div>
    </header>
    <section>
      <h2>教育与研究方向</h2>
      <h3>{education.title}</h3>
      <p className="degrees">{education.education.map(({ degree, detail }) =>
        <span key={degree}><b>{degree}</b>　{detail}</span>)}</p>
      <p>{research.description}</p>
    </section>
    <section>
      <h2>实习经历</h2>
      <h3>{internship.title}<span>{internship.date}</span></h3>
      <p>{internship.description} <Links links={internship.links} /></p>
    </section>
    <section>
      <h2>学术论文</h2>
      {papers.map((paper) => <article key={paper.title}>
        <div className="meta"><b>{paper.date}</b><Links links={paper.links} /></div>
        <h3 lang="en">{paper.title}</h3>
        {paper.description && <p>{paper.description}</p>}
        {paper.contribution && <p>{paper.contribution}</p>}
      </article>)}
    </section>
    <section>
      <h2>发明专利与申请</h2>
      {patents.map((patent) => <article key={patent.title}>
        <h3>{patent.title}<span>{patent.date}</span></h3>
        <p>{patent.description} <Links links={patent.links} /></p>
      </article>)}
    </section>
    <Footer page={1} />
  </main>;
}

function Projects() {
  return <main className="projects">
    <header><h1>项目与获奖经历</h1><strong>{PROFILE.name}　/　{PROFILE.nameEn}</strong></header>
    <section>
      <h2>算法项目</h2>
      {PANELS.computer.items.map((item) => <article key={item.project}>
        <h3><a href={view(item.project!)}>{item.title}</a><span>{item.date}</span></h3>
        <p>{item.description}{item.contribution && " " + item.contribution}</p>
      </article>)}
    </section>
    <section>
      <h2>结构与系统集成</h2>
      {PANELS.toolrack.items.filter((item) => item.title !== hand.title).map((item) => <article key={item.title}>
        <h3>{item.title}<span>{item.date}</span></h3>
        <p>{item.description}</p>
      </article>)}
    </section>
    <section>
      <h2>竞赛与荣誉</h2>
      {PANELS.trophy.items.map((item) => <div className="award" key={item.title}>
        <time>{item.date}</time><span>{item.title}</span>
      </div>)}
    </section>
    <Footer page={2} />
  </main>;
}

export const renderResume = (fontStylesheet: string) => "<!DOCTYPE html>" + renderToStaticMarkup(
  <html lang="zh-CN">
    <head>
      <meta charSet="utf-8" />
      <title>{`${PROFILE.name} · ${PROFILE.nameEn} | 个人简历`}</title>
      <link rel="stylesheet" href={fontStylesheet} />
      <style dangerouslySetInnerHTML={{ __html: styles }} />
    </head>
    <body><Research /><Projects /></body>
  </html>
);
