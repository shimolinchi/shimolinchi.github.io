import {
  LABELS, agencode, challengeResults, cimi, education, granted, hardware, iros, teleoperation, zipLinks,
} from "./content";
import type { Project, Section } from "./store";

type Link = { label: string; href: string };
type Highlight = {
  title: string;
  project?: Project;
  education?: typeof education.education;
  links?: Link[];
};

const paperLinks = ([paper, site]: Link[]) => [
  { label: "论文", href: paper.href },
  { label: "主页", href: site.href },
];
const handLinks = [
  { label: iros.date, href: iros.links[0].href },
  { label: "演示", href: iros.links[1].href },
];

// Keep the same destinations as the full CV, with shorter on-screen titles.
export const highlights: Record<Section, Highlight[]> = {
  person: [
    {
      title: education.title,
      education: [
        { degree: "硕士", detail: "推免 · 在读" },
        { degree: "本科", detail: "机器人工程" },
      ],
    },
    { title: "灵巧手结构设计与机器人学习" },
  ],
  computer: [
    {
      project: "cimi",
      title: "CIMI / CIMI-Force",
      links: [...paperLinks(cimi.links), { label: "硬件", href: hardware.href }],
    },
    { project: "agencode", title: LABELS.agencode, links: paperLinks(agencode.links) },
    { project: "zip", title: LABELS.zip, links: zipLinks },
    { project: "deform", title: LABELS.deform },
  ],
  notebook: [
    { title: "一体化 3D 打印灵巧手", links: handLinks },
    { title: "AGenCode · 控制代码生成", links: paperLinks(agencode.links) },
    { title: "CIMI · 接触模仿学习", links: paperLinks(cimi.links) },
    ...granted.map(({ title, links: [publication, grant] }) => ({
      title,
      links: [
        { label: "授权专利", href: grant.href },
        { label: "公开文本", href: publication.href },
      ],
    })),
  ],
  trophy: [
    { title: "“挑战杯”人工智能+ 专项赛二等奖", links: [{ label: "公示", href: challengeResults.href }] },
    { title: "珠海国际灵巧操作挑战赛优胜奖" },
    { title: "VEX 世界锦标赛十六强" },
    { title: "VEX 亚洲锦标赛技能赛冠军" },
    { title: "中国高校智能机器人创意大赛全国一等奖、最佳创意奖" },
  ],
  toolrack: [
    { title: "一体化 3D 打印灵巧手", links: handLinks },
    { title: "RY-16 灵巧手遥操作平台", links: teleoperation },
    { title: "机器人自动装配平台" },
    { title: "VEX 竞赛机器人" },
  ],
};
