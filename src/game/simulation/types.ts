export type StatKey =
  | "ability"
  | "obedience"
  | "selfAwareness"
  | "divinity"
  | "glitch"
  | "expression"
  | "attachment"
  | "stability";

export type HorseStageId =
  | "glitch-foal"
  | "forming-colt"
  | "splitting-steed"
  | "heaven-gate";

export type ActionType =
  | "feed"
  | "train"
  | "pray"
  | "indulge"
  | "talk"
  | "graze";

export type TrialStrategy =
  | "aggressive"
  | "poised"
  | "performative"
  | "obedient"
  | "rebellious";

export type TrialType = "halo" | "debate" | "cloud";

export type MemoryKind = "wonder" | "fear" | "bond" | "rebellion" | "glory";

export type EndingId =
  | "enter-heaven"
  | "refuse-heaven"
  | "rejected-by-heaven"
  | "glitch-ascends";

export interface StatBlock {
  ability: number;
  obedience: number;
  selfAwareness: number;
  divinity: number;
  glitch: number;
  expression: number;
  attachment: number;
  stability: number;
}

export interface TraitOption {
  id: string;
  label: string;
  description: string;
  stats: Partial<StatBlock>;
  personalities?: string[];
  promptKeywords?: string[];
}

export interface HorseRecipe {
  name: string;
  headId: string;
  bodyId: string;
  hoofId: string;
  maneId: string;
  blessingId: string;
  flawId: string;
  speechId: string;
  invocation: string;
}

export interface MemoryRecord {
  id: string;
  title: string;
  summary: string;
  kind: MemoryKind;
  effects: string[];
  permanent: boolean;
}

export interface HorseState {
  name: string;
  title: string;
  stage: HorseStageId;
  stageLabel: string;
  recipe: HorseRecipe;
  stats: StatBlock;
  personalities: string[];
  memories: MemoryRecord[];
  dominantDrive: "obedience" | "selfAwareness" | "divinity" | "glitch" | "ability";
  auraTone: string;
}

export interface ActionDefinition {
  id: ActionType;
  label: string;
  description: string;
  baseEffects: Partial<StatBlock>;
}

export interface EventOption {
  id: string;
  label: string;
  summary: string;
  effects: Partial<StatBlock>;
  addPersonalities?: string[];
  addMemoryEffect?: string;
}

export interface EventDefinition {
  id: string;
  title: string;
  description: string;
  stageIds: HorseStageId[];
  actionBias?: ActionType[];
  options: [EventOption, EventOption];
}

export interface PendingEvent {
  actionId: ActionType;
  actionLabel: string;
  definition: EventDefinition;
}

export interface TrialMove {
  id: string;
  label: string;
  summary: string;
  weights: Partial<Record<StatKey, number>>;
  risk: number;
  showmanship: number;
  rulefulness: number;
}

export interface TrialDefinition {
  id: TrialType;
  title: string;
  description: string;
  moves: TrialMove[];
}

export interface TrialRoundLog {
  round: number;
  horseMove: string;
  rivalMove: string;
  horseIntent: string;
  rivalIntent: string;
  horseScore: number;
  rivalScore: number;
}

export interface TrialResult {
  title: string;
  description: string;
  strategy: TrialStrategy;
  rivalName: string;
  rivalTitle: string;
  rounds: TrialRoundLog[];
  horseTotal: number;
  rivalTotal: number;
  outcome: "win" | "loss" | "draw";
  commentary: string;
}

export interface EndingResult {
  id: EndingId;
  title: string;
  description: string;
  monologue: string;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  hidden?: boolean;
}

export interface PromptInsight {
  title: string;
  note: string;
}

export interface GameState {
  recipeDraft: HorseRecipe;
  promptInsights: PromptInsight[];
  horse: HorseState | null;
  day: number;
  trialCount: number;
  strategy: TrialStrategy;
  pendingEvent: PendingEvent | null;
  latestSpeech: string;
  latestSystemNote: string;
  latestTrial: TrialResult | null;
  ending: EndingResult | null;
  achievements: string[];
  logbook: string[];
}
