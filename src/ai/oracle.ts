import type { GameState, StatBlock } from "../game/simulation/types";

interface OraclePayload {
  mode: "summon" | "growth" | "trial" | "ending";
  horse: {
    name: string;
    title: string;
    stage: string;
    stageLabel: string;
    personalities: string[];
    stats: StatBlock;
    recentMemories: string[];
  };
  systemNote: string;
  latestTrial?: {
    title: string;
    outcome: string;
    summary: string;
  };
  ending?: {
    id: string;
    title: string;
  };
}

export interface OracleResult {
  speech: string;
  note?: string;
}

export async function requestOracleVoice(state: GameState): Promise<OracleResult | null> {
  if (!state.horse || state.pendingEvent) {
    return null;
  }

  const response = await fetch("/api/oracle", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildPayload(state)),
  });

  if (!response.ok) {
    throw new Error(`Oracle request failed with ${response.status}.`);
  }

  return (await response.json()) as OracleResult;
}

export function createOracleSignature(state: GameState): string {
  if (!state.horse) {
    return "empty";
  }

  return [
    state.horse.name,
    state.day,
    state.horse.stage,
    state.latestTrial?.title ?? "none",
    state.latestTrial?.outcome ?? "none",
    state.ending?.id ?? "none",
  ].join("|");
}

function buildPayload(state: GameState): OraclePayload {
  const horse = state.horse!;

  return {
    mode: state.ending
      ? "ending"
      : state.latestTrial
        ? "trial"
        : state.day <= 1
          ? "summon"
          : "growth",
    horse: {
      name: horse.name,
      title: horse.title,
      stage: horse.stage,
      stageLabel: horse.stageLabel,
      personalities: horse.personalities,
      stats: horse.stats,
      recentMemories: horse.memories.slice(0, 4).map((entry) => `${entry.title}：${entry.summary}`),
    },
    systemNote: state.latestSystemNote,
    latestTrial: state.latestTrial
      ? {
          title: state.latestTrial.title,
          outcome: state.latestTrial.outcome,
          summary: state.latestTrial.commentary,
        }
      : undefined,
    ending: state.ending
      ? {
          id: state.ending.id,
          title: state.ending.title,
        }
      : undefined,
  };
}
