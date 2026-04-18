import "./styles.css";
import {
  createOracleSignature,
  requestOracleVoice,
} from "./ai/oracle";
import {
  buildPixelHorseAssembly,
  horsePartStyles,
} from "./game/assets/pixelHorseParts";
import {
  getLandmarkStatus,
  sanctuaryLandmarks,
} from "./game/map/landmarks";
import { ShenmaController } from "./game/simulation/controller";
import {
  achievements,
  stageDescriptions,
  strategyLabels,
  traitOptions,
} from "./game/simulation/content";
import type { HorseRecipe, TrialStrategy } from "./game/simulation/types";
import { createGame } from "./phaser/createGame";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("App root not found.");
}

const controller = new ShenmaController();

app.innerHTML = `
  <div class="app-shell">
    <header id="hero" class="hero"></header>
    <section class="board">
      <aside id="left-panel" class="panel left-panel"></aside>
      <main class="world-panel">
        <div class="world-frame">
          <div id="game-root" class="game-root"></div>
          <div id="world-overlay" class="world-overlay"></div>
        </div>
      </main>
      <aside id="right-panel" class="panel right-panel"></aside>
    </section>
    <section id="controls" class="controls"></section>
    <div id="modal-root"></div>
  </div>
`;

const hero = requiredElement("hero");
const leftPanel = requiredElement("left-panel");
const rightPanel = requiredElement("right-panel");
const controls = requiredElement("controls");
const modalRoot = requiredElement("modal-root");
const worldOverlay = requiredElement("world-overlay");
const gameRoot = requiredElement("game-root");
let lastOracleSignature = "";
let oracleRequestId = 0;

createGame(gameRoot, {
  getState: () => controller.getState(),
  onAction: (actionId) => controller.queueAction(actionId),
  onTrial: () => controller.runTrial(),
  onJudge: () => controller.judgeHorse(),
});
controller.subscribe(render);
render();

function render(): void {
  const state = controller.getState();
  const horse = state.horse;
  const unlockedAchievements = achievements.filter((entry) =>
    state.achievements.includes(entry.id),
  );
  const lockedAchievementCount = achievements.length - unlockedAchievements.length;
  const landmarkCards = sanctuaryLandmarks
    .map((landmark) => {
      const status = getLandmarkStatus(state, landmark);
      return `
        <article class="landmark-item ${status.available ? "available" : "locked"}">
          <strong>${escapeHtml(landmark.label)}</strong>
          <span>${escapeHtml(landmark.description)}</span>
          <em>${escapeHtml(status.reason)}</em>
        </article>
      `;
    })
    .join("");

  hero.innerHTML = `
    <div class="hero-copy">
      <p class="eyebrow">AI 共演 · 抽象育成 · 试炼 PVP</p>
      <h1>《神马？？？》</h1>
      <p class="hero-summary">
        先把它养成某种东西，再看它愿不愿意成神。
      </p>
    </div>
    <div class="hero-status">
      <span class="status-chip">${horse ? `第 ${state.day} 日` : "等待接马"}</span>
      <span class="status-chip">${horse ? horse.stageLabel : "未完成之马"}</span>
      <button class="secondary-button" data-reset-run>重开本轮</button>
    </div>
  `;

  leftPanel.innerHTML = horse
    ? renderHorseDossier()
    : renderSummoningDesk(state.recipeDraft);

  worldOverlay.innerHTML = `
    <div class="overlay-cluster">
      <div class="overlay-chip">
        <strong>当前阶段</strong>
        <span>${horse ? horse.stageLabel : "创马仪式"}</span>
      </div>
      <div class="overlay-chip">
        <strong>阶段说明</strong>
        <span>${horse ? stageDescriptions[horse.stage] : "把一匹未完成之马从天上接下来。"}</span>
      </div>
      <div class="overlay-chip">
        <strong>地图玩法</strong>
        <span>走到地标旁边互动，或直接点击地标自动前往。</span>
      </div>
      <div class="overlay-chip">
        <strong>操作</strong>
        <span>WASD / 方向键移动，E / 空格触发互动。</span>
      </div>
    </div>
  `;

  rightPanel.innerHTML = `
    <section class="voice-card">
      <p class="section-label">AI 马的当前发言</p>
      <blockquote>${escapeHtml(state.latestSpeech)}</blockquote>
      <p class="system-note">${escapeHtml(state.latestSystemNote)}</p>
    </section>
    <section class="journal-card">
      <p class="section-label">天马录</p>
      <div class="journal-list">
        ${state.logbook
          .map((entry) => `<p class="journal-entry">${escapeHtml(entry)}</p>`)
          .join("")}
      </div>
    </section>
    <section class="achievement-card">
      <p class="section-label">成就</p>
      <div class="achievement-summary">
        已解锁 ${unlockedAchievements.length} / ${achievements.length}
      </div>
      <div class="achievement-list">
        ${unlockedAchievements
          .map(
            (entry) => `
              <article class="achievement-item unlocked">
                <strong>${escapeHtml(entry.title)}</strong>
                <span>${escapeHtml(entry.description)}</span>
              </article>
            `,
          )
          .join("")}
        ${
          lockedAchievementCount > 0
            ? `<p class="achievement-locked">${lockedAchievementCount} 个成就仍隐藏在未来的培育里。</p>`
            : ""
        }
      </div>
    </section>
    ${state.latestTrial ? renderTrialReport() : ""}
  `;

  controls.innerHTML = horse
    ? `
        <div class="control-left">
          <section class="map-guide">
            <p class="section-label">圣域地图</p>
            <div class="landmark-list">
              ${landmarkCards}
            </div>
          </section>
        </div>
        <div class="control-right">
          <label class="strategy-label">
            赛前策略
            <select id="strategy-select" class="strategy-select">
              ${Object.entries(strategyLabels)
                .map(
                  ([value, label]) =>
                    `<option value="${value}" ${
                      value === state.strategy ? "selected" : ""
                    }>${escapeHtml(label)}</option>`,
                )
                .join("")}
            </select>
          </label>
          <div class="map-tip-card">
            <strong>现在不是纯文字推进了</strong>
            <span>培养、PVP 和结局入口都在地图里。接马者和马需要真的走过去。</span>
          </div>
          <div class="map-tip-card">
            <strong>推荐路线</strong>
            <span>先去水镜或围栏稳定早期成长，第 3 日后再走向试炼拱门。</span>
          </div>
        </div>
      `
    : `
        <div class="control-empty">
          完成左侧创马仪式后，中央圣域会变成可探索地图，培养入口会散落在各个地标上。
        </div>
      `;

  modalRoot.innerHTML = state.pendingEvent
    ? `
        <div class="modal-backdrop">
          <div class="event-modal">
            <p class="section-label">随机事件 · ${escapeHtml(state.pendingEvent.actionLabel)}</p>
            <h2>${escapeHtml(state.pendingEvent.definition.title)}</h2>
            <p class="event-description">${escapeHtml(
              state.pendingEvent.definition.description,
            )}</p>
            <div class="event-options">
              ${state.pendingEvent.definition.options
                .map(
                  (option) => `
                    <button class="event-option" data-event-option="${option.id}">
                      <strong>${escapeHtml(option.label)}</strong>
                      <span>${escapeHtml(option.summary)}</span>
                    </button>
                  `,
                )
                .join("")}
            </div>
          </div>
        </div>
      `
    : state.ending
      ? `
          <div class="modal-backdrop">
            <div class="ending-modal">
              <p class="section-label">终局判定</p>
              <h2>${escapeHtml(state.ending.title)}</h2>
              <blockquote>${escapeHtml(state.ending.monologue)}</blockquote>
              <p>${escapeHtml(state.ending.description)}</p>
              <div class="ending-actions">
                <button class="judgement-button" data-reset-run>再养一匹</button>
              </div>
            </div>
          </div>
        `
      : "";

  wireInteractions();
  syncOracleVoice(state);

  function renderSummoningDesk(recipe: HorseRecipe): string {
    return `
      <section class="summoning-card">
        <p class="section-label">创马仪式</p>
        <label class="field">
          <span>名字</span>
          <input id="horse-name" value="${escapeAttribute(recipe.name)}" />
        </label>
        ${renderSelect("headId", "头部原型", traitOptions.heads, recipe.headId)}
        ${renderSelect("bodyId", "躯体材质", traitOptions.bodies, recipe.bodyId)}
        ${renderSelect("hoofId", "蹄印风格", traitOptions.hooves, recipe.hoofId)}
        ${renderSelect("maneId", "鬃毛逻辑", traitOptions.manes, recipe.maneId)}
        ${renderSelect("blessingId", "初始祝福", traitOptions.blessings, recipe.blessingId)}
        ${renderSelect("flawId", "初始缺陷", traitOptions.flaws, recipe.flawId)}
        ${renderSelect("speechId", "口癖模板", traitOptions.speeches, recipe.speechId)}
        <label class="field">
          <span>召唤描述</span>
          <textarea id="invocation">${escapeHtml(recipe.invocation)}</textarea>
        </label>
        <div class="insight-stack">
          ${state.promptInsights
            .map(
              (insight) => `
                <article class="insight-card">
                  <strong>${escapeHtml(insight.title)}</strong>
                  <span>${escapeHtml(insight.note)}</span>
                </article>
              `,
            )
            .join("")}
        </div>
        <button class="primary-button" data-summon>接住天降幼马</button>
      </section>
    `;
  }

  function renderHorseDossier(): string {
    if (!horse) {
      return "";
    }

    const assembly = buildPixelHorseAssembly(horse);

    return `
      <section class="dossier-card">
        <p class="section-label">马厩档案</p>
        <h2>${escapeHtml(horse.name)}</h2>
        <p class="dossier-subtitle">${escapeHtml(horse.title)}</p>
        <div class="personality-row">
          ${horse.personalities
            .map((entry) => `<span class="tag-chip">${escapeHtml(entry)}</span>`)
            .join("")}
        </div>
        <div class="stat-list">
          ${renderStat("能力", horse.stats.ability)}
          ${renderStat("服从", horse.stats.obedience)}
          ${renderStat("自我意识", horse.stats.selfAwareness)}
          ${renderStat("神性", horse.stats.divinity)}
          ${renderStat("乱码", horse.stats.glitch)}
          ${renderStat("表述", horse.stats.expression)}
        </div>
        <section class="memory-block">
          <p class="section-label">最近记忆</p>
          ${horse.memories
            .slice(0, 4)
            .map(
              (memory) => `
                <article class="memory-item">
                  <strong>${escapeHtml(memory.title)}</strong>
                  <span>${escapeHtml(memory.summary)}</span>
                </article>
              `,
            )
            .join("")}
        </section>
        <section class="assembly-block">
          <p class="section-label">像素拼装谱</p>
          <p class="assembly-note">
            当前主导风格：
            ${assembly.dominantStyles
              .map((style) => escapeHtml(horsePartStyles[style].label))
              .join(" / ")}
          </p>
          <div class="assembly-grid">
            ${assembly.parts
              .map(
                (part) => `
                  <article class="assembly-item">
                    <div class="assembly-topline">
                      <strong>${escapeHtml(part.slotLabel)}</strong>
                      <span class="style-chip style-${part.style}">${escapeHtml(part.styleLabel)}</span>
                    </div>
                    <b>${escapeHtml(part.variantLabel)}</b>
                    <span>${escapeHtml(part.summary)}</span>
                  </article>
                `,
              )
              .join("")}
          </div>
          ${
            assembly.notes.length > 0
              ? `
                <div class="assembly-notes">
                  ${assembly.notes
                    .map((note) => `<p class="assembly-note">${escapeHtml(note)}</p>`)
                    .join("")}
                </div>
              `
              : ""
          }
        </section>
      </section>
    `;
  }

  function renderTrialReport(): string {
    if (!state.latestTrial) {
      return "";
    }

    return `
      <section class="trial-card">
        <p class="section-label">最近试炼</p>
        <h3>${escapeHtml(state.latestTrial.title)}</h3>
        <p class="trial-summary">${escapeHtml(state.latestTrial.commentary)}</p>
        <div class="trial-score">
          <span>我方 ${state.latestTrial.horseTotal}</span>
          <span>对手 ${state.latestTrial.rivalTotal}</span>
        </div>
        <div class="trial-rounds">
          ${state.latestTrial.rounds
            .map(
              (round) => `
                <article class="round-item">
                  <strong>R${round.round}</strong>
                  <span>${escapeHtml(round.horseMove)} vs ${escapeHtml(round.rivalMove)}</span>
                </article>
              `,
            )
            .join("")}
        </div>
      </section>
    `;
  }
}

function syncOracleVoice(state: ReturnType<typeof controller.getState>): void {
  if (!state.horse) {
    lastOracleSignature = "empty";
    return;
  }

  if (state.pendingEvent) {
    return;
  }

  const signature = createOracleSignature(state);

  if (signature === lastOracleSignature) {
    return;
  }

  lastOracleSignature = signature;
  oracleRequestId += 1;
  const requestId = oracleRequestId;

  requestOracleVoice(state)
    .then((result) => {
      if (!result) {
        return;
      }

      if (requestId !== oracleRequestId) {
        return;
      }

      if (createOracleSignature(controller.getState()) !== signature) {
        return;
      }

      controller.overrideLatestVoice(result.speech, result.note);
    })
    .catch(() => {
      lastOracleSignature = signature;
    });
}

function renderSelect(
  key: keyof HorseRecipe,
  label: string,
  options: Array<{ id: string; label: string; description: string }>,
  value: string,
): string {
  return `
    <label class="field">
      <span>${escapeHtml(label)}</span>
      <select data-draft-key="${key}">
        ${options
          .map(
            (option) => `
              <option value="${option.id}" ${option.id === value ? "selected" : ""}>
                ${escapeHtml(option.label)} · ${escapeHtml(option.description)}
              </option>
            `,
          )
          .join("")}
      </select>
    </label>
  `;
}

function renderStat(label: string, value: number): string {
  return `
    <div class="stat-row">
      <span>${escapeHtml(label)}</span>
      <div class="stat-bar">
        <i style="width: ${(value / 12) * 100}%"></i>
      </div>
      <strong>${value}</strong>
    </div>
  `;
}

function wireInteractions(): void {
  document.querySelectorAll<HTMLSelectElement>("[data-draft-key]").forEach((select) => {
    select.onchange = () => {
      controller.updateDraft(select.dataset.draftKey as keyof HorseRecipe, select.value);
    };
  });

  const horseName = document.querySelector<HTMLInputElement>("#horse-name");
  if (horseName) {
    horseName.oninput = () => controller.updateDraft("name", horseName.value);
  }

  const invocation = document.querySelector<HTMLTextAreaElement>("#invocation");
  if (invocation) {
    invocation.oninput = () => controller.updateDraft("invocation", invocation.value);
  }

  document.querySelector<HTMLElement>("[data-summon]")?.addEventListener("click", () => {
    controller.summonHorse();
  });

  document.querySelectorAll<HTMLElement>("[data-event-option]").forEach((button) => {
    button.addEventListener("click", () => {
      controller.resolveEvent(button.dataset.eventOption ?? "");
    });
  });

  document.querySelectorAll("[data-reset-run]").forEach((button) => {
    button.addEventListener("click", () => controller.resetRun());
  });

  const strategySelect = document.querySelector<HTMLSelectElement>("#strategy-select");
  if (strategySelect) {
    strategySelect.onchange = () => {
      controller.setStrategy(strategySelect.value as TrialStrategy);
    };
  }
}

function requiredElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing element: ${id}`);
  }

  return element;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttribute(value: string): string {
  return escapeHtml(value).replaceAll("'", "&#39;");
}
