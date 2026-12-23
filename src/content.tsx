import type { Destination, Section, Project } from "./store";

export const PROFILE = {
  name: "王锐",
  nameEn: "Rui Wang",
  github: "shimolinchi",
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
  href?: string;
  linkLabel?: string;
}

export interface Panel {
  title: string;
  subtitle: string;
  items: PanelItem[];
}

const searchLink = (query: string) =>
  `https://www.google.com/search?q=${encodeURIComponent(query)}`;

export const PANELS: Record<Section, Panel> = {
  person: {
    title: PROFILE.name,
    subtitle: "我在哈尔滨工业大学（深圳）攻读硕士学位，研究灵巧手设计与机器人学习，关注机器人如何在狭小空间内稳定抓取陌生物体。",
    items: [
      {
        date: "教育背景",
        title: "哈尔滨工业大学（深圳）",
        education: [
          { degree: "硕士", detail: "本校推免 · 在读" },
          { degree: "本科", detail: "机器人工程 · 已毕业" },
        ],
        href: "https://www.hitsz.edu.cn/",
        linkLabel: "学校官网",
      },
      {
        date: "研究方向",
        title: "灵巧操作与机器人学习",
        description: "我在 Isaac Lab 中用强化学习训练机械臂和灵巧手协同抓取。在相同的物体布局下，我比较同一策略在有无障碍物信息时的抓取和放置表现。",
      },
      {
        date: "代表性研究 · IROS 2026 · 第一作者",
        title: "采用变截面肌腱传动的一体化 3D 打印灵巧手",
        description: "我负责手指机构设计、传动参数优化、样机装配与结构测试，研究如何将肌腱传动集成到一体化打印的手指中。",
      },
      {
        date: "合作研究 · 共同作者",
        title: "人手示范迁移与控制代码生成",
        description: "CIMI 从人手示范中学习指尖接触轨迹，我负责项目代码整理。AGenCode 利用仿真反馈，让编程智能体生成闭环控制程序。",
        links: [
          { label: "CIMI 论文", href: "https://arxiv.org/abs/2610.41028" },
          { label: "AGenCode 论文", href: "https://arxiv.org/abs/2612.20951" },
        ],
      },
      {
        date: "算法实习 · 2025.08 – 2025.12",
        title: "灵巧手遥操作与机器人装配",
        description: "我参与开发基于视觉和数据手套的遥操作系统，将人手动作映射到 RY-16 灵巧手，并结合视觉识别与 AUBO 机械臂，在真实装配任务中验证抓取和放置流程。",
      },
    ],
  },
  computer: {
    title: "算法项目",
    subtitle: "灵巧操作 · 强化学习 · 模仿学习",
    items: [
      { project: "force", title: LABELS.force },
      {
        project: "agencode", title: LABELS.agencode,
        date: "用编程智能体生成机器人控制策略",
        description: "编程智能体在仿真中编写、运行和修正控制代码。生成的程序能根据实时观测直接控制机器人，执行时无需调用大模型。在 XHand 的 18,200 个未参与开发的仿真抓取样例上，代码策略的成功率为 98.95%。",
        links: [
          { label: "项目主页", href: "https://agencodeweb.github.io/" },
          { label: "arXiv", href: "https://arxiv.org/abs/2612.20951" },
        ],
      },
      {
        project: "cimi", title: LABELS.cimi,
        date: "从人手示范学习灵巧操作 · 论文共同作者",
        description: "人手和机器人使用几何形状相同的指尖模块，从相同视角记录接触过程。CIMI 学习指尖接触轨迹，再协调手腕和手指动作，让 LEAP 和 Wuji 灵巧手从同一套人手示范中学会拾取硬币和小方块。",
        contribution: "负责项目代码整理。",
        links: [
          { label: "项目主页", href: "https://nus-lins-lab.github.io/CIMIWeb/" },
          { label: "arXiv", href: "https://arxiv.org/abs/2610.41028" },
        ],
      },
      {
        project: "zip", title: LABELS.zip,
        date: "大规模物理交互预训练与零样本操作",
        description: "ZIP 在仿真中用多达 10 万个物体练习抓取、推动和转动。面对新任务，规划器给出物体的目标位姿，策略根据当前观测控制机械臂和灵巧手，无需针对任务微调。",
        contribution: "参与目标条件强化学习策略的训练与评估，覆盖杂乱桌面、容器和柜体场景，并对比有无障碍物观测时的操作表现。",
        links: [
          { label: "项目主页", href: "https://zip-rss.pages.dev/" },
          { label: "训练过程", href: "https://zip-rss.pages.dev/#learning" },
        ],
      },
      {
        project: "deform", title: LABELS.deform,
        date: "可变形物体灵巧抓取",
        description: "在 Isaac Sim 和 UIPC 中训练 xArm 机械臂与 XHand 灵巧手协同抓取。通过有限元仿真模拟物体受力后的形变，结合轨迹回放，对比抓取刚体和柔性物体时的表现。",
        links: [
          { label: "GitHub（私有仓库）", href: "https://github.com/conradcao/DeformableDexGrasp" },
        ],
      },
    ],
  },
  notebook: {
    title: "论文与专利",
    subtitle: "灵巧手结构、传动与机器人感知",
    items: [
      { date: "IROS 2026", title: "Design of an Integrated 3D-Printed Hand with Variable Cross-Section Tendon Transmission for Dexterous Manipulation", description: "第一作者论文。", href: searchLink("Design of an Integrated 3D-Printed Hand with Variable Cross-Section Tendon Transmission for Dexterous Manipulation"), linkLabel: "检索论文" },
      { date: "CN117104334A", title: "一种差分舵轮及小车", description: "发明专利。", href: "https://patents.google.com/patent/CN117104334A/zh", linkLabel: "查看专利" },
      { date: "CN121505241A", title: "基于双路扩散的多模态大模型具身感知与控制系统", description: "发明专利。", href: "https://patents.google.com/patent/CN121505241A/zh", linkLabel: "查看专利" },
      { date: "202610548541.0", title: "一种一体化 3D 打印灵巧手指及运动学建模方法", description: "发明专利申请。", href: searchLink("202610548541.0 专利"), linkLabel: "检索专利" },
      { date: "202610548369.9", title: "一种基于变截面肌腱传动的 3D 打印手指机构", description: "发明专利申请。", href: searchLink("202610548369.9 专利"), linkLabel: "检索专利" },
    ],
  },
  trophy: {
    title: "获奖经历",
    subtitle: "机器人竞赛 · 科技创新 · 综合荣誉",
    items: [
      { date: "2026", title: "VEX 世界锦标赛参赛资格", href: "https://www.vexrobotics.com/competition", linkLabel: "赛事官网" },
      { date: "2025", title: "第十九届“挑战杯”全国大学生课外学术科技作品竞赛“人工智能+”专项赛二等奖", href: searchLink("第十九届 挑战杯 人工智能+ 专项赛"), linkLabel: "查看赛事" },
      { date: "2025", title: "第二届珠海国际灵巧操作挑战赛生产赛道优胜奖", href: searchLink("第二届珠海国际灵巧操作挑战赛 生产赛道"), linkLabel: "查看赛事" },
      { date: "2024", title: "VEX 世界锦标赛十六强", href: "https://www.vexrobotics.com/competition", linkLabel: "赛事官网" },
      { date: "2024", title: "第七届中国高校智能机器人创意大赛全国一等奖、最佳创意奖", href: searchLink("第七届 中国高校智能机器人创意大赛"), linkLabel: "查看赛事" },
      { date: "2023-2024", title: "VEX 亚洲公开赛大学组第二名", href: "https://www.robotevents.com/", linkLabel: "赛事平台" },
      { date: "2023-2024", title: "全国 VEX 机器人精英赛大学组一等奖", href: "https://www.robotevents.com/", linkLabel: "赛事平台" },
      { date: "2023-2024", title: "VEX 亚洲锦标赛技能赛冠军", href: "https://www.robotevents.com/", linkLabel: "赛事平台" },
      { date: "2023", title: "中国高校智能机器人创意大赛全国一等奖、最佳创意奖", href: searchLink("2023 中国高校智能机器人创意大赛"), linkLabel: "查看赛事" },
      { date: "2023-2024", title: "校优秀奖学金", href: "https://www.hitsz.edu.cn/", linkLabel: "学校官网" },
    ],
  },
  toolrack: {
    title: "结构项目",
    subtitle: "机械设计 · 加工装配 · 系统集成",
    items: [
      { date: "2025-2026", title: "一体化 3D 打印灵巧手", description: "负责手指结构设计、参数优化、加工装配与结构测试。", href: searchLink("integrated 3D printed dexterous hand tendon transmission"), linkLabel: "相关研究" },
      { date: "2025", title: "RY-16 灵巧手遥操作平台", description: "参与灵巧手本体、传感器与控制系统的集成和现场调试。", href: "https://github.com/shimolinchi", linkLabel: "GitHub" },
      { date: "2025", title: "机器人自动装配实验平台", description: "集成 AUBO 机械臂、灵巧手和视觉系统，完成夹持与装配流程。", href: "https://www.aubo-robotics.cn/", linkLabel: "AUBO" },
      { date: "2022-2024", title: "VEX 竞赛机器人", description: "参与竞赛机器人机械结构设计、加工装配和系统调试。", href: "https://www.vexrobotics.com/competition", linkLabel: "赛事官网" },
    ],
  },
};
