import Phaser from "phaser";
import {
  getLandmarkStatus,
  sanctuaryLandmarks,
  type MapLandmark,
} from "../../game/map/landmarks";
import type { ActionType, GameState, HorseState } from "../../game/simulation/types";
import type { SceneBridge } from "../createGame";

interface FloatingGlyph {
  text: Phaser.GameObjects.Text;
  speed: number;
  drift: number;
}

interface LandmarkView {
  landmark: MapLandmark;
  zone: Phaser.GameObjects.Zone;
  label: Phaser.GameObjects.Text;
}

interface MovementKeys {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  interact: Phaser.Input.Keyboard.Key;
  interactAlt: Phaser.Input.Keyboard.Key;
}

export class SanctuaryScene extends Phaser.Scene {
  private readonly glyphs: FloatingGlyph[] = [];

  private readonly landmarks: LandmarkView[] = [];

  private background!: Phaser.GameObjects.Graphics;

  private terrainLayer!: Phaser.GameObjects.Graphics;

  private entityLayer!: Phaser.GameObjects.Graphics;

  private titleText!: Phaser.GameObjects.Text;

  private subtitleText!: Phaser.GameObjects.Text;

  private speechText!: Phaser.GameObjects.Text;

  private promptText!: Phaser.GameObjects.Text;

  private hintText!: Phaser.GameObjects.Text;

  private placeholderText!: Phaser.GameObjects.Text;

  private keys!: MovementKeys;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;

  private playerX = 492;

  private playerY = 566;

  private horseX = 538;

  private horseY = 596;

  private autoTarget: Phaser.Math.Vector2 | null = null;

  private autoInteractId: string | null = null;

  private nearestLandmarkId: string | null = null;

  private runSignature = "";

  private flashMessage = "";

  private flashMessageUntil = 0;

  constructor(private readonly bridge: SceneBridge) {
    super("SanctuaryScene");
  }

  create(): void {
    this.background = this.add.graphics();
    this.terrainLayer = this.add.graphics();
    this.entityLayer = this.add.graphics();

    this.titleText = this.add.text(28, 22, "", {
      fontFamily: "Cormorant Garamond, serif",
      fontSize: "34px",
      color: "#f4e5ba",
    });

    this.subtitleText = this.add.text(30, 64, "", {
      fontFamily: "IBM Plex Mono, monospace",
      fontSize: "13px",
      color: "#bfc4cc",
    });

    this.speechText = this.add.text(0, 0, "", {
      fontFamily: "Noto Serif SC, serif",
      fontSize: "18px",
      color: "#f8efe0",
      align: "center",
      wordWrap: { width: 280 },
      padding: { x: 12, y: 9 },
    });
    this.speechText.setOrigin(0.5, 1);
    this.speechText.setStroke("#081015", 2);
    this.speechText.setDepth(4);

    this.promptText = this.add.text(0, 0, "", {
      fontFamily: "IBM Plex Mono, monospace",
      fontSize: "13px",
      color: "#d7dde2",
      align: "center",
      wordWrap: { width: 520 },
    });
    this.promptText.setOrigin(0.5, 1);
    this.promptText.setDepth(4);

    this.hintText = this.add.text(0, 0, "", {
      fontFamily: "IBM Plex Mono, monospace",
      fontSize: "12px",
      color: "#9eb7b8",
      align: "center",
    });
    this.hintText.setOrigin(0.5, 1);
    this.hintText.setDepth(4);

    this.placeholderText = this.add.text(0, 0, "？", {
      fontFamily: "Noto Serif SC, serif",
      fontSize: "86px",
      color: "#f6dfab",
    });
    this.placeholderText.setOrigin(0.5);
    this.placeholderText.setAlpha(0.85);
    this.placeholderText.setDepth(4);

    for (let index = 0; index < 18; index += 1) {
      const text = this.add.text(
        Phaser.Math.Between(24, 900),
        Phaser.Math.Between(20, 620),
        Phaser.Utils.Array.GetRandom(["?", "(", ")", ",", ":", "#", "~"]),
        {
          fontFamily: "IBM Plex Mono, monospace",
          fontSize: `${Phaser.Math.Between(14, 22)}px`,
          color: Phaser.Utils.Array.GetRandom(["#9ac6bf", "#c8b98c", "#f08b6f"]),
        },
      );

      text.setAlpha(0.12);
      this.glyphs.push({
        text,
        speed: Phaser.Math.FloatBetween(0.06, 0.18),
        drift: Phaser.Math.FloatBetween(-0.1, 0.1),
      });
    }

    this.cursors = this.input.keyboard?.createCursorKeys() as Phaser.Types.Input.Keyboard.CursorKeys;
    const keys = this.input.keyboard?.addKeys({
      up: "W",
      down: "S",
      left: "A",
      right: "D",
      interact: "E",
      interactAlt: "SPACE",
    }) as MovementKeys;
    this.keys = keys;

    for (const landmark of sanctuaryLandmarks) {
      const zone = this.add
        .zone(landmark.x, landmark.y, 92, 92)
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      const label = this.add.text(landmark.x, landmark.y + 44, landmark.label, {
        fontFamily: "IBM Plex Mono, monospace",
        fontSize: "11px",
        align: "center",
        color: "#dce0e4",
      });

      label.setOrigin(0.5, 0);
      label.setDepth(3);

      zone.on("pointerdown", () => {
        if (!this.bridge.getState().horse) {
          this.pushFlash("先把马接下来，圣域才会苏醒。");
          return;
        }

        this.autoTarget = new Phaser.Math.Vector2(landmark.x, landmark.y + 48);
        this.autoInteractId = landmark.id;
      });

      this.landmarks.push({ landmark, zone, label });
    }

    this.scale.on("resize", () => this.draw(this.bridge.getState(), 0), this);
    this.draw(this.bridge.getState(), 0);
  }

  update(time: number, delta: number): void {
    const state = this.bridge.getState();

    this.animateGlyphs(time);
    this.syncRunState(state);
    this.updateMovement(state, delta);
    this.updateHorseFollow(state, delta);
    this.updateNearestLandmark(state);
    this.draw(state, time);
  }

  private animateGlyphs(time: number): void {
    for (const glyph of this.glyphs) {
      glyph.text.x += glyph.drift;
      glyph.text.y -= glyph.speed;
      glyph.text.rotation = Math.sin((time / 1000) * glyph.speed) * 0.08;

      if (glyph.text.y < -24) {
        glyph.text.y = this.scale.height + Phaser.Math.Between(16, 80);
        glyph.text.x = Phaser.Math.Between(20, this.scale.width - 20);
      }
    }
  }

  private syncRunState(state: GameState): void {
    const nextSignature = state.horse ? `${state.horse.name}:${state.day <= 1}` : "empty";

    if (nextSignature !== this.runSignature) {
      this.playerX = 492;
      this.playerY = 566;
      this.horseX = 538;
      this.horseY = 596;
      this.autoTarget = null;
      this.autoInteractId = null;
      this.runSignature = nextSignature;
    }
  }

  private updateMovement(state: GameState, delta: number): void {
    if (!state.horse || state.pendingEvent || state.ending) {
      return;
    }

    const keyboardX =
      (this.cursors.right?.isDown || this.keys.right.isDown ? 1 : 0) -
      (this.cursors.left?.isDown || this.keys.left.isDown ? 1 : 0);
    const keyboardY =
      (this.cursors.down?.isDown || this.keys.down.isDown ? 1 : 0) -
      (this.cursors.up?.isDown || this.keys.up.isDown ? 1 : 0);
    const speed = 196 * (delta / 1000);

    if (keyboardX !== 0 || keyboardY !== 0) {
      this.autoTarget = null;
      this.autoInteractId = null;

      const vector = new Phaser.Math.Vector2(keyboardX, keyboardY).normalize().scale(speed);
      this.playerX += vector.x;
      this.playerY += vector.y;
    } else if (this.autoTarget) {
      const toward = new Phaser.Math.Vector2(
        this.autoTarget.x - this.playerX,
        this.autoTarget.y - this.playerY,
      );

      if (toward.length() <= speed + 2) {
        this.playerX = this.autoTarget.x;
        this.playerY = this.autoTarget.y;
        const interactionId = this.autoInteractId;
        this.autoTarget = null;
        this.autoInteractId = null;

        if (interactionId) {
          this.triggerLandmark(interactionId, state);
        }
      } else {
        toward.normalize().scale(speed);
        this.playerX += toward.x;
        this.playerY += toward.y;
      }
    }

    this.playerX = Phaser.Math.Clamp(this.playerX, 72, this.scale.width - 72);
    this.playerY = Phaser.Math.Clamp(this.playerY, 96, this.scale.height - 72);

    if (
      Phaser.Input.Keyboard.JustDown(this.keys.interact) ||
      Phaser.Input.Keyboard.JustDown(this.keys.interactAlt)
    ) {
      const nearest = this.getNearestLandmark(state);

      if (nearest && nearest.distance <= 82) {
        this.triggerLandmark(nearest.landmark.id, state);
      } else {
        this.pushFlash("靠近一个地标，再按 E 或空格。");
      }
    }
  }

  private updateHorseFollow(state: GameState, delta: number): void {
    if (!state.horse) {
      return;
    }

    const angle = Math.atan2(this.playerY - this.horseY, this.playerX - this.horseX);
    const distance = Phaser.Math.Distance.Between(this.playerX, this.playerY, this.horseX, this.horseY);
    const desiredDistance = 44;
    const followSpeed = 142 * (delta / 1000);

    if (distance > desiredDistance) {
      this.horseX += Math.cos(angle) * Math.min(followSpeed, distance - desiredDistance);
      this.horseY += Math.sin(angle) * Math.min(followSpeed, distance - desiredDistance);
    }
  }

  private updateNearestLandmark(state: GameState): void {
    const nearest = this.getNearestLandmark(state);
    this.nearestLandmarkId = nearest?.landmark.id ?? null;
  }

  private getNearestLandmark(
    state: GameState,
  ): { landmark: MapLandmark; distance: number } | null {
    if (!state.horse) {
      return null;
    }

    let best: { landmark: MapLandmark; distance: number } | null = null;

    for (const view of this.landmarks) {
      const distance = Phaser.Math.Distance.Between(
        this.playerX,
        this.playerY,
        view.landmark.x,
        view.landmark.y + 34,
      );

      if (!best || distance < best.distance) {
        best = { landmark: view.landmark, distance };
      }
    }

    return best;
  }

  private triggerLandmark(id: string, state: GameState): void {
    const view = this.landmarks.find((entry) => entry.landmark.id === id);

    if (!view) {
      return;
    }

    const status = getLandmarkStatus(state, view.landmark);

    if (!status.available) {
      this.pushFlash(status.reason);
      return;
    }

    if (view.landmark.kind === "action" && view.landmark.actionId) {
      this.bridge.onAction(view.landmark.actionId as ActionType);
      return;
    }

    if (view.landmark.kind === "trial") {
      this.bridge.onTrial();
      return;
    }

    if (view.landmark.kind === "ending") {
      this.bridge.onJudge();
    }
  }

  private pushFlash(message: string): void {
    this.flashMessage = message;
    this.flashMessageUntil = this.time.now + 1800;
  }

  private draw(state: GameState, time: number): void {
    const width = this.scale.width;
    const height = this.scale.height;

    this.background.clear();
    this.terrainLayer.clear();
    this.entityLayer.clear();

    this.drawBackdrop(width, height);
    this.drawGround(width, height);
    this.drawLandmarks(state);

    if (!state.horse) {
      this.drawSummoningPlaceholder(width * 0.5, height * 0.56);
      this.titleText.setText("圣域尚未回应");
      this.subtitleText.setText("左侧先完成创马仪式，圣域地图才会真正醒来。");
      this.speechText.setVisible(false);
      this.promptText.setText("当前还是召唤前夜。完成创马后，地图里的每个地标都会变成真实互动点。");
      this.hintText.setText("之后可用 WASD / 方向键走动，也可以直接点击地标自动前往。");
    } else {
      this.placeholderText.setVisible(false);
      this.drawPlayerEntity(this.playerX, this.playerY, time);
      this.drawHorseEntity(state.horse, this.horseX, this.horseY, time);
      this.speechText.setVisible(true);
      this.speechText.setPosition(this.horseX, this.horseY - 62);
      this.speechText.setText(state.latestSpeech);
      this.speechText.setBackgroundColor(alphaHex(panelColor(state.horse), 0.56));
      this.titleText.setText(`${state.horse.name} · ${state.horse.stageLabel}`);
      this.subtitleText.setText(`${state.horse.title} · 第 ${state.day} 日`);
      this.updatePromptText(state);
    }

    this.promptText.setPosition(width * 0.5, height - 22);
    this.hintText.setPosition(width * 0.5, height - 44);
  }

  private drawBackdrop(width: number, height: number): void {
    this.background.fillGradientStyle(0x071015, 0x111d24, 0x170f16, 0x081117, 1);
    this.background.fillRect(0, 0, width, height);

    this.background.fillStyle(0xf2d98f, 0.04);
    this.background.fillCircle(width * 0.52, 92, 122);
    this.background.fillStyle(0x7eb5b8, 0.07);
    this.background.fillCircle(width * 0.18, 198, 86);
    this.background.fillStyle(0xd6836d, 0.06);
    this.background.fillCircle(width * 0.82, 512, 130);
  }

  private drawGround(width: number, height: number): void {
    this.terrainLayer.fillStyle(0x122127, 0.85);
    this.terrainLayer.fillRoundedRect(48, 74, width - 96, height - 126, 42);

    this.terrainLayer.lineStyle(2, 0xe0c68b, 0.11);
    this.terrainLayer.strokeRoundedRect(48, 74, width - 96, height - 126, 42);

    this.terrainLayer.fillStyle(0x1f2a2e, 0.6);
    this.terrainLayer.fillEllipse(236, 198, 160, 116);
    this.terrainLayer.fillStyle(0x1a2821, 0.54);
    this.terrainLayer.fillEllipse(760, 214, 186, 122);
    this.terrainLayer.fillStyle(0x20252a, 0.52);
    this.terrainLayer.fillEllipse(190, 442, 152, 112);
    this.terrainLayer.fillStyle(0x20252a, 0.52);
    this.terrainLayer.fillEllipse(748, 444, 184, 116);
    this.terrainLayer.fillStyle(0x17262a, 0.56);
    this.terrainLayer.fillEllipse(862, 566, 132, 104);

    this.terrainLayer.lineStyle(16, 0x4d4435, 0.28);
    drawPath(this.terrainLayer, [
      [514, 92],
      [512, 154],
      [490, 228],
      [420, 304],
      [346, 368],
      [240, 424],
      [120, 562],
    ]);
    drawPath(this.terrainLayer, [
      [512, 154],
      [596, 202],
      [684, 232],
      [760, 214],
    ]);
    drawPath(this.terrainLayer, [
      [420, 304],
      [490, 358],
      [616, 402],
      [744, 444],
    ]);
    drawPath(this.terrainLayer, [
      [744, 444],
      [812, 498],
      [862, 566],
    ]);
    drawPath(this.terrainLayer, [
      [420, 304],
      [300, 248],
      [232, 198],
    ]);

    this.terrainLayer.lineStyle(1, 0xe0c68b, 0.08);
    for (let x = 72; x < width - 72; x += 44) {
      this.terrainLayer.beginPath();
      this.terrainLayer.moveTo(x, 96);
      this.terrainLayer.lineTo(x, height - 72);
      this.terrainLayer.strokePath();
    }
    for (let y = 96; y < height - 72; y += 44) {
      this.terrainLayer.beginPath();
      this.terrainLayer.moveTo(72, y);
      this.terrainLayer.lineTo(width - 72, y);
      this.terrainLayer.strokePath();
    }
  }

  private drawLandmarks(state: GameState): void {
    for (const view of this.landmarks) {
      const status = getLandmarkStatus(state, view.landmark);
      const isNearest = view.landmark.id === this.nearestLandmarkId;
      const palette = landmarkPalette(view.landmark.kind, status.available, isNearest);
      const radius = view.landmark.kind === "ending" ? 26 : view.landmark.kind === "trial" ? 24 : 22;

      this.terrainLayer.fillStyle(palette.glow, isNearest ? 0.22 : 0.14);
      this.terrainLayer.fillCircle(view.landmark.x, view.landmark.y, radius + 20);
      this.terrainLayer.fillStyle(palette.body, status.available ? 0.92 : 0.46);
      this.terrainLayer.fillCircle(view.landmark.x, view.landmark.y, radius);
      this.terrainLayer.lineStyle(isNearest ? 4 : 2, palette.ring, status.available ? 0.8 : 0.32);
      this.terrainLayer.strokeCircle(view.landmark.x, view.landmark.y, radius + 6);

      drawLandmarkMark(this.terrainLayer, view.landmark, view.landmark.x, view.landmark.y, palette.mark);

      view.label.setPosition(view.landmark.x, view.landmark.y + radius + 12);
      view.label.setColor(status.available ? palette.text : "#7f8a91");
      view.label.setAlpha(isNearest || status.available ? 0.96 : 0.7);
    }
  }

  private drawSummoningPlaceholder(centerX: number, centerY: number): void {
    this.placeholderText.setVisible(true);
    this.placeholderText.setPosition(centerX, centerY + 10);

    this.entityLayer.fillStyle(0x203038, 0.45);
    this.entityLayer.fillCircle(centerX, centerY, 84);
    this.entityLayer.lineStyle(3, 0x8dc8bf, 0.45);
    this.entityLayer.strokeCircle(centerX, centerY, 112);
    this.entityLayer.lineStyle(2, 0xf6dfab, 0.22);
    this.entityLayer.strokeEllipse(centerX, centerY + 76, 210, 52);
  }

  private drawPlayerEntity(x: number, y: number, time: number): void {
    const stride = Math.sin(time / 180) * 3;
    this.entityLayer.fillStyle(0xefe5cb, 0.95);
    this.entityLayer.fillCircle(x, y - 22, 12);
    this.entityLayer.fillStyle(0x5c7684, 0.96);
    this.entityLayer.fillTriangle(x - 18, y + 24, x + 18, y + 24, x, y - 10);
    this.entityLayer.lineStyle(4, 0xefe5cb, 0.9);
    this.entityLayer.beginPath();
    this.entityLayer.moveTo(x - 10, y + 22);
    this.entityLayer.lineTo(x - 6, y + 42 + stride);
    this.entityLayer.moveTo(x + 10, y + 22);
    this.entityLayer.lineTo(x + 6, y + 42 - stride);
    this.entityLayer.strokePath();
  }

  private drawHorseEntity(horse: HorseState, x: number, y: number, time: number): void {
    const palette = horsePalette(horse);
    const bob = Math.sin(time / 240) * 2.6;
    const stageScale =
      horse.stage === "glitch-foal" ? 0.62 : horse.stage === "forming-colt" ? 0.74 : 0.88;

    this.entityLayer.fillStyle(palette.glow, 0.2);
    this.entityLayer.fillCircle(x, y - 12, 42 * stageScale);

    if (horse.stats.divinity >= 8 || horse.stage === "heaven-gate") {
      this.entityLayer.lineStyle(3, palette.halo, 0.72);
      this.entityLayer.strokeEllipse(x, y - 62, 72 * stageScale, 18 * stageScale);
    }

    this.entityLayer.fillStyle(palette.body, 0.95);
    this.entityLayer.fillEllipse(x, y + bob, 82 * stageScale, 50 * stageScale);
    this.entityLayer.fillCircle(x + 28 * stageScale, y - 18 + bob, 19 * stageScale);
    this.entityLayer.fillTriangle(
      x + 34 * stageScale,
      y - 36 + bob,
      x + 46 * stageScale,
      y - 54 + bob,
      x + 24 * stageScale,
      y - 44 + bob,
    );

    this.entityLayer.lineStyle(5, palette.body, 0.94);
    for (const offset of [-18, 0, 18, 30]) {
      this.entityLayer.beginPath();
      this.entityLayer.moveTo(x + offset * stageScale, y + 18 + bob);
      this.entityLayer.lineTo(x + offset * stageScale, y + 56 + bob);
      this.entityLayer.strokePath();
    }

    this.entityLayer.lineStyle(3, palette.accent, 0.9);
    this.entityLayer.beginPath();
    this.entityLayer.moveTo(x - 18, y - 12 + bob);
    this.entityLayer.lineTo(x - 42, y - 42 + bob);
    this.entityLayer.lineTo(x - 24, y - 58 + bob);
    this.entityLayer.strokePath();

    if (horse.stats.glitch >= 6) {
      this.entityLayer.fillStyle(palette.glitch, 0.64);
      for (let index = 0; index < Math.floor(horse.stats.glitch / 2); index += 1) {
        this.entityLayer.fillRect(
          x + Phaser.Math.Between(-34, 32),
          y + Phaser.Math.Between(-34, 18),
          Phaser.Math.Between(6, 12),
          4,
        );
      }
    }
  }

  private updatePromptText(state: GameState): void {
    const nearest = this.getNearestLandmark(state);

    if (this.flashMessageUntil > this.time.now) {
      this.promptText.setText(this.flashMessage);
      this.hintText.setText("WASD / 方向键移动，E / 空格互动，点击地标自动前往。");
      return;
    }

    if (!nearest) {
      this.promptText.setText("圣域已经醒来。让接马者和马一起靠近一个地标。");
      this.hintText.setText("WASD / 方向键移动，E / 空格互动，点击地标自动前往。");
      return;
    }

    const status = getLandmarkStatus(state, nearest.landmark);

    if (nearest.distance <= 82) {
      this.promptText.setText(
        `靠近 ${nearest.landmark.label} · ${status.reason}`,
      );
    } else {
      this.promptText.setText(
        `最近地标：${nearest.landmark.label} · ${nearest.landmark.description}`,
      );
    }

    this.hintText.setText("WASD / 方向键移动，E / 空格互动，点击地标自动前往。");
  }
}

function drawPath(graphics: Phaser.GameObjects.Graphics, points: Array<[number, number]>): void {
  graphics.beginPath();
  graphics.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) {
    graphics.lineTo(x, y);
  }
  graphics.strokePath();
}

function drawLandmarkMark(
  graphics: Phaser.GameObjects.Graphics,
  landmark: MapLandmark,
  x: number,
  y: number,
  color: number,
): void {
  graphics.lineStyle(3, color, 0.95);

  if (landmark.kind === "trial") {
    graphics.strokeRect(x - 8, y - 8, 16, 16);
    graphics.beginPath();
    graphics.moveTo(x - 16, y + 12);
    graphics.lineTo(x + 16, y + 12);
    graphics.strokePath();
    return;
  }

  if (landmark.kind === "ending") {
    graphics.beginPath();
    graphics.moveTo(x - 10, y + 10);
    graphics.lineTo(x, y - 14);
    graphics.lineTo(x + 10, y + 10);
    graphics.strokePath();
    graphics.strokeCircle(x, y - 2, 15);
    return;
  }

  switch (landmark.actionId) {
    case "feed":
      graphics.strokeEllipse(x, y, 18, 12);
      graphics.beginPath();
      graphics.moveTo(x + 2, y - 9);
      graphics.lineTo(x + 12, y - 18);
      graphics.strokePath();
      break;
    case "train":
      graphics.strokeRect(x - 12, y - 9, 24, 18);
      graphics.beginPath();
      graphics.moveTo(x - 6, y + 12);
      graphics.lineTo(x + 10, y + 22);
      graphics.strokePath();
      break;
    case "pray":
      graphics.beginPath();
      graphics.moveTo(x, y - 16);
      graphics.lineTo(x + 8, y + 8);
      graphics.lineTo(x - 8, y + 8);
      graphics.lineTo(x, y - 16);
      graphics.strokePath();
      break;
    case "indulge":
      graphics.strokeCircle(x, y, 10);
      graphics.beginPath();
      graphics.moveTo(x - 18, y - 12);
      graphics.lineTo(x + 18, y + 12);
      graphics.strokePath();
      break;
    case "talk":
      graphics.strokeRoundedRect(x - 13, y - 10, 26, 18, 7);
      graphics.beginPath();
      graphics.moveTo(x - 4, y + 8);
      graphics.lineTo(x - 9, y + 16);
      graphics.strokePath();
      break;
    case "graze":
      graphics.beginPath();
      graphics.moveTo(x - 10, y + 10);
      graphics.lineTo(x - 4, y - 10);
      graphics.lineTo(x + 2, y + 10);
      graphics.lineTo(x + 8, y - 10);
      graphics.lineTo(x + 14, y + 10);
      graphics.strokePath();
      break;
  }
}

function landmarkPalette(kind: MapLandmark["kind"], active: boolean, highlighted: boolean) {
  if (kind === "ending") {
    return {
      body: active ? 0xe8d18f : 0x7f7a69,
      ring: active ? 0xf6edc5 : 0x7f7a69,
      glow: 0xf3dfab,
      mark: active ? 0x39250f : 0x202124,
      text: active ? "#f5e7b9" : "#7f8a91",
      scale: highlighted ? 1 : 0.9,
    };
  }

  if (kind === "trial") {
    return {
      body: active ? 0xd98772 : 0x72625e,
      ring: active ? 0xf3bcab : 0x72625e,
      glow: 0xe99d88,
      mark: active ? 0x351616 : 0x202124,
      text: active ? "#f2c9bf" : "#7f8a91",
      scale: highlighted ? 1 : 0.9,
    };
  }

  return {
    body: active ? 0x7eaeb0 : 0x58636a,
    ring: active ? 0xbde5df : 0x58636a,
    glow: 0x9ad7d0,
    mark: active ? 0x0d2325 : 0x202124,
    text: active ? "#d5f0ea" : "#7f8a91",
    scale: highlighted ? 1 : 0.9,
  };
}

function horsePalette(horse: HorseState) {
  switch (horse.auraTone) {
    case "gold":
      return {
        body: 0xdab364,
        accent: 0xf1df9c,
        glow: 0xf1deaa,
        glitch: 0xe8c274,
        halo: 0xf9efc5,
      };
    case "coral":
      return {
        body: 0xc87061,
        accent: 0xe4ab93,
        glow: 0xf1a98d,
        glitch: 0xf4b39d,
        halo: 0xf0c0b3,
      };
    case "teal":
      return {
        body: 0x6ea9a2,
        accent: 0xaee5d8,
        glow: 0x9ad4d0,
        glitch: 0xb8f4ec,
        halo: 0xb7ede4,
      };
    default:
      return {
        body: 0xc8d0d6,
        accent: 0xf4e5ba,
        glow: 0xdbe1e6,
        glitch: 0xc5e1df,
        halo: 0xf0f2f4,
      };
  }
}

function panelColor(horse: HorseState): string {
  switch (horse.auraTone) {
    case "gold":
      return "#3b2814";
    case "coral":
      return "#42211b";
    case "teal":
      return "#183231";
    default:
      return "#1d2830";
  }
}

function alphaHex(hex: string, alpha: number): string {
  const clamped = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${clamped}`;
}
