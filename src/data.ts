export const dimensions = ["R", "I", "A", "S", "E", "C"] as const;
export type Dimension = (typeof dimensions)[number];
export const realms: Record<
  Dimension,
  {
    name: string;
    title: string;
    english: string;
    color: string;
    intro: string;
    verb: string;
    description: string;
    directions: string[];
  }
> = {
  R: {
    name: "实际型",
    title: "铸桥港",
    english: "THE MAKER",
    color: "#E34E0B",
    intro: "让散落的构件，重新成为生活的一部分。",
    verb: "建造",
    description: "对工具、设备和具体操作的兴趣。",
    directions: ["设备维护", "制造与装配", "工程技术"],
  },
  I: {
    name: "研究型",
    title: "回声观测站",
    english: "THE EXPLORER",
    color: "#0083E6",
    intro: "每一个微小的回声，都藏着值得追问的线索。",
    verb: "发现",
    description: "对观察、调查、实验和解释现象的兴趣。",
    directions: ["科学研究", "环境研究", "实验室技术"],
  },
  A: {
    name: "艺术型",
    title: "流光剧场",
    english: "THE CREATOR",
    color: "#FFF200",
    intro: "没有唯一的答案，让世界看见你的表达。",
    verb: "创造",
    description: "对创作、想象和艺术表达的兴趣。",
    directions: ["影视创作", "音乐创作", "舞台美术"],
  },
  S: {
    name: "社会型",
    title: "共鸣花园",
    english: "THE HELPER",
    color: "#6B9537",
    intro: "靠近、倾听，让孤立的光点重新相连。",
    verb: "联结",
    description: "对帮助、教学、照顾和服务他人的兴趣。",
    directions: ["教育与培训", "社会服务", "康复服务"],
  },
  E: {
    name: "企业型",
    title: "启航中枢",
    english: "THE INITIATOR",
    color: "#C80810",
    intro: "让不同的想法，走向一个共同的目的地。",
    verb: "引领",
    description: "对组织、协商、经营和推动计划的兴趣。",
    directions: ["运营管理", "市场营销", "商务拓展"],
  },
  C: {
    name: "常规型",
    title: "序列档案城",
    english: "THE ORGANIZER",
    color: "#1EC9D7",
    intro: "为纷繁的事物，找到清晰而有序的位置。",
    verb: "整理",
    description: "对记录、分类、核对和规范流程的兴趣。",
    directions: ["行政事务", "物流记录", "信息管理"],
  },
};
export const instrument = {
  id: "onet-mini-ip-2016-zh-game-draft-v1",
  name: "O*NET® Mini Interest Profiler · 中文游戏化开发版",
  source: "https://www.onetcenter.org/dl_files/Mini-IP.pdf",
  license: "https://www.onetcenter.org/license_toolsdev.html",
  status: "中文翻译与游戏化呈现尚未完成效度验证；仅供开发试用。",
  attribution:
    "This application includes information from the O*NET Career Exploration Tools by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA). Used under the O*NET Tools Developer License. O*NET® is a trademark of USDOL/ETA. The profile1 project has modified all or some of this information. USDOL/ETA has not approved, endorsed, or tested these modifications.",
};
export const options = ["非常不喜欢", "不喜欢", "不确定", "喜欢", "非常喜欢"];
const raw: [string, string][] = [
  ["Build kitchen cabinets", "制作厨房橱柜"],
  ["Develop a new medicine", "研发一种新药"],
  ["Write books or plays", "撰写书籍或戏剧"],
  [
    "Help people with personal or emotional problems",
    "帮助遇到个人问题或情绪困扰的人",
  ],
  ["Manage a department within a large company", "管理一家大型公司的一个部门"],
  [
    "Install software across computers on a large network",
    "在大型网络中的多台计算机上安装软件",
  ],
  ["Repair household appliances", "维修家用电器"],
  ["Study ways to reduce water pollution", "研究减少水污染的方法"],
  ["Compose or arrange music", "作曲或编曲"],
  ["Give career guidance to people", "为他人提供职业指导"],
  ["Start your own business", "创办自己的企业"],
  ["Operate a calculator", "使用计算器"],
  ["Assemble electronic parts", "组装电子零件"],
  ["Conduct chemical experiments", "开展化学实验"],
  ["Create special effects for movies", "为电影制作特效"],
  ["Perform rehabilitation therapy", "实施康复治疗"],
  ["Negotiate business contracts", "协商商业合同"],
  ["Keep shipping and receiving records", "记录货物的收发情况"],
  [
    "Drive a truck to deliver packages to offices and homes",
    "驾驶卡车向办公场所和住宅递送包裹",
  ],
  ["Examine blood samples using a microscope", "使用显微镜检查血液样本"],
  ["Paint sets for plays", "为戏剧绘制舞台布景"],
  [
    "Do volunteer work at a non-profit organization",
    "在非营利组织从事志愿工作",
  ],
  ["Market a new line of clothing", "推广一个新的服装系列"],
  ["Inventory supplies using a hand-held computer", "使用手持计算机盘点物资"],
  ["Test the quality of parts before shipment", "在发货前检验零件质量"],
  ["Develop a way to better predict the weather", "开发更准确预测天气的方法"],
  ["Write scripts for movies or television shows", "为电影或电视节目编写剧本"],
  ["Teach a high-school class", "为高中班级授课"],
  ["Sell merchandise at a department store", "在百货商店销售商品"],
  [
    "Stamp, sort, and distribute mail for an organization",
    "为机构给邮件盖邮戳、分类并分发",
  ],
];
// Appendix A suggested order, one R/I/A/S/E/C item in each of five rounds.
export const questions = raw.map(([en, zh], i) => ({
  id: i + 1,
  en,
  zh,
  dimension: dimensions[i % 6],
}));
export type Question = (typeof questions)[number];
