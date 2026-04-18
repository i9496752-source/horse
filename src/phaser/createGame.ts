import Phaser from "phaser";
import type { GameState } from "../game/simulation/types";
import { SanctuaryScene } from "./scenes/SanctuaryScene";

export interface SceneBridge {
  getState: () => GameState;
  onAction: (actionId: "feed" | "train" | "pray" | "indulge" | "talk" | "graze") => void;
  onTrial: () => void;
  onJudge: () => void;
}

export function createGame(
  parent: HTMLElement,
  bridge: SceneBridge,
): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: parent.clientWidth || 960,
    height: parent.clientHeight || 640,
    transparent: false,
    backgroundColor: "#091116",
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [new SanctuaryScene(bridge)],
    render: {
      antialias: true,
      pixelArt: false,
    },
  });
}
