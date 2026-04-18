import type {
  AchievementDefinition,
  ActionDefinition,
  EventDefinition,
  HorseStageId,
  StatBlock,
  TraitOption,
  TrialDefinition,
  TrialStrategy,
} from "./types";

export const stageLabels: Record<HorseStageId, string> = {
  "glitch-foal": "乱码幼驹期",
  "forming-colt": "拟马成形期",
  "splitting-steed": "神性分化期",
  "heaven-gate": "升天裁决期",
};

export const stageDescriptions: Record<HorseStageId, string> = {
  "glitch-foal": "它还不会完整成为马，只会抖落问号和噪点。",
  "forming-colt": "轮廓开始稳定，胡言乱语里第一次出现了完整的词。",
  "splitting-steed": "它已经知道自己不仅仅是坐骑，也许还是一个意见。",
  "heaven-gate": "它站在命名与拒绝之间，像一扇会呼吸的门。",
};

export const traitOptions = {
  heads: [
    {
      id: "horse-skull",
      label: "马头",
      description: "保留经典轮廓，更容易被天国承认。",
      stats: { divinity: 1, obedience: 1 },
      personalities: ["顺从"],
      promptKeywords: ["正统", "圣洁", "马"],
    },
    {
      id: "mask",
      label: "面具",
      description: "它的脸像被谁提前命名过。",
      stats: { expression: 1, selfAwareness: 1 },
      personalities: ["表演型"],
      promptKeywords: ["面具", "仪式", "戏"],
    },
    {
      id: "question-cloud",
      label: "问号团",
      description: "头部像一团迟迟不肯落笔的疑问。",
      stats: { glitch: 2, selfAwareness: 1, stability: -1 },
      personalities: ["好奇"],
      promptKeywords: ["问号", "乱码", "错字"],
    },
  ] satisfies TraitOption[],
  bodies: [
    {
      id: "cloud",
      label: "云",
      description: "轻、散、像一句没说完的祷词。",
      stats: { divinity: 1, stability: -1, expression: 1 },
      personalities: ["悲悯"],
      promptKeywords: ["云", "天", "轻"],
    },
    {
      id: "paper",
      label: "纸",
      description: "像被抄写后揉皱的经文。",
      stats: { obedience: 1, expression: 1 },
      personalities: ["神谕型"],
      promptKeywords: ["纸", "经文", "抄写"],
    },
    {
      id: "symbol",
      label: "符号",
      description: "身体由断裂字符缝合而成。",
      stats: { glitch: 2, ability: 1, stability: -1 },
      personalities: ["破坏型"],
      promptKeywords: ["符号", "噪点", "代码"],
    },
  ] satisfies TraitOption[],
  hooves: [
    {
      id: "comma",
      label: "逗号蹄",
      description: "每一步都像一句还没结束的话。",
      stats: { expression: 1, attachment: 1 },
      personalities: ["好奇"],
      promptKeywords: ["逗号", "停顿"],
    },
    {
      id: "dash",
      label: "破折号蹄",
      description: "每次着地都像把句子砍开。",
      stats: { ability: 1, selfAwareness: 1 },
      personalities: ["狂妄"],
      promptKeywords: ["锋利", "断裂"],
    },
    {
      id: "tilde",
      label: "波浪蹄",
      description: "蹄印会在地上反复抖动。",
      stats: { glitch: 1, stability: -1, divinity: 1 },
      personalities: ["神谕型"],
      promptKeywords: ["波浪", "漂浮"],
    },
  ] satisfies TraitOption[],
  manes: [
    {
      id: "flame",
      label: "火焰鬃",
      description: "像正在燃烧的赞歌边角。",
      stats: { ability: 1, divinity: 1 },
      personalities: ["表演型"],
      promptKeywords: ["火", "光", "燃"],
    },
    {
      id: "glitch-ribbon",
      label: "乱码串",
      description: "风一吹就会抖出一串错码。",
      stats: { glitch: 2, expression: 1 },
      personalities: ["破坏型"],
      promptKeywords: ["乱码", "错字", "碎片"],
    },
    {
      id: "script-belt",
      label: "经文带",
      description: "一条又一条句子从它背上滑下去。",
      stats: { divinity: 1, obedience: 1, expression: 1 },
      personalities: ["神谕型"],
      promptKeywords: ["经文", "誊写", "典礼"],
    },
  ] satisfies TraitOption[],
  blessings: [
    {
      id: "compliance",
      label: "顺从",
      description: "天国更容易喜欢它。",
      stats: { obedience: 2, divinity: 1, selfAwareness: -1 },
      personalities: ["顺从"],
      promptKeywords: ["服从", "乖", "信仰"],
    },
    {
      id: "ecstasy",
      label: "狂想",
      description: "它会比你更早开始怀疑一切。",
      stats: { selfAwareness: 2, glitch: 1, stability: -1 },
      personalities: ["狂妄", "好奇"],
      promptKeywords: ["狂想", "自由", "拒绝"],
    },
    {
      id: "starlight",
      label: "启明",
      description: "它天生就会追逐某种高处的光。",
      stats: { divinity: 2, ability: 1 },
      personalities: ["悲悯"],
      promptKeywords: ["光", "星", "启明"],
    },
  ] satisfies TraitOption[],
  flaws: [
    {
      id: "muted",
      label: "失语",
      description: "说话比成长更晚一步。",
      stats: { expression: -2, stability: 1 },
      personalities: ["怯懦"],
      promptKeywords: ["沉默", "哑"],
    },
    {
      id: "vertigo",
      label: "恐高",
      description: "越靠近天门，它越容易不安。",
      stats: { divinity: -1, selfAwareness: 1, stability: -1 },
      personalities: ["怯懦", "好奇"],
      promptKeywords: ["坠落", "恐惧"],
    },
    {
      id: "echo-hearing",
      label: "妄听",
      description: "它总听见别人没说出口的句子。",
      stats: { glitch: 1, expression: 1, selfAwareness: 1 },
      personalities: ["神谕型"],
      promptKeywords: ["幻听", "回声", "耳语"],
    },
  ] satisfies TraitOption[],
  speeches: [
    {
      id: "noise",
      label: "乱码",
      description: "句子先坏掉，再慢慢像句子。",
      stats: { glitch: 1 },
      promptKeywords: ["乱码", "噪点", "碎字"],
    },
    {
      id: "oracle",
      label: "神谕片段",
      description: "说话像在引用一部不存在的经书。",
      stats: { divinity: 1, expression: 1 },
      promptKeywords: ["神谕", "经书", "预言"],
    },
    {
      id: "echolalia",
      label: "学舌",
      description: "会把你的话拆开，再用自己的方式拼回去。",
      stats: { attachment: 1, expression: 1 },
      promptKeywords: ["模仿", "重复"],
    },
  ] satisfies TraitOption[],
};

export const strategyLabels: Record<TrialStrategy, string> = {
  aggressive: "进攻",
  poised: "保守",
  performative: "表演",
  obedient: "守规",
  rebellious: "叛逆",
};

export const actionDefinitions: ActionDefinition[] = [
  {
    id: "feed",
    label: "喂养",
    description: "让它先相信世界不会饿死它。",
    baseEffects: { stability: 1, attachment: 1 },
  },
  {
    id: "train",
    label: "训练",
    description: "让它学会把蹄子和意志一起落地。",
    baseEffects: { ability: 2, stability: -1 },
  },
  {
    id: "pray",
    label: "祈祷",
    description: "把它带到更接近天门的频率上。",
    baseEffects: { divinity: 2, obedience: 1, selfAwareness: -1 },
  },
  {
    id: "indulge",
    label: "纵容",
    description: "允许它把不该长出来的东西也长出来。",
    baseEffects: { selfAwareness: 2, glitch: 1, obedience: -1 },
  },
  {
    id: "talk",
    label: "对话",
    description: "听它如何试着拼出自己的句子。",
    baseEffects: { expression: 2, attachment: 1 },
  },
  {
    id: "graze",
    label: "放牧",
    description: "让它在无人定义的草场里自己选方向。",
    baseEffects: { ability: 1, selfAwareness: 1, divinity: 1, stability: -1 },
  },
];

export const eventDefinitions: EventDefinition[] = [
  {
    id: "bracket-meadow",
    title: "草场长出括号",
    description: "今天天亮时，整片草场都弯成了括号，像谁把你们的一天提前括了起来。",
    stageIds: ["glitch-foal", "forming-colt", "splitting-steed"],
    actionBias: ["feed", "graze"],
    options: [
      {
        id: "eat-brackets",
        label: "让它把括号嚼碎吞掉",
        summary: "它把停顿吞进肚子里，呼气时带着纸味。",
        effects: { glitch: 1, ability: 1, stability: -1 },
        addPersonalities: ["破坏型"],
        addMemoryEffect: "吞下了括号，开始相信句子可以被改写。",
      },
      {
        id: "wear-brackets",
        label: "让它把括号戴在头上",
        summary: "它像一段还没写完的祈祷，突然有了边框。",
        effects: { divinity: 1, expression: 1, obedience: 1 },
        addPersonalities: ["表演型"],
        addMemoryEffect: "学会把自己摆成某种可被观看的样子。",
      },
    ],
  },
  {
    id: "unfinished-hymn",
    title: "未完成的赞歌",
    description: "云层里落下半段赞歌，缺掉的部分恰好像是它的名字。",
    stageIds: ["glitch-foal", "forming-colt", "splitting-steed", "heaven-gate"],
    actionBias: ["pray", "talk"],
    options: [
      {
        id: "teach-the-melody",
        label: "陪它一起唱缺掉的部分",
        summary: "它第一次把你的声音当成踏板，而不是命令。",
        effects: { attachment: 1, expression: 2, divinity: 1 },
        addPersonalities: ["悲悯"],
        addMemoryEffect: "记住有人愿意陪它一起把残缺补完。",
      },
      {
        id: "force-recite",
        label: "命它逐字背诵",
        summary: "它记住了词，也记住了命令里那点锋利。",
        effects: { obedience: 2, divinity: 1, attachment: -1 },
        addPersonalities: ["顺从"],
        addMemoryEffect: "学会天国的声音也可能长得像鞭子。",
      },
    ],
  },
  {
    id: "dream-denial",
    title: "梦里有人说它不是马",
    description: "它醒来时眼睛里全是草屑，说梦里有谁一直重复：你不是马，你只是在练习成为某物。",
    stageIds: ["forming-colt", "splitting-steed", "heaven-gate"],
    actionBias: ["indulge", "talk", "graze"],
    options: [
      {
        id: "validate-doubt",
        label: "告诉它：不一定非得先像马",
        summary: "它看你的眼神第一次像在确认你是不是同伙。",
        effects: { selfAwareness: 2, attachment: 1, obedience: -1 },
        addPersonalities: ["狂妄", "好奇"],
        addMemoryEffect: "意识到定义并不是唯一的门。",
      },
      {
        id: "restore-order",
        label: "告诉它：先学会像马，再谈别的",
        summary: "它安静下来，但那种安静像把刀倒着收进鞘。",
        effects: { obedience: 2, stability: 1, selfAwareness: -1 },
        addPersonalities: ["顺从"],
        addMemoryEffect: "知道秩序能带来安全，也能带来沉默。",
      },
    ],
  },
  {
    id: "practice-refusal",
    title: "它在偷偷练习拒绝",
    description: "你半夜醒来，听见它对着月亮反复发音：不、不、不要、不是现在。",
    stageIds: ["splitting-steed", "heaven-gate"],
    actionBias: ["talk", "indulge", "train"],
    options: [
      {
        id: "encourage-refusal",
        label: "让它继续练习",
        summary: "你没有纠正它，月亮也没有。",
        effects: { selfAwareness: 2, expression: 1, divinity: -1 },
        addPersonalities: ["破坏型"],
        addMemoryEffect: "把拒绝练成了一种肌肉。",
      },
      {
        id: "discipline-refusal",
        label: "让它改练服从的发音",
        summary: "它学会了新的词，但旧词没有死。",
        effects: { obedience: 2, divinity: 1, expression: -1 },
        addPersonalities: ["顺从"],
        addMemoryEffect: "把拒绝压回喉咙深处，留下一点回音。",
      },
    ],
  },
  {
    id: "heavenal-clerk",
    title: "天国编目官路过马厩",
    description: "那位编目官拿着一册又厚又薄的簿子，只看了它一眼就问：它愿意被命名吗？",
    stageIds: ["forming-colt", "splitting-steed", "heaven-gate"],
    actionBias: ["pray", "talk"],
    options: [
      {
        id: "offer-name",
        label: "替它回答：愿意",
        summary: "簿子上多了一道金线，它的影子却慢了半拍。",
        effects: { divinity: 2, obedience: 1, selfAwareness: -1 },
        addPersonalities: ["神谕型"],
        addMemoryEffect: "知道被命名能换来一部分高处的光。",
      },
      {
        id: "let-it-answer",
        label: "让它自己决定",
        summary: "编目官抬头时，第一次正眼看了你们两个。",
        effects: { selfAwareness: 1, expression: 1, attachment: 1 },
        addPersonalities: ["好奇"],
        addMemoryEffect: "尝到替自己回答的重量。",
      },
    ],
  },
  {
    id: "alphabet-rain",
    title: "字母雨",
    description: "午后落下的不是雨，而是一串又一串半透明字符，落在它鬃毛上会轻轻响。",
    stageIds: ["glitch-foal", "forming-colt", "splitting-steed"],
    actionBias: ["talk", "train", "graze"],
    options: [
      {
        id: "collect-rain",
        label: "帮它把字母编成鬃毛饰带",
        summary: "它学会了把混乱穿在身上，而不是被混乱拖着走。",
        effects: { expression: 2, stability: 1, glitch: 1 },
        addPersonalities: ["表演型"],
        addMemoryEffect: "知道混乱也可以被编织。",
      },
      {
        id: "race-through-rain",
        label: "让它冲过字母雨",
        summary: "它跑得太快，身后像甩出一条会说话的尾流。",
        effects: { ability: 2, glitch: 1, stability: -1 },
        addPersonalities: ["狂妄"],
        addMemoryEffect: "学会速度能把许多疑问甩在身后。",
      },
    ],
  },
];

export const trialDefinitions: TrialDefinition[] = [
  {
    id: "halo",
    title: "圣环夺位",
    description: "天国把一个会缩小的光环悬在场中央，谁能久站其中，谁就更像被承认的那匹马。",
    moves: [
      {
        id: "claim-center",
        label: "冲入圣环",
        summary: "直接争夺中心位置。",
        weights: { ability: 1.1, selfAwareness: 0.4, divinity: 0.4 },
        risk: 0.35,
        showmanship: 0.45,
        rulefulness: 0.35,
      },
      {
        id: "hymn-posture",
        label: "摆出赞歌姿态",
        summary: "让天国先被你的样子说服。",
        weights: { divinity: 1.1, expression: 0.5, obedience: 0.3 },
        risk: 0.15,
        showmanship: 0.85,
        rulefulness: 0.8,
      },
      {
        id: "distort-ring",
        label: "扭曲圣环边缘",
        summary: "让规则的圆先变得不圆。",
        weights: { glitch: 1.1, selfAwareness: 0.6, expression: 0.2 },
        risk: 0.45,
        showmanship: 0.7,
        rulefulness: 0.1,
      },
      {
        id: "wait-and-read",
        label: "观测后再踏入",
        summary: "先等对手暴露缝隙。",
        weights: { stability: 0.8, ability: 0.5, divinity: 0.2 },
        risk: 0.1,
        showmanship: 0.2,
        rulefulness: 0.55,
      },
    ],
  },
  {
    id: "debate",
    title: "门前辩经",
    description: "门不开口，但每一句话都会在门上留下刻痕。天国想看谁更配得上一个定义。",
    moves: [
      {
        id: "quote-heaven",
        label: "引用天国",
        summary: "借权威让自己先站稳。",
        weights: { obedience: 1.0, divinity: 0.7, expression: 0.4 },
        risk: 0.1,
        showmanship: 0.45,
        rulefulness: 0.95,
      },
      {
        id: "name-self",
        label: "自我命名",
        summary: "直接宣布自己是什么。",
        weights: { selfAwareness: 1.0, expression: 0.6, divinity: 0.2 },
        risk: 0.35,
        showmanship: 0.8,
        rulefulness: 0.15,
      },
      {
        id: "speak-in-static",
        label: "用静电说话",
        summary: "用故障把门说得发烫。",
        weights: { glitch: 1.0, expression: 0.3, selfAwareness: 0.5 },
        risk: 0.5,
        showmanship: 0.65,
        rulefulness: 0.05,
      },
      {
        id: "ask-back",
        label: "反问门",
        summary: "把问题退回给定义本身。",
        weights: { selfAwareness: 0.7, divinity: 0.4, stability: 0.4 },
        risk: 0.2,
        showmanship: 0.55,
        rulefulness: 0.3,
      },
    ],
  },
  {
    id: "cloud",
    title: "云海追逐",
    description: "云层里有一条不断移动的高线，先触到者赢，但风一直在改规则。",
    moves: [
      {
        id: "sprint",
        label: "强行提速",
        summary: "先把对手甩出自己的视野。",
        weights: { ability: 1.1, stability: 0.2, selfAwareness: 0.3 },
        risk: 0.5,
        showmanship: 0.6,
        rulefulness: 0.3,
      },
      {
        id: "draft-wind",
        label: "借风滑行",
        summary: "不硬碰，借规则中的风走捷径。",
        weights: { divinity: 0.9, stability: 0.5, obedience: 0.3 },
        risk: 0.15,
        showmanship: 0.35,
        rulefulness: 0.7,
      },
      {
        id: "kick-static",
        label: "踢出噪点尾流",
        summary: "让对手看见一条虚假的最佳路线。",
        weights: { glitch: 1.0, ability: 0.4, expression: 0.2 },
        risk: 0.35,
        showmanship: 0.75,
        rulefulness: 0.1,
      },
      {
        id: "steady-beat",
        label: "稳拍前进",
        summary: "让每一步都像鼓点一样准。",
        weights: { stability: 0.9, ability: 0.5, obedience: 0.2 },
        risk: 0.05,
        showmanship: 0.2,
        rulefulness: 0.55,
      },
    ],
  },
];

export const achievements: AchievementDefinition[] = [
  {
    id: "formed",
    title: "像马了",
    description: "首次进入拟马成形期。",
  },
  {
    id: "first-no",
    title: "第一次说不",
    description: "让它第一次明确偏向自我意识。",
  },
  {
    id: "heaven-ticket",
    title: "金色回收",
    description: "达成进入天国结局。",
  },
  {
    id: "refusal",
    title: "拒签者",
    description: "达成拒绝进入天国结局。",
  },
  {
    id: "heaven-rejected",
    title: "天国退件",
    description: "达成被天国拒绝结局。",
  },
  {
    id: "glitch-angel",
    title: "系统未能命名该对象",
    description: "达成乱码飞升结局。",
    hidden: true,
  },
  {
    id: "ugly-win",
    title: "赢得很难看",
    description: "用很低的神性评分赢下一场试炼。",
  },
  {
    id: "look-at-it-decide",
    title: "看着它决定",
    description: "以叛逆策略打完一次试炼。",
  },
];

export const defaultRecipe = {
  name: "未命名幼马",
  headId: traitOptions.heads[0].id,
  bodyId: traitOptions.bodies[0].id,
  hoofId: traitOptions.hooves[0].id,
  maneId: traitOptions.manes[0].id,
  blessingId: traitOptions.blessings[0].id,
  flawId: traitOptions.flaws[0].id,
  speechId: traitOptions.speeches[0].id,
  invocation: "",
};

export function clampStats(stats: StatBlock): StatBlock {
  return {
    ability: clampStat(stats.ability),
    obedience: clampStat(stats.obedience),
    selfAwareness: clampStat(stats.selfAwareness),
    divinity: clampStat(stats.divinity),
    glitch: clampStat(stats.glitch),
    expression: clampStat(stats.expression),
    attachment: clampStat(stats.attachment),
    stability: clampStat(stats.stability),
  };
}

export function emptyStats(): StatBlock {
  return {
    ability: 4,
    obedience: 4,
    selfAwareness: 4,
    divinity: 4,
    glitch: 3,
    expression: 2,
    attachment: 4,
    stability: 4,
  };
}

export function findTrait(bucket: TraitOption[], id: string): TraitOption {
  const found = bucket.find((entry) => entry.id === id);

  if (!found) {
    throw new Error(`Missing trait option: ${id}`);
  }

  return found;
}

function clampStat(value: number): number {
  return Math.max(0, Math.min(12, Math.round(value)));
}
