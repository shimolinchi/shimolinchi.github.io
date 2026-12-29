import type { Destination, Section, Project } from "./store";

export const PROFILE = {
  name: "王锐",
  nameEn: "Rui Wang",
  github: "shimolinchi",
  email: "p13610779115@gmail.com",
  site: "https://shimolinchi.github.io/",
  resume: "/rui-wang-cv-zh.pdf",
};

export const LABELS: Record<Destination, string> = {
  force: "CIMI-Force", agencode: "AGenCode", cimi: "CIMI", zip: "ZIP", deform: "DeformableDexGrasp",
  overview: "全景", person: "关于我", computer: "算法项目",
  notebook: "论文专利", trophy: "获奖经历", toolrack: "结构项目",
};

export interface PanelItem {
  project?: Project;
  date?: string;
  title: string;
  description?: string;
  education?: { degree: string; detail: string }[];
  contribution?: string;
  links?: { label: string; href: string }[];
}

export interface Panel {
  title: string;
  subtitle: string;
  items: PanelItem[];
}

const iros = {
  date: "IROS 2026 · 第一作者",
  title: "Design of an Integrated 3D-Printed Hand with Variable Cross-Section Tendon Transmission for Dexterous Manipulation",
  links: [
    { label: "论文 DOI", href: "https://doi.org/10.1109/IROS61738.2026.11777457" },
    { label: "实验室演示", href: "https://www.youtube.com/watch?v=iqfyx_othOc" },
  ],
};
export const hand = {
  title: "采用变截面肌腱传动的一体化 3D 打印灵巧手",
  description: "将肌腱传动集成到一体化打印的手指中。我负责手指机构设计、传动参数优化、样机装配与结构测试。",
  links: iros.links,
};
const agencode = {
  date: "arXiv 预印本 · 共同作者（第五作者）",
  title: "AGenCode: Agents Synthesize Generalizable Low-Level Code Policies for Dexterous Manipulation and Humanoid Control",
  links: [
    { label: "arXiv 2612.20951", href: "https://arxiv.org/abs/2612.20951" },
    { label: "项目主页", href: "https://agencodeweb.github.io/" },
  ],
};
const cimi = {
  date: "arXiv 预印本 · 共同作者（第四作者）",
  title: "Contact Imitation Interface: Transferring Dexterous Skills by Showing How Contact Unfolds",
  contribution: "负责 CIMI 项目代码整理。",
  links: [
    { label: "arXiv 2610.41028", href: "https://arxiv.org/abs/2610.41028" },
    { label: "项目主页", href: "https://nus-lins-lab.github.io/CIMIWeb/" },
  ],
};
const teleoperation = [
  { label: "视觉遥操作", href: "https://github.com/shimolinchi/VisionTracker" },
  { label: "手套遥操作", href: "https://github.com/shimolinchi/GloveTracker" },
];

function grantedPatent(title: string, application: string, document: string,
  filed: string, published: string, granted: string): PanelItem {
  return {
    date: "发明专利 · 已授权",
    title,
    description: `申请号 ${application}。申请日 ${filed}，公开日 ${published}，授权公告日 ${granted}。`,
    links: [
      { label: `申请公布 CN${document}A`, href: `https://patents.google.com/patent/CN${document}A/zh` },
      { label: `授权公告 CN${document}B`, href: `https://patents.google.com/patent/CN${document}B/zh` },
    ],
  };
}

// The inventor's list supports the application numbers and topics only.
function handApplication(number: string, topic: string, entry: number): PanelItem {
  return {
    date: "发明专利申请 · 研究主题",
    title: topic,
    description: `申请号 ${number}`,
    links: [{ label: `闫磊老师专利清单 · 第 ${entry} 项`, href: "https://homepage.hit.edu.cn/yanlei" }],
  };
}

export const education = {
  date: "教育背景",
  title: "哈尔滨工业大学（深圳）",
  education: [
    { degree: "硕士", detail: "本校推免 · 在读" },
    { degree: "本科", detail: "机器人工程 · 已毕业" },
  ],
};

export const research = {
  date: "研究方向",
  title: "灵巧操作与机器人学习",
  description: "我在 Isaac Lab 中用强化学习训练机械臂和灵巧手协同抓取。在相同的物体布局下，我比较同一策略在有无障碍物信息时的抓取和放置表现。",
};

export const internship = {
  date: "算法实习 · 2025.08 – 2025.12",
  title: "灵巧手遥操作与机器人装配",
  description: "我参与开发视觉和数据手套遥操作系统，将人手动作映射到灵巧手，并结合视觉识别和 AUBO 机械臂，在真实装配任务中验证抓取和放置流程。",
  links: teleoperation,
};

export const papers: PanelItem[] = [{ ...iros, description: hand.description }, agencode, cimi];
export const patents = [
  grantedPatent("基于双路径环的多模态大模型具身感知方法及系统", "202610027084.0", "121505241", "2026.01.09", "2026.02.10", "2026.03.31"),
  grantedPatent("一种差分舵轮及小车", "202311207564.8", "117104334", "2023.09.19", "2023.11.24", "2026.07.17"),
  handApplication("202610548541.0", "一体化 3D 打印灵巧手指与运动学建模", 16),
  handApplication("202610548369.9", "变截面驱动与 3D 打印五指灵巧手", 17),
];

export const PANELS: Record<Section, Panel> = {
  person: {
    title: PROFILE.name,
    subtitle: "我在哈尔滨工业大学（深圳）攻读硕士学位，研究灵巧手设计与机器人学习，关注机器人如何在狭小空间内稳定抓取陌生物体。",
    items: [
      education, research,
      { date: iros.date, ...hand },
      {
        date: "合作研究 · 共同作者 · arXiv 预印本",
        title: "人手示范迁移与控制代码生成",
        description: "CIMI 从人手示范中学习指尖接触轨迹，我负责项目代码整理。AGenCode 让编程智能体利用仿真反馈生成闭环控制程序。",
        links: [
          { label: "CIMI 论文", href: cimi.links[0].href },
          { label: "AGenCode 论文", href: agencode.links[0].href },
        ],
      },
      internship,
    ],
  },
  computer: {
    title: "算法项目",
    subtitle: "灵巧操作 · 强化学习 · 模仿学习",
    items: [
      {
        project: "force", title: LABELS.force,
        date: "指尖接触与力分布 · 概念演示",
        description: "探头对准传感阵列，模拟指尖按压。左图用色点表示接触力从中心向外减弱，右图示意力随时间的变化。两图均由程序绘制。",
      },
      {
        project: "agencode", title: LABELS.agencode,
        date: "控制代码生成 · " + agencode.date,
        description: "编程智能体根据仿真反馈修正闭环控制代码，执行时无需调用大模型。论文报告，XHand 在 18,200 个未参与开发的仿真样例上抓取成功率为 98.95%。",
        links: agencode.links,
      },
      {
        project: "cimi", title: LABELS.cimi,
        date: "人手示范迁移 · " + cimi.date,
        description: "人手和机器人使用相同几何形状的指尖模块。CIMI 从人手示范中学习接触轨迹，让 LEAP 和 Wuji 灵巧手学会拾取硬币和小方块。",
        contribution: cimi.contribution,
        links: cimi.links,
      },
      {
        project: "zip", title: LABELS.zip,
        date: "大规模物理交互预训练与零样本操作",
        description: "ZIP 在仿真中用多达 10 万个物体练习抓取、推动和转动。面对新任务，策略根据目标位姿控制机械臂和灵巧手，无需微调。",
        contribution: "参与目标条件强化学习策略的训练与评估，覆盖杂乱桌面、容器和柜体场景，并对比有无障碍物观测时的操作表现。",
        links: [
          { label: "项目主页", href: "https://zip-rss.pages.dev/" },
          { label: "训练过程", href: "https://zip-rss.pages.dev/#learning" },
        ],
      },
      {
        project: "deform", title: LABELS.deform,
        date: "可变形物体灵巧抓取 · 模型示意",
        description: "用 Isaac Sim 和 UIPC 进行有限元仿真，比较刚体与柔性物体的抓取。展台以 xArm7 和 XHAND1 抓握的模型示意形变，旁边是未受力的对照样品。",
      },
    ],
  },
  notebook: {
    title: "论文与专利",
    subtitle: "灵巧手结构、机器人学习与具身感知",
    items: [
      ...papers, ...patents,
    ],
  },
  trophy: {
    title: "获奖经历",
    subtitle: "机器人竞赛 · 科技创新 · 综合荣誉",
    items: [
      { date: "2026", title: "VEX 世界锦标赛参赛资格" },
      { date: "2025", title: "第十九届“挑战杯”全国大学生课外学术科技作品竞赛“人工智能+”专项赛二等奖",
        links: [{ label: "组委会公示（按作品列示）", href: "https://www.tiaozhanbei.net/article/15822/" }] },
      { date: "2025", title: "第二届珠海国际灵巧操作挑战赛生产赛道优胜奖" },
      { date: "2024", title: "VEX 世界锦标赛十六强" },
      { date: "2024", title: "第七届中国高校智能机器人创意大赛全国一等奖、最佳创意奖" },
      { date: "2023-2024", title: "VEX 亚洲公开赛大学组第二名" },
      { date: "2023-2024", title: "全国 VEX 机器人精英赛大学组一等奖" },
      { date: "2023-2024", title: "VEX 亚洲锦标赛技能赛冠军" },
      { date: "2023", title: "中国高校智能机器人创意大赛全国一等奖、最佳创意奖" },
      { date: "2023-2024", title: "校优秀奖学金" },
    ],
  },
  toolrack: {
    title: "结构项目",
    subtitle: "机械设计 · 加工装配 · 系统集成",
    items: [
      { date: "2025-2026 · " + iros.date, ...hand },
      { date: "2025", title: "RY-16 灵巧手遥操作平台", description: "参与灵巧手本体、传感器与控制系统集成和现场调试。公开演示使用睿研智控 RY-H1(16)，分别通过 MediaPipe 视觉跟踪与 MANUS 数据手套映射手指动作。", links: teleoperation },
      { date: "2025", title: "机器人自动装配实验平台", description: "集成 AUBO 机械臂、灵巧手和视觉系统，完成夹持与装配流程。" },
      { date: "2022-2024", title: "VEX 竞赛机器人", description: "参与哈工大（深圳）南工麟云战队的机械结构设计、加工装配和系统调试。2024 年 Over Under 赛季担任二队队长、机械组主要设计者。" },
    ],
  },
};
