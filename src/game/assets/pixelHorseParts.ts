import type { HorseRecipe, HorseState, StatBlock } from "../simulation/types";

export type HorsePartSlot =
  | "head"
  | "body"
  | "forelegs"
  | "hindlegs"
  | "mane"
  | "tail"
  | "aura";

export type HorsePartStyleId = "natural" | "mechanical" | "glitch" | "lyrical";

type StyleWeights = Record<HorsePartStyleId, number>;

type SlotStyleWeights = Record<HorsePartSlot, StyleWeights>;

export interface HorsePartSlotDefinition {
  id: HorsePartSlot;
  label: string;
  description: string;
  anchorHint: string;
}

export interface HorsePartStyleDefinition {
  id: HorsePartStyleId;
  label: string;
  description: string;
  artDirection: string;
  palette: {
    primary: string;
    secondary: string;
    glow: string;
  };
}

export interface HorsePartVariant {
  id: string;
  slot: HorsePartSlot;
  style: HorsePartStyleId;
  label: string;
  summary: string;
  prompt: string;
}

export interface HorseAssemblyPart {
  slot: HorsePartSlot;
  slotLabel: string;
  style: HorsePartStyleId;
  styleLabel: string;
  variantId: string;
  variantLabel: string;
  summary: string;
  prompt: string;
  weight: number;
}

export interface HorseAssembly {
  parts: HorseAssemblyPart[];
  dominantStyles: HorsePartStyleId[];
  notes: string[];
}

export const pixelHorseArtDirection = {
  view: "2D 像素风 3/4 侧向角色部件，透明背景",
  proportion: "接近《元气骑士》那种短小、清晰、可读性优先的游戏比例",
  palette:
    "统一使用低分辨率像素块和高对比轮廓，但允许局部风格强烈冲突，形成抽象拼装感",
  renderRule:
    "所有部件都必须共享同一朝向、光源和锚点；抽象感来自风格冲突，不来自透视错误",
};

export const horsePartSlots: HorsePartSlotDefinition[] = [
  {
    id: "head",
    label: "头部",
    description: "决定这匹马最先被读取成什么。",
    anchorHint: "颈部底边对齐身体前上锚点",
  },
  {
    id: "body",
    label: "躯干",
    description: "承担主轮廓和大部分像素体量。",
    anchorHint: "作为所有部件的中心参考",
  },
  {
    id: "forelegs",
    label: "前腿组",
    description: "最容易表现训练、纪律和机械感。",
    anchorHint: "肩部底边对齐身体前下锚点",
  },
  {
    id: "hindlegs",
    label: "后腿组",
    description: "更容易表现逃离、爆发和失衡。",
    anchorHint: "髋部底边对齐身体后下锚点",
  },
  {
    id: "mane",
    label: "鬃毛",
    description: "最适合承载乱码、唯美和神谕感。",
    anchorHint: "沿颈背上边缘铺开",
  },
  {
    id: "tail",
    label: "尾巴",
    description: "最适合放大情绪残响和抽象拖尾。",
    anchorHint: "从身体尾部后上方接出",
  },
  {
    id: "aura",
    label: "光环背饰",
    description: "承担成长阶段、神性和异常覆盖层。",
    anchorHint: "位于身体与头部后的独立特效层",
  },
];

export const horsePartStyles: Record<HorsePartStyleId, HorsePartStyleDefinition> = {
  natural: {
    id: "natural",
    label: "真实",
    description: "接近真实马体的肌肉和毛发关系，但仍保留像素读性。",
    artDirection: "柔和轮廓、暖棕或灰白块面、少量自然高光",
    palette: {
      primary: "#d9c7a2",
      secondary: "#8b6b46",
      glow: "#f2e5c5",
    },
  },
  mechanical: {
    id: "mechanical",
    label: "机械",
    description: "像被替换成装甲、活塞和拼装件的义体部位。",
    artDirection: "硬边外轮廓、节段关节、青钢与铜金点缀",
    palette: {
      primary: "#8ca8b4",
      secondary: "#3b4f5f",
      glow: "#b8d8de",
    },
  },
  glitch: {
    id: "glitch",
    label: "乱码",
    description: "像素块会断层、漂移、重影，带故障字符感。",
    artDirection: "错位像素、亮青和洋红噪点、块状撕裂边缘",
    palette: {
      primary: "#7dd9d0",
      secondary: "#15444f",
      glow: "#9afff2",
    },
  },
  lyrical: {
    id: "lyrical",
    label: "唯美",
    description: "更像被神话化、装饰化、发光化的部位。",
    artDirection: "流线边缘、淡金与珠白、丝带和花冠式细节",
    palette: {
      primary: "#f1debb",
      secondary: "#bf8f6c",
      glow: "#fff2cf",
    },
  },
};

export const horsePartVariants: HorsePartVariant[] = [
  {
    id: "head-natural-hallowed-profile",
    slot: "head",
    style: "natural",
    label: "牧场侧脸",
    summary: "更接近正常幼马头部，只在眼部留一点神性高光。",
    prompt:
      "pixel art horse head part, natural style, readable 3/4 profile, soft brown fur, bright eye highlight, transparent background, game sprite part, soul knight inspired readability",
  },
  {
    id: "head-mechanical-brass-mask",
    slot: "head",
    style: "mechanical",
    label: "黄铜面甲",
    summary: "像马脸前半段被铜制面甲和镜片替换。",
    prompt:
      "pixel art horse head part, mechanical style, brass faceplate, steel jaw hinge, clear silhouette, transparent background, modular game sprite part, soul knight inspired readability",
  },
  {
    id: "head-glitch-question-bloom",
    slot: "head",
    style: "glitch",
    label: "问号团首",
    summary: "头部像一团半凝固的问号云和故障像素块。",
    prompt:
      "pixel art horse head part, glitch style, question mark cloud, broken pixels, cyan and magenta error noise, transparent background, modular game sprite part",
  },
  {
    id: "head-lyrical-crown-muzzle",
    slot: "head",
    style: "lyrical",
    label: "冠饰颅面",
    summary: "鼻梁更修长，额前带花冠和细金边。",
    prompt:
      "pixel art horse head part, lyrical ornate style, elegant crown details, pale gold glow, transparent background, modular game sprite part, beautiful fantasy pixel art",
  },
  {
    id: "body-natural-meadow-core",
    slot: "body",
    style: "natural",
    label: "草场躯干",
    summary: "温顺、厚实、像真正能负重奔跑的马身。",
    prompt:
      "pixel art horse body part, natural style, sturdy horse torso, warm earthy palette, transparent background, modular game sprite part",
  },
  {
    id: "body-mechanical-engine-rib",
    slot: "body",
    style: "mechanical",
    label: "引擎肋架",
    summary: "身体像外露肋骨与装甲板拼成的核心机匣。",
    prompt:
      "pixel art horse body part, mechanical style, exposed rib frame, engine plating, transparent background, modular game sprite part",
  },
  {
    id: "body-glitch-code-carcass",
    slot: "body",
    style: "glitch",
    label: "代码尸壳",
    summary: "躯干由断裂字符和漂浮块面缝起来。",
    prompt:
      "pixel art horse body part, glitch style, broken code fragments, torn pixels, transparent background, modular game sprite part",
  },
  {
    id: "body-lyrical-ivory-vessel",
    slot: "body",
    style: "lyrical",
    label: "象白圣躯",
    summary: "带珍珠白大块面和柔金花纹的理想化身体。",
    prompt:
      "pixel art horse body part, lyrical style, ivory fantasy horse torso, soft gold ornament, transparent background, modular game sprite part",
  },
  {
    id: "forelegs-natural-meadow-step",
    slot: "forelegs",
    style: "natural",
    label: "泥地前蹄",
    summary: "稳定、普通、像真正踩在草地上的前腿。",
    prompt:
      "pixel art horse front legs part, natural style, grounded hooves, transparent background, modular game sprite part",
  },
  {
    id: "forelegs-mechanical-piston-stride",
    slot: "forelegs",
    style: "mechanical",
    label: "活塞前足",
    summary: "关节明显，像训练过度后换上的活塞腿。",
    prompt:
      "pixel art horse front legs part, mechanical piston legs, steel joint details, transparent background, modular game sprite part",
  },
  {
    id: "forelegs-glitch-skip-frames",
    slot: "forelegs",
    style: "glitch",
    label: "掉帧前蹄",
    summary: "腿部会出现重复像素残影和断帧感。",
    prompt:
      "pixel art horse front legs part, glitch style, frame skipping motion echoes, transparent background, modular game sprite part",
  },
  {
    id: "forelegs-lyrical-ribbon-stance",
    slot: "forelegs",
    style: "lyrical",
    label: "缎带前足",
    summary: "线条更修长，像被丝带和祝福包住。",
    prompt:
      "pixel art horse front legs part, lyrical elegant style, ribbon accents, pale gold highlights, transparent background, modular game sprite part",
  },
  {
    id: "hindlegs-natural-field-kick",
    slot: "hindlegs",
    style: "natural",
    label: "草原后腿",
    summary: "更强调弹跳和真实踢蹬感。",
    prompt:
      "pixel art horse hind legs part, natural style, compact strong hind legs, transparent background, modular game sprite part",
  },
  {
    id: "hindlegs-mechanical-servo-kick",
    slot: "hindlegs",
    style: "mechanical",
    label: "伺服后踢",
    summary: "像加装了额外推力的义肢后腿。",
    prompt:
      "pixel art horse hind legs part, mechanical style, servo boosted hind legs, transparent background, modular game sprite part",
  },
  {
    id: "hindlegs-glitch-afterimage-drive",
    slot: "hindlegs",
    style: "glitch",
    label: "残影后驱",
    summary: "后腿会留下故障式重影和偏移块。",
    prompt:
      "pixel art horse hind legs part, glitch style, afterimage pixel distortions, transparent background, modular game sprite part",
  },
  {
    id: "hindlegs-lyrical-lotus-step",
    slot: "hindlegs",
    style: "lyrical",
    label: "莲步后蹄",
    summary: "后踝被做得更像神话动物，轻盈而不真实。",
    prompt:
      "pixel art horse hind legs part, lyrical style, elegant lotus-like step, transparent background, modular game sprite part",
  },
  {
    id: "mane-natural-field-braid",
    slot: "mane",
    style: "natural",
    label: "草浪鬃",
    summary: "像被风吹开的正常鬃毛，只保留少量高光。",
    prompt:
      "pixel art horse mane part, natural style, windblown horse mane, transparent background, modular game sprite part",
  },
  {
    id: "mane-mechanical-cable-crest",
    slot: "mane",
    style: "mechanical",
    label: "缆线背脊",
    summary: "鬃毛被替换成线缆、散热片和金属脊片。",
    prompt:
      "pixel art horse mane part, mechanical style, cables and fin crest, transparent background, modular game sprite part",
  },
  {
    id: "mane-glitch-error-stream",
    slot: "mane",
    style: "glitch",
    label: "错码流鬃",
    summary: "像从背上抖出来的一串串错误字符。",
    prompt:
      "pixel art horse mane part, glitch style, flowing error code ribbons, transparent background, modular game sprite part",
  },
  {
    id: "mane-lyrical-chapel-silk",
    slot: "mane",
    style: "lyrical",
    label: "圣礼绢鬃",
    summary: "鬃毛像丝带和花瓣一起往后流。",
    prompt:
      "pixel art horse mane part, lyrical beautiful style, chapel silk mane, pale gold and ivory, transparent background, modular game sprite part",
  },
  {
    id: "tail-natural-brush-tail",
    slot: "tail",
    style: "natural",
    label: "刷尾",
    summary: "短而清楚，优先可读性。",
    prompt:
      "pixel art horse tail part, natural style, readable horse tail, transparent background, modular game sprite part",
  },
  {
    id: "tail-mechanical-thruster-tail",
    slot: "tail",
    style: "mechanical",
    label: "推进尾",
    summary: "尾部像冷却鳍片和小型推进喷口。",
    prompt:
      "pixel art horse tail part, mechanical style, thruster tail and fins, transparent background, modular game sprite part",
  },
  {
    id: "tail-glitch-trace-tail",
    slot: "tail",
    style: "glitch",
    label: "拖码尾",
    summary: "尾巴甩动时像拖出一串坏掉的缓存。",
    prompt:
      "pixel art horse tail part, glitch style, trailing code smear, transparent background, modular game sprite part",
  },
  {
    id: "tail-lyrical-comet-tail",
    slot: "tail",
    style: "lyrical",
    label: "彗尾",
    summary: "像一束柔和彗光在身后摆动。",
    prompt:
      "pixel art horse tail part, lyrical beautiful style, comet-like tail, transparent background, modular game sprite part",
  },
  {
    id: "aura-natural-breath-fog",
    slot: "aura",
    style: "natural",
    label: "呼息薄雾",
    summary: "不夺主，只在身边留一点活物热气。",
    prompt:
      "pixel art horse aura effect part, natural style, subtle breath fog, transparent background, modular game sprite part",
  },
  {
    id: "aura-mechanical-backplate",
    slot: "aura",
    style: "mechanical",
    label: "背部机匣",
    summary: "像额外外挂在背后的装甲背板。",
    prompt:
      "pixel art horse aura part, mechanical backplate, small engine frame, transparent background, modular game sprite part",
  },
  {
    id: "aura-glitch-square-nimbus",
    slot: "aura",
    style: "glitch",
    label: "方框灵晕",
    summary: "光环变成层层错位的方框和断裂边。",
    prompt:
      "pixel art horse aura part, glitch style, square nimbus, broken digital halo, transparent background, modular game sprite part",
  },
  {
    id: "aura-lyrical-saint-halo",
    slot: "aura",
    style: "lyrical",
    label: "圣晕花冠",
    summary: "更接近理想化神性部件，像花冠和金轮。",
    prompt:
      "pixel art horse aura part, lyrical beautiful style, saint halo and flower crown, transparent background, modular game sprite part",
  },
];

const slotBiasTemplates: Partial<Record<keyof HorseRecipe, Partial<SlotStyleWeights>>> = {
  headId: {
    head: createWeights({ natural: 2.2 }, 0.2),
  },
  bodyId: {
    body: createWeights({ natural: 2.1 }, 0.2),
  },
  hoofId: {
    forelegs: createWeights({ natural: 1.4, mechanical: 0.8 }, 0.2),
    hindlegs: createWeights({ natural: 1.4, mechanical: 0.8 }, 0.2),
  },
  maneId: {
    mane: createWeights({ lyrical: 1.3, glitch: 0.7 }, 0.2),
    tail: createWeights({ lyrical: 0.8, glitch: 0.4 }, 0.2),
  },
  blessingId: {
    aura: createWeights({ lyrical: 1.8 }, 0.2),
    head: createWeights({ lyrical: 0.7 }, 0.2),
  },
  flawId: {
    head: createWeights({ glitch: 1.2 }, 0.2),
    body: createWeights({ glitch: 0.6 }, 0.2),
  },
  speechId: {
    mane: createWeights({ glitch: 0.8, lyrical: 0.8 }, 0.2),
    aura: createWeights({ glitch: 0.4, lyrical: 0.6 }, 0.2),
  },
};

const recipeSpecificBiases: Record<string, Partial<SlotStyleWeights>> = {
  "horse-skull": {
    head: createWeights({ natural: 2.8, lyrical: 0.4 }, 0.2),
  },
  mask: {
    head: createWeights({ mechanical: 1.5, lyrical: 1.4 }, 0.2),
  },
  "question-cloud": {
    head: createWeights({ glitch: 3.2, lyrical: 0.6 }, 0.1),
  },
  cloud: {
    body: createWeights({ lyrical: 1.9, natural: 0.8 }, 0.2),
    aura: createWeights({ lyrical: 1.2 }, 0.2),
  },
  paper: {
    body: createWeights({ natural: 0.9, lyrical: 1.6 }, 0.2),
    mane: createWeights({ lyrical: 0.9 }, 0.2),
  },
  symbol: {
    body: createWeights({ glitch: 2.7 }, 0.2),
    aura: createWeights({ glitch: 1.1 }, 0.2),
  },
  comma: {
    forelegs: createWeights({ lyrical: 0.8, natural: 0.6 }, 0.2),
    hindlegs: createWeights({ lyrical: 0.8, natural: 0.6 }, 0.2),
  },
  dash: {
    forelegs: createWeights({ mechanical: 1.4 }, 0.2),
    hindlegs: createWeights({ mechanical: 1.4 }, 0.2),
  },
  tilde: {
    forelegs: createWeights({ glitch: 1.1, lyrical: 0.6 }, 0.2),
    hindlegs: createWeights({ glitch: 1.1, lyrical: 0.6 }, 0.2),
  },
  flame: {
    mane: createWeights({ lyrical: 1.4 }, 0.2),
    tail: createWeights({ lyrical: 1.1 }, 0.2),
  },
  "glitch-ribbon": {
    mane: createWeights({ glitch: 2.6 }, 0.2),
    tail: createWeights({ glitch: 1.5 }, 0.2),
  },
  "script-belt": {
    mane: createWeights({ lyrical: 1.8, glitch: 0.6 }, 0.2),
  },
  compliance: {
    head: createWeights({ natural: 0.7, lyrical: 0.8 }, 0.2),
    aura: createWeights({ lyrical: 1.1 }, 0.2),
  },
  ecstasy: {
    head: createWeights({ glitch: 1.1 }, 0.2),
    mane: createWeights({ glitch: 0.9 }, 0.2),
  },
  starlight: {
    aura: createWeights({ lyrical: 2.3 }, 0.2),
    head: createWeights({ lyrical: 0.9 }, 0.2),
  },
  muted: {
    head: createWeights({ natural: 0.7, glitch: 0.6 }, 0.2),
  },
  vertigo: {
    hindlegs: createWeights({ glitch: 0.8 }, 0.2),
    body: createWeights({ natural: 0.5 }, 0.2),
  },
  "echo-hearing": {
    head: createWeights({ glitch: 1.4, lyrical: 0.5 }, 0.2),
    aura: createWeights({ glitch: 0.9 }, 0.2),
  },
  noise: {
    head: createWeights({ glitch: 1.2 }, 0.2),
    mane: createWeights({ glitch: 1.2 }, 0.2),
  },
  oracle: {
    aura: createWeights({ lyrical: 1.7 }, 0.2),
    head: createWeights({ lyrical: 0.8 }, 0.2),
  },
  echolalia: {
    head: createWeights({ natural: 0.5, lyrical: 0.8 }, 0.2),
    tail: createWeights({ lyrical: 0.6 }, 0.2),
  },
};

const keywordInfluences: Array<{
  words: string[];
  slot: HorsePartSlot;
  style: HorsePartStyleId;
  amount: number;
  note: string;
}> = [
  {
    words: ["乱码", "错", "问号", "故障", "碎", "噪"],
    slot: "mane",
    style: "glitch",
    amount: 0.9,
    note: "最近记忆把鬃毛继续拖向乱码风。",
  },
  {
    words: ["天门", "赞歌", "光", "启明", "圣"],
    slot: "aura",
    style: "lyrical",
    amount: 0.9,
    note: "高处与圣性的记忆让光环更唯美。",
  },
  {
    words: ["拒绝", "不是马", "不去", "练习拒绝"],
    slot: "head",
    style: "glitch",
    amount: 0.7,
    note: "自我意识更容易先从头部长出裂纹。",
  },
  {
    words: ["跑", "试炼", "踢", "落地", "训练"],
    slot: "forelegs",
    style: "mechanical",
    amount: 0.8,
    note: "高强度行动记忆会让腿部偏向机械义肢感。",
  },
  {
    words: ["草", "饲", "温", "喂", "安静"],
    slot: "body",
    style: "natural",
    amount: 0.7,
    note: "照料相关记忆会把躯干拉回更真实的形体。",
  },
];

export function buildPixelHorseAssembly(horse: HorseState): HorseAssembly {
  const weights = createSlotWeights();
  const notes = new Set<string>();

  applyRecipeBiases(weights, horse.recipe, notes);
  applyStatBiases(weights, horse.stats, notes);
  applyStageBiases(weights, horse.stage, notes);
  applyMemoryBiases(weights, horse, notes);

  const parts = horsePartSlots.map((slotDefinition) => {
    const style = selectStyle(weights[slotDefinition.id]);
    const variant = pickVariant(slotDefinition.id, style, horse);

    return {
      slot: slotDefinition.id,
      slotLabel: slotDefinition.label,
      style,
      styleLabel: horsePartStyles[style].label,
      variantId: variant.id,
      variantLabel: variant.label,
      summary: variant.summary,
      prompt: variant.prompt,
      weight: weights[slotDefinition.id][style],
    } satisfies HorseAssemblyPart;
  });

  const dominantStyles = getDominantStyles(parts);

  return {
    parts,
    dominantStyles,
    notes: Array.from(notes).slice(0, 4),
  };
}

function applyRecipeBiases(
  weights: SlotStyleWeights,
  recipe: HorseRecipe,
  notes: Set<string>,
): void {
  for (const [recipeKey, value] of Object.entries(recipe) as Array<[keyof HorseRecipe, string]>) {
    const template = slotBiasTemplates[recipeKey];
    if (template) {
      applySlotStyleTemplate(weights, template);
    }

    const specific = recipeSpecificBiases[value];
    if (specific) {
      applySlotStyleTemplate(weights, specific);
    }
  }

  if (recipe.maneId === "glitch-ribbon" && recipe.bodyId === "paper") {
    notes.add("纸质躯干和乱码鬃毛会很适合首批抽象拼装。");
  }

  if (recipe.headId === "mask" && recipe.hoofId === "dash") {
    notes.add("头部和腿部已经带一点机械仪式感。");
  }
}

function applyStatBiases(
  weights: SlotStyleWeights,
  stats: StatBlock,
  notes: Set<string>,
): void {
  addWeight(weights.head, "natural", stats.obedience * 0.16);
  addWeight(weights.body, "natural", stats.stability * 0.24 + stats.attachment * 0.08);
  addWeight(weights.forelegs, "natural", stats.stability * 0.12);
  addWeight(weights.hindlegs, "natural", stats.ability * 0.08 + stats.stability * 0.1);

  addWeight(weights.forelegs, "mechanical", stats.ability * 0.28);
  addWeight(weights.hindlegs, "mechanical", stats.ability * 0.24);
  addWeight(weights.body, "mechanical", stats.ability * 0.12);

  addWeight(weights.head, "glitch", stats.selfAwareness * 0.16 + stats.glitch * 0.24);
  addWeight(weights.mane, "glitch", stats.glitch * 0.32);
  addWeight(weights.tail, "glitch", stats.glitch * 0.24);
  addWeight(weights.aura, "glitch", stats.glitch * 0.16);

  addWeight(weights.head, "lyrical", stats.expression * 0.12 + stats.divinity * 0.18);
  addWeight(weights.mane, "lyrical", stats.expression * 0.16 + stats.divinity * 0.14);
  addWeight(weights.tail, "lyrical", stats.expression * 0.12 + stats.divinity * 0.12);
  addWeight(weights.aura, "lyrical", stats.divinity * 0.34);

  if (stats.glitch >= 7) {
    notes.add("高乱码值会优先污染头部、鬃毛和尾巴。");
  }

  if (stats.ability >= 7) {
    notes.add("高能力值会让腿部很适合上机械义肢系部件。");
  }

  if (stats.divinity >= 7) {
    notes.add("高神性值会把光环和鬃毛推向唯美神圣方向。");
  }
}

function applyStageBiases(
  weights: SlotStyleWeights,
  stage: HorseState["stage"],
  notes: Set<string>,
): void {
  if (stage === "glitch-foal") {
    addWeight(weights.head, "glitch", 1.4);
    addWeight(weights.body, "glitch", 1.1);
    addWeight(weights.mane, "glitch", 0.9);
    notes.add("幼驹期适合让局部先长成故障块。");
    return;
  }

  if (stage === "forming-colt") {
    addWeight(weights.body, "natural", 0.8);
    addWeight(weights.forelegs, "natural", 0.5);
    addWeight(weights.hindlegs, "natural", 0.5);
    return;
  }

  if (stage === "splitting-steed") {
    addWeight(weights.head, "mechanical", 0.5);
    addWeight(weights.head, "glitch", 0.5);
    addWeight(weights.aura, "lyrical", 0.6);
    notes.add("分化期最适合出现互相冲突的局部风格。");
    return;
  }

  addWeight(weights.aura, "lyrical", 1.6);
  addWeight(weights.head, "lyrical", 0.8);
  notes.add("裁决期建议把光环和头部做成最显眼的神话层。");
}

function applyMemoryBiases(
  weights: SlotStyleWeights,
  horse: HorseState,
  notes: Set<string>,
): void {
  const recentText = horse.memories
    .slice(0, 4)
    .map((memory) => `${memory.title} ${memory.summary}`)
    .join(" ");

  for (const influence of keywordInfluences) {
    if (influence.words.some((word) => recentText.includes(word))) {
      addWeight(weights[influence.slot], influence.style, influence.amount);
      notes.add(influence.note);
    }
  }

  if (horse.personalities.includes("破坏型")) {
    addWeight(weights.mane, "glitch", 0.8);
    addWeight(weights.tail, "glitch", 0.6);
  }

  if (horse.personalities.includes("神谕型")) {
    addWeight(weights.head, "lyrical", 0.8);
    addWeight(weights.aura, "lyrical", 0.8);
  }

  if (horse.personalities.includes("顺从")) {
    addWeight(weights.body, "natural", 0.7);
  }
}

function applySlotStyleTemplate(
  target: SlotStyleWeights,
  template: Partial<SlotStyleWeights>,
): void {
  for (const [slot, slotWeights] of Object.entries(template) as Array<
    [HorsePartSlot, StyleWeights | undefined]
  >) {
    if (!slotWeights) {
      continue;
    }

    for (const [style, amount] of Object.entries(slotWeights) as Array<
      [HorsePartStyleId, number]
    >) {
      addWeight(target[slot], style, amount);
    }
  }
}

function pickVariant(
  slot: HorsePartSlot,
  style: HorsePartStyleId,
  horse: HorseState,
): HorsePartVariant {
  const candidates = horsePartVariants.filter((variant) => variant.slot === slot && variant.style === style);

  if (candidates.length === 0) {
    throw new Error(`Missing variant for ${slot}:${style}`);
  }

  const seed = `${horse.name}|${horse.stage}|${slot}|${style}`;
  return candidates[hashString(seed) % candidates.length];
}

function getDominantStyles(parts: HorseAssemblyPart[]): HorsePartStyleId[] {
  const totals = createWeights({}, 0);

  for (const part of parts) {
    totals[part.style] += part.weight;
  }

  return (Object.entries(totals) as Array<[HorsePartStyleId, number]>)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 2)
    .map(([style]) => style);
}

function selectStyle(weights: StyleWeights): HorsePartStyleId {
  return (Object.entries(weights) as Array<[HorsePartStyleId, number]>).sort(
    (left, right) => right[1] - left[1],
  )[0][0];
}

function createSlotWeights(): SlotStyleWeights {
  return {
    head: createWeights({ natural: 1 }),
    body: createWeights({ natural: 1.1 }),
    forelegs: createWeights({ natural: 1 }),
    hindlegs: createWeights({ natural: 1 }),
    mane: createWeights({ lyrical: 0.7, natural: 0.6 }),
    tail: createWeights({ natural: 0.8, lyrical: 0.5 }),
    aura: createWeights({ lyrical: 0.8, glitch: 0.3 }),
  };
}

function createWeights(
  initial: Partial<StyleWeights>,
  base = 0,
): StyleWeights {
  return {
    natural: initial.natural ?? base,
    mechanical: initial.mechanical ?? base,
    glitch: initial.glitch ?? base,
    lyrical: initial.lyrical ?? base,
  };
}

function addWeight(
  weights: StyleWeights,
  style: HorsePartStyleId,
  amount: number,
): void {
  weights[style] += amount;
}

function hashString(value: string): number {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }

  return hash;
}
