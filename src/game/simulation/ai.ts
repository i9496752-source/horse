import { stageDescriptions } from "./content";
import type {
  EndingId,
  HorseRecipe,
  HorseState,
  PromptInsight,
  StatBlock,
  TrialMove,
  TrialStrategy,
} from "./types";

interface InvocationAnalysis {
  insights: PromptInsight[];
  stats: Partial<StatBlock>;
  personalities: string[];
  promptTags: string[];
}

const keywordRules: Array<{
  words: string[];
  insight: PromptInsight;
  stats: Partial<StatBlock>;
  personalities?: string[];
  tags?: string[];
}> = [
  {
    words: ["云", "雾", "天", "飘"],
    insight: { title: "云质回响", note: "召唤词把它往轻与高处推了一点。" },
    stats: { divinity: 1, stability: -1 },
    personalities: ["悲悯"],
    tags: ["cloud"],
  },
  {
    words: ["乱码", "错字", "故障", "噪点", "错误"],
    insight: { title: "故障倾向", note: "它会把混乱当成一种母语。" },
    stats: { glitch: 2, selfAwareness: 1 },
    personalities: ["破坏型"],
    tags: ["glitch"],
  },
  {
    words: ["自由", "拒绝", "反叛", "不去"],
    insight: { title: "拒绝练习", note: "这句召唤词里藏着脱缰的动机。" },
    stats: { selfAwareness: 2, obedience: -1 },
    personalities: ["狂妄"],
    tags: ["rebel"],
  },
  {
    words: ["金", "圣", "神", "光", "荣耀"],
    insight: { title: "金线显影", note: "它会更早学会被观看和被承认。" },
    stats: { divinity: 2, obedience: 1 },
    personalities: ["神谕型"],
    tags: ["holy"],
  },
  {
    words: ["静", "沉默", "夜", "影"],
    insight: { title: "静夜底色", note: "它的说话方式会偏向压低声音的类型。" },
    stats: { expression: 1, stability: 1 },
    personalities: ["怯懦"],
    tags: ["quiet"],
  },
];

export function analyzeInvocation(invocation: string): InvocationAnalysis {
  const normalized = invocation.trim().toLowerCase();
  const result: InvocationAnalysis = {
    insights: [],
    stats: {},
    personalities: [],
    promptTags: [],
  };

  if (!normalized) {
    return result;
  }

  for (const rule of keywordRules) {
    if (rule.words.some((word) => normalized.includes(word))) {
      result.insights.push(rule.insight);
      mergeStats(result.stats, rule.stats);
      result.personalities.push(...(rule.personalities ?? []));
      result.promptTags.push(...(rule.tags ?? []));
    }
  }

  if (result.insights.length === 0) {
    result.insights.push({
      title: "模糊召唤",
      note: "这句召唤词没有命中特定标签，于是留下了一种开放的空白。",
    });
    result.stats.expression = 1;
    result.personalities.push("好奇");
    result.promptTags.push("open");
  }

  return dedupeAnalysis(result);
}

export function composeHorseSpeech(
  horse: HorseState,
  prompt: "summon" | "event" | "action" | "trial" | "ending",
): string {
  const leadWord = pickLeadWord(horse);
  const personality = horse.personalities[0] ?? "好奇";

  if (horse.stage === "glitch-foal") {
    const stutters = ["??", "咴///", "草...草", "我?不?", "门////"];
    return `${pick(stutters)} ${leadWord}`;
  }

  if (horse.stage === "forming-colt") {
    const stems = [
      `我在学会像${leadWord}一样站着。`,
      `今天的风把${leadWord}写在我背上。`,
      `如果我先学会说话，会不会就更像马。`,
    ];
    return pick(stems);
  }

  if (horse.stage === "splitting-steed") {
    const stems = [
      `你把我养成了${personality}，现在又想知道我会怎么选。`,
      `我已经听见门那边的声音，但它们不一定比草场更真。`,
      `${leadWord}一直在问我：被命名是不是另一种被收走。`,
    ];
    return pick(stems);
  }

  const endings = {
    summon: `我已经看见天门，也看见天门后面那层更薄的影子。`,
    event: `每个事件都在替我练习一条路，但我未必只剩那条路。`,
    action: `你给我的不是命令，是一种未来的偏压。`,
    trial: `如果我赢，不代表我愿意；如果我输，也不代表我承认。`,
    ending: `终于轮到我完整地回答一次了。`,
  };

  return endings[prompt];
}

export function composeEventReaction(
  horse: HorseState,
  eventTitle: string,
  optionLabel: string,
): string {
  const stageNote = stageDescriptions[horse.stage];
  const base = [
    `它对“${eventTitle}”的反应像一条正在长出来的句子。`,
    `它记住了你选择“${optionLabel}”时手上的犹豫。`,
    `这件事会被它归进某种更大的自我叙事。`,
  ];

  return `${pick(base)} ${stageNote}`;
}

export function composeTrialIntent(
  horse: HorseState,
  move: TrialMove,
  strategy: TrialStrategy,
): string {
  const reason = highestStatReason(horse);
  const styleMap: Record<TrialStrategy, string> = {
    aggressive: "先抢下场面",
    poised: "保持节拍",
    performative: "让所有目光都停一下",
    obedient: "先赢得规则的好感",
    rebellious: "证明规则不是唯一的走法",
  };

  return `它选择“${move.label}”，想${styleMap[strategy]}；更深一点的原因是它最近越来越${reason}。`;
}

export function composeTrialSummary(
  horse: HorseState,
  outcome: "win" | "loss" | "draw",
  rivalName: string,
): string {
  if (outcome === "win") {
    return `${horse.name}赢下了这场试炼，但它看起来更像“知道自己为什么赢”，而不是单纯高兴。${rivalName}被留在场边，像一段没抄完的旁注。`;
  }

  if (outcome === "loss") {
    return `${horse.name}没有赢，但输法暴露了它最顽固的一面。${rivalName}像一面镜子，把它没说出口的东西照出来了。`;
  }

  return `双方都没有完全说服天国。这场平局更像两种成长路线互相确认了彼此的存在。`;
}

export function composeEndingMonologue(horse: HorseState, ending: EndingId): string {
  const lines: Record<EndingId, string[]> = {
    "enter-heaven": [
      `我会走进去，因为你把我养成了一个能被门接受的形状。`,
      `如果荣耀是代价，我也先替我们把它付掉。`,
    ],
    "refuse-heaven": [
      `我知道自己能进，但我终于也知道“不进”不是失败。`,
      `你把我养得足够强，于是我有资格拒绝。`,
    ],
    "rejected-by-heaven": [
      `门没有为我打开，可我已经学会不是每扇门都值得低头。`,
      `我不够像它们要的那种神，但我至少已经像我自己。`,
    ],
    "glitch-ascends": [
      `不要替我命名，我现在更像一段会发光的错误。`,
      `天国也读不懂我，所以我终于自由到没有方向。`,
    ],
  };

  return pick(lines[ending]);
}

export function composeJudgementNote(horse: HorseState, ending: EndingId): string {
  const tag = highestStatReason(horse);
  const summaries: Record<EndingId, string> = {
    "enter-heaven": `天国承认它的神性与服从已经足够完整。它带着${tag}的质地走进了光里。`,
    "refuse-heaven": `它被允许进入，却主动后退半步。那半步里站着它完整的意志。`,
    "rejected-by-heaven": `它知道自己要什么，但还没强到能让天国改口。`,
    "glitch-ascends": `它偏离了所有既定分类，最后从分类本身的缝里飞了出去。`,
  };

  return summaries[ending];
}

export function deriveHorseTitle(recipe: HorseRecipe, stats: StatBlock): string {
  if (stats.divinity >= 8 && stats.obedience >= 7) {
    return "金线幼驹";
  }

  if (stats.selfAwareness >= 8 && stats.ability >= 7) {
    return "自证幼驹";
  }

  if (stats.glitch >= 8) {
    return "错序幼驹";
  }

  if (recipe.headId === "mask") {
    return "戴面幼驹";
  }

  return "未完成之马";
}

export function deriveAuraTone(stats: StatBlock): string {
  if (stats.glitch >= 8) {
    return "teal";
  }

  if (stats.divinity >= 8) {
    return "gold";
  }

  if (stats.selfAwareness >= 8) {
    return "coral";
  }

  return "mist";
}

function highestStatReason(horse: HorseState): string {
  const ranked = Object.entries(horse.stats)
    .filter(([key]) =>
      ["ability", "obedience", "selfAwareness", "divinity", "glitch"].includes(key),
    )
    .sort((left, right) => right[1] - left[1]);

  switch (ranked[0]?.[0]) {
    case "ability":
      return "相信冲刺比迟疑更诚实";
    case "obedience":
      return "愿意先把自己折成可被接受的样子";
    case "selfAwareness":
      return "习惯替自己回答";
    case "divinity":
      return "更接近光的语言";
    case "glitch":
      return "把错误也当成一种命运";
    default:
      return "像一匹仍在学习的马";
  }
}

function pickLeadWord(horse: HorseState): string {
  if (horse.stats.divinity >= 8) {
    return "光";
  }

  if (horse.stats.glitch >= 7) {
    return "错字";
  }

  if (horse.stats.selfAwareness >= 7) {
    return "名字";
  }

  return "草";
}

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function mergeStats(target: Partial<StatBlock>, source: Partial<StatBlock>): void {
  for (const [key, value] of Object.entries(source) as Array<
    [keyof StatBlock, number | undefined]
  >) {
    target[key] = (target[key] ?? 0) + (value ?? 0);
  }
}

function dedupeAnalysis(result: InvocationAnalysis): InvocationAnalysis {
  return {
    insights: result.insights.filter(
      (item, index, array) => array.findIndex((entry) => entry.title === item.title) === index,
    ),
    stats: result.stats,
    personalities: [...new Set(result.personalities)],
    promptTags: [...new Set(result.promptTags)],
  };
}
