import type { ActionType, GameState } from "../simulation/types";

export type MapLandmarkKind = "action" | "trial" | "ending";

export interface MapLandmark {
  id: string;
  label: string;
  description: string;
  kind: MapLandmarkKind;
  x: number;
  y: number;
  actionId?: ActionType;
}

export const sanctuaryLandmarks: MapLandmark[] = [
  {
    id: "mirror-pond",
    label: "神谕水镜",
    description: "靠近它，让马试着把自己说出来。",
    kind: "action",
    actionId: "talk",
    x: 232,
    y: 198,
  },
  {
    id: "sky-obelisk",
    label: "启明石柱",
    description: "把它带到更接近天国频率的地方。",
    kind: "action",
    actionId: "pray",
    x: 508,
    y: 128,
  },
  {
    id: "wild-meadow",
    label: "无人草甸",
    description: "放它自己去选一条没有名字的路。",
    kind: "action",
    actionId: "graze",
    x: 764,
    y: 214,
  },
  {
    id: "feeding-ring",
    label: "饲光围栏",
    description: "喂养与安抚，让它先相信世界不会饿死它。",
    kind: "action",
    actionId: "feed",
    x: 192,
    y: 438,
  },
  {
    id: "trial-track",
    label: "断句跑道",
    description: "训练它如何把蹄子和意志一起落地。",
    kind: "action",
    actionId: "train",
    x: 744,
    y: 444,
  },
  {
    id: "glitch-grove",
    label: "错字林",
    description: "纵容异常生长，让它学会偏离轨道。",
    kind: "action",
    actionId: "indulge",
    x: 866,
    y: 566,
  },
  {
    id: "trial-arch",
    label: "试炼拱门",
    description: "带它进入 PVP 试炼，和别人的意识正面相撞。",
    kind: "trial",
    x: 120,
    y: 572,
  },
  {
    id: "heaven-gate",
    label: "天门台阶",
    description: "当它足够成熟时，决定要不要去那扇门前。",
    kind: "ending",
    x: 514,
    y: 44,
  },
];

export function getLandmarkStatus(
  state: GameState,
  landmark: MapLandmark,
): { available: boolean; reason: string } {
  if (!state.horse) {
    return { available: false, reason: "先完成创马仪式" };
  }

  if (state.pendingEvent) {
    return { available: false, reason: "先处理当前事件" };
  }

  if (state.ending) {
    return { available: false, reason: "本轮已经结束" };
  }

  if (landmark.kind === "trial" && state.day < 3) {
    return { available: false, reason: "至少培养到第 3 日" };
  }

  if (landmark.kind === "ending" && state.day < 6) {
    return { available: false, reason: "至少培养到第 6 日" };
  }

  return { available: true, reason: landmark.description };
}
