import {
  achievements,
  actionDefinitions,
  clampStats,
  defaultRecipe,
  emptyStats,
  eventDefinitions,
  findTrait,
  stageLabels,
  strategyLabels,
  traitOptions,
  trialDefinitions,
} from "./content";
import {
  analyzeInvocation,
  composeEndingMonologue,
  composeEventReaction,
  composeHorseSpeech,
  composeJudgementNote,
  composeTrialIntent,
  composeTrialSummary,
  deriveAuraTone,
  deriveHorseTitle,
} from "./ai";
import type {
  ActionType,
  EndingId,
  EndingResult,
  EventDefinition,
  EventOption,
  GameState,
  HorseRecipe,
  HorseState,
  HorseStageId,
  MemoryKind,
  MemoryRecord,
  PendingEvent,
  StatBlock,
  TraitOption,
  TrialDefinition,
  TrialMove,
  TrialResult,
  TrialRoundLog,
  TrialStrategy,
} from "./types";

type Listener = () => void;

const RECENT_MEMORY_LIMIT = 7;
const LOG_LIMIT = 9;
const stageOrder: HorseStageId[] = [
  "glitch-foal",
  "forming-colt",
  "splitting-steed",
  "heaven-gate",
];

const rivalNames = [
  "碎金",
  "纸昼",
  "回车",
  "云坠",
  "七问",
  "光蹄",
  "未删",
];

export class ShenmaController {
  private listeners = new Set<Listener>();

  private state: GameState = createInitialState([]);

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getState(): GameState {
    return this.state;
  }

  updateDraft<K extends keyof HorseRecipe>(key: K, value: HorseRecipe[K]): void {
    this.state = {
      ...this.state,
      recipeDraft: {
        ...this.state.recipeDraft,
        [key]: value,
      },
      promptInsights:
        key === "invocation"
          ? analyzeInvocation(String(value)).insights
          : this.state.promptInsights,
    };
    this.emit();
  }

  setStrategy(strategy: TrialStrategy): void {
    this.state = {
      ...this.state,
      strategy,
      latestSystemNote: `已切换试炼策略：${strategyLabels[strategy]}。`,
    };
    this.emit();
  }

  summonHorse(): void {
    const analysis = analyzeInvocation(this.state.recipeDraft.invocation);
    const horse = buildHorse(this.state.recipeDraft, analysis);

    this.state = {
      ...this.state,
      horse,
      day: 1,
      trialCount: 0,
      pendingEvent: null,
      ending: null,
      latestTrial: null,
      latestSpeech: composeHorseSpeech(horse, "summon"),
      latestSystemNote:
        analysis.insights.length > 0
          ? `编目官记录：${analysis.insights
              .map((entry) => `${entry.title}，${entry.note}`)
              .join(" ")}`
          : "天国沉默了一瞬，然后默认你们已经开始。 ",
      logbook: [
        `第 1 日，你接住了 ${horse.name}。它目前被编为“${horse.title}”。`,
      ],
      promptInsights: analysis.insights,
    };

    this.applyAchievementLogic();
    this.emit();
  }

  queueAction(actionId: ActionType): void {
    if (!this.state.horse || this.state.pendingEvent || this.state.ending) {
      return;
    }

    const action = actionDefinitions.find((entry) => entry.id === actionId);

    if (!action) {
      return;
    }

    const definition = pickEvent(this.state.horse.stage, actionId);
    const pendingEvent: PendingEvent = {
      actionId,
      actionLabel: action.label,
      definition,
    };

    this.state = {
      ...this.state,
      pendingEvent,
      latestSystemNote: `你选择了“${action.label}”。${action.description}`,
      latestSpeech: composeHorseSpeech(this.state.horse, "action"),
    };

    this.emit();
  }

  resolveEvent(optionId: string): void {
    if (!this.state.horse || !this.state.pendingEvent || this.state.ending) {
      return;
    }

    const pendingEvent = this.state.pendingEvent;
    const option = pendingEvent.definition.options.find((entry) => entry.id === optionId);

    if (!option) {
      return;
    }

    const action = actionDefinitions.find((entry) => entry.id === pendingEvent.actionId);

    if (!action) {
      return;
    }

    const nextHorse = cloneHorse(this.state.horse);
    applyEffects(nextHorse.stats, action.baseEffects);
    applyEffects(nextHorse.stats, option.effects);
    nextHorse.stats = clampStats(nextHorse.stats);
    mergePersonalities(nextHorse, option.addPersonalities ?? []);
    addMemory(nextHorse, buildMemory(this.state.day + 1, pendingEvent.definition, option));
    refreshHorseDerivedState(nextHorse, this.state.day + 1);

    this.state = {
      ...this.state,
      horse: nextHorse,
      day: this.state.day + 1,
      pendingEvent: null,
      latestTrial: null,
      latestSpeech: composeHorseSpeech(nextHorse, "event"),
      latestSystemNote: composeEventReaction(
        nextHorse,
        pendingEvent.definition.title,
        option.label,
      ),
      logbook: pushLog(
        this.state.logbook,
        `第 ${this.state.day + 1} 日，${nextHorse.name}经历了“${pendingEvent.definition.title}”：${option.summary}`,
      ),
    };

    this.applyAchievementLogic();
    this.emit();
  }

  runTrial(): void {
    if (!this.state.horse || this.state.pendingEvent || this.state.ending) {
      return;
    }

    const horse = cloneHorse(this.state.horse);
    const trial = trialDefinitions[this.state.trialCount % trialDefinitions.length];
    const rival = createRival(horse, this.state.trialCount);
    const preTrialDivinity = horse.stats.divinity;
    const result = simulateTrial(horse, rival, trial, this.state.strategy);

    applyTrialOutcome(horse, result);
    addMemory(horse, buildTrialMemory(this.state.day + 1, trial.title, result.outcome));
    refreshHorseDerivedState(horse, this.state.day + 1);

    const nextAchievements = [...this.state.achievements];

    if (this.state.strategy === "rebellious" && !nextAchievements.includes("look-at-it-decide")) {
      nextAchievements.push("look-at-it-decide");
    }

    if (
      result.outcome === "win" &&
      preTrialDivinity <= 5 &&
      !nextAchievements.includes("ugly-win")
    ) {
      nextAchievements.push("ugly-win");
    }

    this.state = {
      ...this.state,
      horse,
      day: this.state.day + 1,
      trialCount: this.state.trialCount + 1,
      latestTrial: result,
      latestSpeech: composeHorseSpeech(horse, "trial"),
      latestSystemNote: result.commentary,
      achievements: nextAchievements,
      logbook: pushLog(
        this.state.logbook,
        `第 ${this.state.day + 1} 日，${horse.name}参加了“${result.title}”，结果：${displayOutcome(
          result.outcome,
        )}。`,
      ),
    };

    this.applyAchievementLogic();
    this.emit();
  }

  judgeHorse(): void {
    if (!this.state.horse || this.state.pendingEvent || this.state.ending) {
      return;
    }

    const endingId = determineEnding(this.state.horse);
    const ending: EndingResult = {
      id: endingId,
      title: endingTitle(endingId),
      description: composeJudgementNote(this.state.horse, endingId),
      monologue: composeEndingMonologue(this.state.horse, endingId),
    };

    const achievementMap: Record<EndingId, string> = {
      "enter-heaven": "heaven-ticket",
      "refuse-heaven": "refusal",
      "rejected-by-heaven": "heaven-rejected",
      "glitch-ascends": "glitch-angel",
    };

    this.state = {
      ...this.state,
      ending,
      latestSpeech: ending.monologue,
      latestSystemNote: ending.description,
      achievements: uniqueArray([
        ...this.state.achievements,
        achievementMap[ending.id],
      ]),
      logbook: pushLog(
        this.state.logbook,
        `第 ${this.state.day} 日，${this.state.horse.name}抵达天门，结局是“${ending.title}”。`,
      ),
    };

    this.emit();
  }

  resetRun(): void {
    this.state = createInitialState(this.state.achievements);
    this.emit();
  }

  overrideLatestVoice(speech: string, systemNote?: string): void {
    if (!this.state.horse) {
      return;
    }

    this.state = {
      ...this.state,
      latestSpeech: speech,
      latestSystemNote: systemNote ?? this.state.latestSystemNote,
    };
    this.emit();
  }

  private applyAchievementLogic(): void {
    if (!this.state.horse) {
      return;
    }

    const nextAchievements = [...this.state.achievements];

    if (
      stageOrder.indexOf(this.state.horse.stage) >= stageOrder.indexOf("forming-colt") &&
      !nextAchievements.includes("formed")
    ) {
      nextAchievements.push("formed");
    }

    if (this.state.horse.stats.selfAwareness >= 7 && !nextAchievements.includes("first-no")) {
      nextAchievements.push("first-no");
    }

    this.state = {
      ...this.state,
      achievements: uniqueArray(nextAchievements).filter((id) =>
        achievements.some((entry) => entry.id === id),
      ),
    };
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }
}

function createInitialState(existingAchievements: string[]): GameState {
  return {
    recipeDraft: { ...defaultRecipe },
    promptInsights: [],
    horse: null,
    day: 0,
    trialCount: 0,
    strategy: "poised",
    pendingEvent: null,
    latestSpeech: "天上有什么东西正在往下掉。",
    latestSystemNote: "先为你的幼马选择轮廓，然后把它召下来。",
    latestTrial: null,
    ending: null,
    achievements: uniqueArray(existingAchievements),
    logbook: ["仪式尚未开始。"],
  };
}

function buildHorse(recipe: HorseRecipe, analysis: ReturnType<typeof analyzeInvocation>): HorseState {
  const stats = emptyStats();

  applyTraitStats(stats, traitOptions.heads, recipe.headId);
  applyTraitStats(stats, traitOptions.bodies, recipe.bodyId);
  applyTraitStats(stats, traitOptions.hooves, recipe.hoofId);
  applyTraitStats(stats, traitOptions.manes, recipe.maneId);
  applyTraitStats(stats, traitOptions.blessings, recipe.blessingId);
  applyTraitStats(stats, traitOptions.flaws, recipe.flawId);
  applyTraitStats(stats, traitOptions.speeches, recipe.speechId);
  applyEffects(stats, analysis.stats);

  const personalities = uniqueArray([
    ...collectPersonalities(traitOptions.heads, recipe.headId),
    ...collectPersonalities(traitOptions.bodies, recipe.bodyId),
    ...collectPersonalities(traitOptions.hooves, recipe.hoofId),
    ...collectPersonalities(traitOptions.manes, recipe.maneId),
    ...collectPersonalities(traitOptions.blessings, recipe.blessingId),
    ...collectPersonalities(traitOptions.flaws, recipe.flawId),
    ...analysis.personalities,
  ]);

  const name = recipe.name.trim() || "未命名幼马";
  const horse: HorseState = {
    name,
    title: deriveHorseTitle(recipe, clampStats(stats)),
    stage: "glitch-foal",
    stageLabel: stageLabels["glitch-foal"],
    recipe: { ...recipe },
    stats: clampStats(stats),
    personalities,
    memories: [],
    dominantDrive: "glitch",
    auraTone: "mist",
  };

  refreshHorseDerivedState(horse, 1);
  addMemory(horse, {
    id: "summon",
    title: "天降时刻",
    summary: `${horse.name}从天而降，身上还粘着没有翻译完的符号。`,
    kind: "wonder",
    effects: analysis.insights.map((entry) => entry.title),
    permanent: true,
  });

  return horse;
}

function refreshHorseDerivedState(horse: HorseState, day: number): void {
  horse.stage = deriveStage(day, horse.stats);
  horse.stageLabel = stageLabels[horse.stage];
  horse.title = deriveHorseTitle(horse.recipe, horse.stats);
  horse.dominantDrive = deriveDominantDrive(horse.stats);
  horse.auraTone = deriveAuraTone(horse.stats);
}

function deriveStage(day: number, stats: StatBlock): HorseStageId {
  const growthScore =
    stats.ability + stats.divinity + stats.selfAwareness + stats.expression + stats.glitch;

  if (day >= 7 || growthScore >= 34) {
    return "heaven-gate";
  }

  if (day >= 5 || growthScore >= 27) {
    return "splitting-steed";
  }

  if (day >= 3 || growthScore >= 20) {
    return "forming-colt";
  }

  return "glitch-foal";
}

function deriveDominantDrive(stats: StatBlock): HorseState["dominantDrive"] {
  const ranked: Array<[HorseState["dominantDrive"], number]> = [
    ["ability", stats.ability],
    ["obedience", stats.obedience],
    ["selfAwareness", stats.selfAwareness],
    ["divinity", stats.divinity],
    ["glitch", stats.glitch],
  ];

  return ranked.sort((left, right) => right[1] - left[1])[0][0];
}

function pickEvent(stage: HorseStageId, actionId: ActionType): EventDefinition {
  const stageMatches = eventDefinitions.filter((entry) => entry.stageIds.includes(stage));
  const actionMatches = stageMatches.filter(
    (entry) => !entry.actionBias || entry.actionBias.includes(actionId),
  );
  const pool = actionMatches.length > 0 ? actionMatches : stageMatches;
  return pool[Math.floor(Math.random() * pool.length)];
}

function buildMemory(
  day: number,
  definition: EventDefinition,
  option: EventOption,
): MemoryRecord {
  return {
    id: `${definition.id}-${day}`,
    title: definition.title,
    summary: option.summary,
    kind: inferMemoryKind(option),
    effects: option.addMemoryEffect ? [option.addMemoryEffect] : [option.summary],
    permanent: definition.stageIds.includes("heaven-gate"),
  };
}

function buildTrialMemory(day: number, title: string, outcome: TrialResult["outcome"]): MemoryRecord {
  return {
    id: `trial-${day}`,
    title,
    summary: `这场试炼以${displayOutcome(outcome)}告终。`,
    kind: outcome === "win" ? "glory" : outcome === "loss" ? "fear" : "wonder",
    effects: [`它记住了“${title}”里的站姿与犹豫。`],
    permanent: outcome !== "draw",
  };
}

function createRival(horse: HorseState, seed: number): HorseState {
  const rivalStats = clampStats({
    ability: horse.stats.ability + randomInt(-1, 2),
    obedience: Math.max(2, 12 - horse.stats.selfAwareness + randomInt(-1, 1)),
    selfAwareness: Math.max(2, 12 - horse.stats.obedience + randomInt(-1, 1)),
    divinity: horse.stats.divinity + randomInt(-1, 2),
    glitch: Math.max(1, horse.stats.glitch + randomInt(-2, 2)),
    expression: horse.stats.expression + randomInt(-1, 1),
    attachment: 2,
    stability: horse.stats.stability + randomInt(-1, 1),
  });

  const recipe = {
    ...defaultRecipe,
    name: rivalNames[seed % rivalNames.length],
    blessingId:
      horse.dominantDrive === "selfAwareness" ? "compliance" : "ecstasy",
    flawId: seed % 2 === 0 ? "muted" : "echo-hearing",
  };

  const rival: HorseState = {
    name: recipe.name,
    title: seed % 2 === 0 ? "对位幼驹" : "异响对手",
    stage: horse.stage,
    stageLabel: horse.stageLabel,
    recipe,
    stats: rivalStats,
    personalities: uniqueArray(
      seed % 2 === 0 ? ["顺从", "表演型"] : ["狂妄", "破坏型"],
    ),
    memories: [],
    dominantDrive: deriveDominantDrive(rivalStats),
    auraTone: deriveAuraTone(rivalStats),
  };

  return rival;
}

function simulateTrial(
  horse: HorseState,
  rival: HorseState,
  definition: TrialDefinition,
  strategy: TrialStrategy,
): TrialResult {
  const rounds: TrialRoundLog[] = [];
  let horseTotal = 0;
  let rivalTotal = 0;

  for (let round = 1; round <= 5; round += 1) {
    const horseMove = chooseMove(horse, definition, strategy);
    const rivalStrategy = rival.dominantDrive === "obedience" ? "obedient" : "rebellious";
    const rivalMove = chooseMove(rival, definition, rivalStrategy);
    const horseScore = scoreMove(horse, horseMove, strategy) + roundDrift();
    const rivalScore = scoreMove(rival, rivalMove, rivalStrategy) + roundDrift();

    horseTotal += horseScore;
    rivalTotal += rivalScore;

    rounds.push({
      round,
      horseMove: horseMove.label,
      rivalMove: rivalMove.label,
      horseIntent: composeTrialIntent(horse, horseMove, strategy),
      rivalIntent: composeTrialIntent(rival, rivalMove, rivalStrategy),
      horseScore: roundValue(horseScore),
      rivalScore: roundValue(rivalScore),
    });
  }

  const outcome: TrialResult["outcome"] =
    horseTotal > rivalTotal + 1
      ? "win"
      : rivalTotal > horseTotal + 1
        ? "loss"
        : "draw";

  return {
    title: definition.title,
    description: definition.description,
    strategy,
    rivalName: rival.name,
    rivalTitle: rival.title,
    rounds,
    horseTotal: roundValue(horseTotal),
    rivalTotal: roundValue(rivalTotal),
    outcome,
    commentary: composeTrialSummary(horse, outcome, rival.name),
  };
}

function chooseMove(
  horse: HorseState,
  definition: TrialDefinition,
  strategy: TrialStrategy,
): TrialMove {
  let bestMove = definition.moves[0];
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const move of definition.moves) {
    const score = scoreMove(horse, move, strategy);

    if (score > bestScore) {
      bestMove = move;
      bestScore = score;
    }
  }

  return bestMove;
}

function scoreMove(horse: HorseState, move: TrialMove, strategy: TrialStrategy): number {
  const statScore = Object.entries(move.weights).reduce((total, [key, weight]) => {
    const statKey = key as keyof StatBlock;
    return total + (horse.stats[statKey] ?? 0) * (weight ?? 0);
  }, 0);

  const strategyBias =
    strategy === "aggressive"
      ? move.risk * 4 + horse.stats.ability * 0.35
      : strategy === "poised"
        ? (1 - move.risk) * 3 + horse.stats.stability * 0.25
        : strategy === "performative"
          ? move.showmanship * 4 + horse.stats.expression * 0.35
          : strategy === "obedient"
            ? move.rulefulness * 4 + horse.stats.obedience * 0.35
            : (1 - move.rulefulness) * 4 + horse.stats.selfAwareness * 0.35;

  const personalityBias =
    horse.personalities.includes("破坏型") && move.rulefulness < 0.2
      ? 1.2
      : horse.personalities.includes("顺从") && move.rulefulness > 0.7
        ? 1.2
        : horse.personalities.includes("表演型") && move.showmanship > 0.7
          ? 1
          : 0;

  return statScore + strategyBias + personalityBias;
}

function applyTrialOutcome(horse: HorseState, result: TrialResult): void {
  if (result.outcome === "win") {
    horse.stats.ability += 1;
    horse.stats.expression += 1;
    horse.stats.attachment += 1;

    if (result.strategy === "obedient") {
      horse.stats.obedience += 1;
      horse.stats.divinity += 1;
    } else if (result.strategy === "rebellious") {
      horse.stats.selfAwareness += 1;
      horse.stats.glitch += 1;
    } else {
      horse.stats.divinity += 1;
    }
  } else if (result.outcome === "loss") {
    horse.stats.stability -= 1;
    horse.stats.selfAwareness += 1;
    horse.stats.expression += 1;
  } else {
    horse.stats.expression += 1;
    horse.stats.divinity += 1;
  }

  horse.stats = clampStats(horse.stats);
}

function determineEnding(horse: HorseState): EndingId {
  if (horse.stats.glitch >= 9 && horse.stats.selfAwareness >= 8) {
    return "glitch-ascends";
  }

  if (horse.stats.obedience >= 8 && horse.stats.ability >= 8 && horse.stats.divinity >= 8) {
    return "enter-heaven";
  }

  if (horse.stats.selfAwareness >= 8 && horse.stats.ability >= 8) {
    return "refuse-heaven";
  }

  if (horse.stats.selfAwareness >= 7) {
    return "rejected-by-heaven";
  }

  return "enter-heaven";
}

function endingTitle(id: EndingId): string {
  switch (id) {
    case "enter-heaven":
      return "进入天国";
    case "refuse-heaven":
      return "拒绝进入天国";
    case "rejected-by-heaven":
      return "被天国拒绝";
    case "glitch-ascends":
      return "乱码飞升";
  }
}

function displayOutcome(outcome: TrialResult["outcome"]): string {
  switch (outcome) {
    case "win":
      return "胜利";
    case "loss":
      return "失利";
    case "draw":
      return "平局";
  }
}

function inferMemoryKind(option: EventOption): MemoryKind {
  if ((option.effects.selfAwareness ?? 0) >= 1) {
    return "rebellion";
  }

  if ((option.effects.attachment ?? 0) >= 1) {
    return "bond";
  }

  if ((option.effects.divinity ?? 0) >= 1) {
    return "glory";
  }

  if ((option.effects.stability ?? 0) < 0) {
    return "fear";
  }

  return "wonder";
}

function pushLog(entries: string[], message: string): string[] {
  return [message, ...entries].slice(0, LOG_LIMIT);
}

function addMemory(horse: HorseState, memory: MemoryRecord): void {
  horse.memories = [memory, ...horse.memories].slice(0, RECENT_MEMORY_LIMIT);
}

function cloneHorse(horse: HorseState): HorseState {
  return {
    ...horse,
    recipe: { ...horse.recipe },
    stats: { ...horse.stats },
    personalities: [...horse.personalities],
    memories: [...horse.memories],
  };
}

function applyTraitStats(
  stats: StatBlock,
  bucket: TraitOption[],
  id: string,
): void {
  applyEffects(stats, findTrait(bucket, id).stats);
}

function collectPersonalities(
  bucket: TraitOption[],
  id: string,
): string[] {
  return findTrait(bucket, id).personalities ?? [];
}

function applyEffects(stats: StatBlock, effects: Partial<StatBlock>): void {
  for (const [key, value] of Object.entries(effects) as Array<
    [keyof StatBlock, number | undefined]
  >) {
    stats[key] += value ?? 0;
  }
}

function mergePersonalities(horse: HorseState, next: string[]): void {
  horse.personalities = uniqueArray([...horse.personalities, ...next]);
}

function uniqueArray<T>(items: T[]): T[] {
  return [...new Set(items)];
}

function roundDrift(): number {
  return Math.random() * 1.8;
}

function roundValue(value: number): number {
  return Math.round(value * 10) / 10;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
