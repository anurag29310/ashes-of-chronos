import { CHARACTERS, MEMORY_LOGS } from '../story/characters';
import { ENDINGS, STORY_ACTS, type EndingDefinition } from '../story/chapters';
import { META_UPGRADES, SYNAPSE_BOONS } from '../story/upgrades';
import type { InputManager } from '../game/InputManager';
import type { SaveManager } from '../game/SaveManager';
import type { SoundEngine } from '../audio/SoundEngine';
import type {
  ActiveCombatHudSnapshot,
  AlignmentChoiceType,
  CharacterId,
  DialogueLine,
  GraphicsQuality,
  MoralDilemma,
  ScreenState,
  SynapseBoon,
} from '../types/game';

export interface UIActions {
  onStartStoryAct: (actIndex: number, freshCampaign: boolean) => void;
  onStartEndless: () => void;
  onSelectBoon: (boon: SynapseBoon) => void;
  onSelectDilemma: (dilemma: MoralDilemma, choice: AlignmentChoiceType) => void;
  onResumeCombat: () => void;
  onQuitToTitle: () => void;
  onRetryAct: () => void;
  onSettingsChanged: () => void;
}

export class UIManager {
  private screen: ScreenState = 'title';
  private cutsceneLines: DialogueLine[] = [];
  private cutsceneIndex = 0;
  private cutsceneTypedChars = 0;
  private cutsceneTimer: number | null = null;
  private onCutsceneDone: (() => void) | null = null;

  private activeDilemma: MoralDilemma | null = null;
  private draftedBoons: SynapseBoon[] = [];
  private activeEnding: EndingDefinition | null = null;

  // Live HUD DOM cache for 60fps zero-layout-thrash updates
  private hudEls: {
    hpFill?: HTMLElement | null;
    hpText?: HTMLElement | null;
    odFill?: HTMLElement | null;
    odText?: HTMLElement | null;
    dashPips?: HTMLElement | null;
    styleRank?: HTMLElement | null;
    comboText?: HTMLElement | null;
    shardsText?: HTMLElement | null;
    waveLabel?: HTMLElement | null;
    chronoBanner?: HTMLElement | null;
    bossWrap?: HTMLElement | null;
    bossName?: HTMLElement | null;
    bossPortrait?: HTMLImageElement | null;
    bossPhase?: HTMLElement | null;
    bossHpFill?: HTMLElement | null;
    ultBtn?: HTMLElement | null;
    parryBtn?: HTMLElement | null;
    dashBtn?: HTMLElement | null;
    barkBox?: HTMLElement | null;
    floatingLayer?: HTMLElement | null;
  } = {};

  private barkTimeout: number | null = null;
  private deferredInstallPrompt: Event | null = null;

  constructor(
    private root: HTMLElement,
    private flashOverlay: HTMLElement,
    private saveManager: SaveManager,
    private sound: SoundEngine,
    private input: InputManager,
    private actions: UIActions
  ) {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
      if (this.screen === 'title') this.renderTitle();
    });

    window.addEventListener('keydown', (e) => {
      if (this.screen === 'cutscene' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.advanceCutscene();
      }
    });
  }

  public getScreen(): ScreenState {
    return this.screen;
  }

  public flashScreen(colorCss: string, durationMs: number): void {
    this.flashOverlay.style.background = colorCss;
    this.flashOverlay.style.opacity = '1';
    window.setTimeout(() => {
      this.flashOverlay.style.opacity = '0';
    }, durationMs);
  }

  public renderTitle(): void {
    this.clearCutsceneTimer();
    this.screen = 'title';
    const save = this.saveManager.get();
    const actNum = Math.min(STORY_ACTS.length, save.currentActIndex + 1);
    const hasProgress = save.currentActIndex > 0 || save.highestActCleared > 0;

    this.root.innerHTML = `
      <div class="screen title-screen">
        <div class="title-hero-bg" style="background-image: url('./assets/art/hero-banner.webp')"></div>
        <div class="title-vignette"></div>

        <header class="title-topbar">
          <div class="brand-chip">
            <img src="./assets/art/app-icon.webp" alt="Ashes of Chronos" class="brand-chip-icon" />
            <span>NEO-KASHI // 2149 AD</span>
          </div>
          <div class="topbar-pills">
            <span class="shard-pill" title="Mnemosyne Shards">💎 ${save.shards} SHARDS</span>
            <button class="icon-btn" id="btn-fullscreen" title="Toggle Fullscreen">⛶</button>
            <button class="icon-btn" id="btn-open-settings" title="Settings">⚙️</button>
          </div>
        </header>

        <main class="title-center">
          <div class="eyebrow-tag">CHRONO-ACTION CYBERPUNK RPG</div>
          <h1 class="game-logo">ASHES OF <span>CHRONOS</span></h1>
          <p class="game-subtitle">THE LAST MNEMONIST</p>
          <p class="hero-hook">
            “Every memory you burn makes your blade unstoppable—and erases another piece of who she was to you.”
          </p>

          <div class="title-cta-stack">
            <button class="btn-primary btn-glow" id="btn-play-continue">
              <span class="btn-main-label">${
                save.currentActIndex > 0 ? `CONTINUE CHRONICLE — ACT ${actNum}` : 'BEGIN STORY CHRONICLE'
              }</span>
              <span class="btn-sub-label">${STORY_ACTS[Math.min(2, save.currentActIndex)].title}</span>
            </button>

            <div class="title-secondary-row">
              <button class="btn-secondary" id="btn-safehouse">
                🔧 NEON LOTUS CLINIC
              </button>
              <button class="btn-secondary" id="btn-endless">
                🌀 ABYSSAL ENDLESS${save.bestEndlessWave > 0 ? ` (BEST: F${save.bestEndlessWave})` : ''}
              </button>
              <button class="btn-secondary" id="btn-codex">
                📜 MEMORY CODEX (${save.unlockedLogs.length}/${MEMORY_LOGS.length})
              </button>
            </div>

            ${
              hasProgress
                ? `<button class="btn-ghost-sm" id="btn-new-campaign">↻ Start Fresh Story Alignment Run (Keeps Cyberware & Codex)</button>`
                : ''
            }
            ${
              this.deferredInstallPrompt
                ? `<button class="btn-install-pwa" id="btn-install-pwa">📲 INSTALL NATIVE ANDROID APP</button>`
                : ''
            }
          </div>
        </main>

        <footer class="title-footer">
          <span>ANDROID TOUCH JOYSTICK + KEYBOARD/MOUSE READY</span>
          <span>ENDINGS UNLOCKED: ${save.unlockedEndings.length} / 3</span>
        </footer>

        <div id="settings-modal-slot"></div>
      </div>
    `;

    this.root.querySelector('#btn-play-continue')?.addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.actions.onStartStoryAct(save.currentActIndex, false);
    });

    this.root.querySelector('#btn-new-campaign')?.addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.actions.onStartStoryAct(0, true);
    });

    this.root.querySelector('#btn-safehouse')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.renderSafehouse();
    });

    this.root.querySelector('#btn-endless')?.addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.actions.onStartEndless();
    });

    this.root.querySelector('#btn-codex')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.renderCodex();
    });

    this.root.querySelector('#btn-fullscreen')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.toggleFullscreen();
    });

    this.root.querySelector('#btn-open-settings')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.openSettingsModal();
    });

    this.root.querySelector('#btn-install-pwa')?.addEventListener('click', async () => {
      const promptEvent = this.deferredInstallPrompt as unknown as { prompt: () => Promise<void> };
      if (promptEvent?.prompt) {
        await promptEvent.prompt();
        this.deferredInstallPrompt = null;
        this.renderTitle();
      }
    });
  }

  public renderSafehouse(): void {
    this.screen = 'safehouse';
    const save = this.saveManager.get();
    const quips = [
      '“Hold still, Kael. Your neural seams are still sparking from the last Choir patrol.”',
      '“Bring me raw Mnemosyne Shards and I’ll wire your reflexes fast enough to outrun orbital light.”',
      '“That ghost inside your katana keeps humming lullabies on my clinic oscilloscope. Tell her I charge rent.”',
    ];
    const quip = quips[(save.totalKills + save.shards) % quips.length];

    const alignmentLabel =
      save.humanityScore > 0
        ? `HUMANITY RESONANCE (+${save.humanityScore})`
        : save.humanityScore < 0
        ? `CRIMSON OBLIVION (${save.humanityScore})`
        : 'TWILIGHT EQUILIBRIUM (0)';

    this.root.innerHTML = `
      <div class="screen overlay-screen">
        <div class="panel-container wide-panel">
          <div class="panel-header">
            <div>
              <div class="eyebrow-tag">SUB-LEVEL 44 // UNDERCITY SAFE-HOUSE</div>
              <h2>THE NEON LOTUS CLINIC</h2>
            </div>
            <div class="header-right-group">
              <span class="alignment-pill">${alignmentLabel}</span>
              <span class="shard-pill">💎 ${save.shards} SHARDS</span>
              <button class="btn-ghost" id="btn-clinic-back">← BACK</button>
            </div>
          </div>

          <div class="clinic-layout">
            <aside class="mira-card">
              <img src="${CHARACTERS.mira.portrait}" alt="Mira-9" class="mira-portrait" />
              <div class="mira-meta">
                <h3>MIRA-9</h3>
                <span class="char-role">${CHARACTERS.mira.title}</span>
                <p class="mira-quip">${quip}</p>
              </div>
              <button class="btn-primary full-width" id="btn-clinic-deploy">
                ⚔️ DEPLOY TO ACT ${Math.min(3, save.currentActIndex + 1)}
              </button>
            </aside>

            <section class="upgrades-grid">
              ${META_UPGRADES.map((u) => {
                const lvl = save.metaLevels[u.id] ?? 0;
                const maxed = lvl >= u.maxLevel;
                const cost = this.saveManager.getUpgradeCost(u.id);
                const canAfford = !maxed && save.shards >= cost;
                return `
                  <div class="upgrade-card ${maxed ? 'maxed' : ''}">
                    <div class="upgrade-icon">${u.iconGlyph}</div>
                    <div class="upgrade-info">
                      <div class="upgrade-title-row">
                        <h4>${u.name}</h4>
                        <span class="lvl-badge">LVL ${lvl}/${u.maxLevel}</span>
                      </div>
                      <p>${u.description}</p>
                      <div class="upgrade-stat-current">${u.statLabel(lvl)}</div>
                    </div>
                    <button
                      class="btn-buy ${canAfford ? 'affordable' : ''}"
                      data-upgrade-id="${u.id}"
                      ${!canAfford ? 'disabled' : ''}
                    >
                      ${maxed ? 'MAXED' : `💎 ${cost}`}
                    </button>
                  </div>
                `;
              }).join('')}
            </section>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-clinic-back')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.renderTitle();
    });

    this.root.querySelector('#btn-clinic-deploy')?.addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.actions.onStartStoryAct(save.currentActIndex, false);
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-upgrade-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.upgradeId!;
        if (this.saveManager.purchaseMetaUpgrade(id)) {
          this.sound.playParry(true);
          this.renderSafehouse();
        }
      });
    });
  }

  public renderCodex(): void {
    this.screen = 'codex';
    const save = this.saveManager.get();

    this.root.innerHTML = `
      <div class="screen overlay-screen">
        <div class="panel-container wide-panel scrollable-panel">
          <div class="panel-header">
            <div>
              <div class="eyebrow-tag">ENCRYPTED NEURAL ARCHIVES</div>
              <h2>DRAMATIS PERSONAE & MEMORY SHARDS</h2>
            </div>
            <button class="btn-ghost" id="btn-codex-back">← BACK</button>
          </div>

          <h3 class="section-heading">CHARACTER DOSSIERS</h3>
          <div class="codex-char-grid">
            ${Object.values(CHARACTERS)
              .map((c) => {
                const secretUnlocked =
                  c.secretBio && save.highestActCleared >= (c.unlockSecretAtAct ?? 99);
                return `
                  <div class="codex-char-card" style="--char-accent: ${c.accentColor}">
                    <img src="${c.portrait}" alt="${c.name}" />
                    <div class="codex-char-body">
                      <h4>${c.name}</h4>
                      <span class="char-role">${c.title}</span>
                      <p>${c.bio}</p>
                      ${
                        secretUnlocked
                          ? `<div class="secret-truth-box">${c.secretBio}</div>`
                          : `<div class="secret-locked">🔒 Clear Act ${c.unlockSecretAtAct} to decrypt classified truth</div>`
                      }
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>

          <h3 class="section-heading">RECOVERED MNEMOSYNE LOGS (${save.unlockedLogs.length}/${MEMORY_LOGS.length})</h3>
          <div class="codex-logs-grid">
            ${MEMORY_LOGS.map((log) => {
              const unlocked = save.unlockedLogs.includes(log.id);
              return `
                <div class="log-card ${unlocked ? 'unlocked' : 'locked'}">
                  <div class="log-meta">${log.number} // ${unlocked ? log.author : 'ENCRYPTED SIGNAL'}</div>
                  <h4>${unlocked ? log.title : '██████████████'}</h4>
                  <p>${unlocked ? log.content : `🔒 ${log.unlockHint}`}</p>
                </div>
              `;
            }).join('')}
          </div>

          <h3 class="section-heading">CHRONICLE ENDINGS (${save.unlockedEndings.length}/3)</h3>
          <div class="endings-strip">
            ${Object.values(ENDINGS)
              .map((end) => {
                const hasIt = save.unlockedEndings.includes(end.id);
                return `
                  <div class="ending-chip ${hasIt ? 'unlocked' : ''}" style="--end-col: ${end.badgeColor}">
                    <strong>${hasIt ? end.title : 'LOCKED ENDING'}</strong>
                    <span>${hasIt ? end.subtitle : end.conditionSummary}</span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-codex-back')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.renderTitle();
    });
  }

  public playCutscene(locationBanner: string, lines: DialogueLine[], onComplete: () => void): void {
    this.clearCutsceneTimer();
    this.screen = 'cutscene';
    this.cutsceneLines = lines;
    this.cutsceneIndex = 0;
    this.onCutsceneDone = onComplete;

    this.root.innerHTML = `
      <div class="screen cutscene-screen" id="cutscene-tap-area">
        <div class="cutscene-topbar">
          <div class="location-badge">📍 ${locationBanner}</div>
          <button class="btn-ghost-sm" id="btn-skip-cutscene">SKIP SCENE ⏭</button>
        </div>

        <div class="vn-stage">
          <div class="vn-panel" id="vn-panel">
            <div class="vn-portrait-frame" id="vn-portrait-frame">
              <img id="vn-portrait" src="" alt="Speaker" />
            </div>
            <div class="vn-dialogue-content">
              <div class="vn-speaker-row">
                <span class="vn-speaker-name" id="vn-speaker-name"></span>
                <span class="vn-speaker-title" id="vn-speaker-title"></span>
              </div>
              <p class="vn-text" id="vn-text"></p>
              <div class="vn-prompt">TAP / SPACE TO CONTINUE ▸</div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-skip-cutscene')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.sound.playUiClick();
      this.finishCutscene();
    });

    this.root.querySelector('#cutscene-tap-area')?.addEventListener('click', () => {
      this.advanceCutscene();
    });

    this.renderCurrentCutsceneLine();
  }

  private renderCurrentCutsceneLine(): void {
    this.clearCutsceneTimer();
    const line = this.cutsceneLines[this.cutsceneIndex];
    if (!line) {
      this.finishCutscene();
      return;
    }

    const profile = CHARACTERS[line.speaker];
    const panel = this.root.querySelector<HTMLElement>('#vn-panel');
    const portrait = this.root.querySelector<HTMLImageElement>('#vn-portrait');
    const nameEl = this.root.querySelector<HTMLElement>('#vn-speaker-name');
    const titleEl = this.root.querySelector<HTMLElement>('#vn-speaker-title');
    const textEl = this.root.querySelector<HTMLElement>('#vn-text');

    if (!panel || !portrait || !nameEl || !titleEl || !textEl) return;

    panel.style.setProperty('--speaker-color', profile.accentColor);
    panel.classList.toggle('glitch-pulse', !!line.glitchEffect);
    portrait.src = profile.portrait;
    portrait.alt = profile.name;
    nameEl.textContent = profile.name;
    nameEl.style.color = profile.accentColor;
    titleEl.textContent = profile.title;

    if (line.cameraPulse) {
      this.flashScreen('rgba(0, 240, 255, 0.16)', 180);
    }

    this.cutsceneTypedChars = 0;
    textEl.textContent = '';

    this.cutsceneTimer = window.setInterval(() => {
      this.cutsceneTypedChars += 2;
      if (this.cutsceneTypedChars >= line.text.length) {
        textEl.textContent = line.text;
        this.clearCutsceneTimer();
      } else {
        textEl.textContent = line.text.slice(0, this.cutsceneTypedChars);
        if (this.cutsceneTypedChars % 6 === 0) {
          this.sound.playVoiceBlip(line.speaker);
        }
      }
    }, 22);
  }

  private advanceCutscene(): void {
    const line = this.cutsceneLines[this.cutsceneIndex];
    if (!line) return;
    const textEl = this.root.querySelector<HTMLElement>('#vn-text');
    if (this.cutsceneTimer !== null && textEl) {
      // Finish typing current line immediately
      this.clearCutsceneTimer();
      textEl.textContent = line.text;
      return;
    }
    this.sound.playUiClick();
    this.cutsceneIndex++;
    if (this.cutsceneIndex >= this.cutsceneLines.length) {
      this.finishCutscene();
    } else {
      this.renderCurrentCutsceneLine();
    }
  }

  private finishCutscene(): void {
    this.clearCutsceneTimer();
    const cb = this.onCutsceneDone;
    this.onCutsceneDone = null;
    cb?.();
  }

  private clearCutsceneTimer(): void {
    if (this.cutsceneTimer !== null) {
      clearInterval(this.cutsceneTimer);
      this.cutsceneTimer = null;
    }
  }

  public mountCombatHud(): void {
    this.screen = 'playing';
    this.root.innerHTML = `
      <div class="combat-hud">
        <div class="floating-damage-layer" id="floating-damage-layer"></div>

        <!-- TOP HUD BAR -->
        <div class="hud-top-row">
          <div class="player-status-cluster">
            <img src="${CHARACTERS.kaelen.portrait}" alt="Kaelen" class="hud-avatar" />
            <div class="bars-stack">
              <div class="bar-track hp-track">
                <div class="bar-fill hp-fill" id="hud-hp-fill"></div>
                <span class="bar-label" id="hud-hp-text">125 / 125</span>
              </div>
              <div class="bar-track od-track">
                <div class="bar-fill od-fill" id="hud-od-fill"></div>
                <span class="bar-label" id="hud-od-text">EIDOLON OVERDRIVE 35%</span>
              </div>
              <div class="dash-pips-row" id="hud-dash-pips"></div>
            </div>
          </div>

          <!-- CENTER WAVE / BOSS BAR -->
          <div class="hud-center-cluster">
            <div class="wave-pill" id="hud-wave-label">SECTOR 1-1</div>
            <div class="boss-hud-box hidden" id="hud-boss-wrap">
              <img id="hud-boss-portrait" src="" alt="Boss" class="boss-mini-portrait" />
              <div class="boss-bar-col">
                <div class="boss-title-row">
                  <strong id="hud-boss-name">BOSS</strong>
                  <span class="boss-phase-tag" id="hud-boss-phase">PHASE I</span>
                </div>
                <div class="bar-track boss-hp-track">
                  <div class="bar-fill boss-hp-fill" id="hud-boss-hp-fill"></div>
                </div>
              </div>
            </div>
            <div class="chrono-active-banner hidden" id="hud-chrono-banner">
              ⏳ CHRONO-BREACH // TIME DILATED
            </div>
          </div>

          <!-- RIGHT STYLE METER + PAUSE -->
          <div class="hud-right-cluster">
            <div class="style-badge-box">
              <div class="style-rank-letter" id="hud-style-rank">D</div>
              <div class="style-sub">
                <span id="hud-combo-text">0 HIT</span>
                <span id="hud-shards-text">💎 0</span>
              </div>
            </div>
            <button class="icon-btn pause-btn" id="btn-hud-pause" title="Pause (Esc)">⏸</button>
          </div>
        </div>

        <!-- LIVE STORY RADIO BARK -->
        <div class="combat-bark-toast hidden" id="hud-bark-box"></div>

        <!-- ERGONOMIC ANDROID DUAL-THUMB TOUCH + ACTION CONTROLS -->
        <div class="touch-controls-layer">
          <div class="joystick-zone" id="joy-zone">
            <div class="joystick-base" id="joy-base">
              <div class="joystick-stick" id="joy-stick"></div>
            </div>
            <div class="joystick-hint">MOVE</div>
          </div>

          <div class="action-buttons-cluster">
            <button class="act-btn act-ult" id="btn-act-ult" title="Eidolon Overdrive (Q)">
              <span class="act-glyph">🌌</span>
              <span class="act-name">SEVER</span>
              <kbd>Q</kbd>
            </button>
            <button class="act-btn act-parry" id="btn-act-parry" title="Aether Parry / Reflect (K / RMB)">
              <span class="act-glyph">🛡️</span>
              <span class="act-name">PARRY</span>
              <kbd>K</kbd>
            </button>
            <button class="act-btn act-dash" id="btn-act-dash" title="Chrono-Dash (Space)">
              <span class="act-glyph">⚡</span>
              <span class="act-name">DASH</span>
              <kbd>SPC</kbd>
            </button>
            <button class="act-btn act-slash" id="btn-act-slash" title="Katana Combo (J / LMB)">
              <span class="act-glyph">⚔️</span>
              <span class="act-name">SLASH</span>
              <kbd>J</kbd>
            </button>
          </div>
        </div>
      </div>
    `;

    const q = <T extends HTMLElement = HTMLElement>(sel: string) => this.root.querySelector<T>(sel);
    this.hudEls = {
      hpFill: q('#hud-hp-fill'),
      hpText: q('#hud-hp-text'),
      odFill: q('#hud-od-fill'),
      odText: q('#hud-od-text'),
      dashPips: q('#hud-dash-pips'),
      styleRank: q('#hud-style-rank'),
      comboText: q('#hud-combo-text'),
      shardsText: q('#hud-shards-text'),
      waveLabel: q('#hud-wave-label'),
      chronoBanner: q('#hud-chrono-banner'),
      bossWrap: q('#hud-boss-wrap'),
      bossName: q('#hud-boss-name'),
      bossPortrait: q<HTMLImageElement>('#hud-boss-portrait'),
      bossPhase: q('#hud-boss-phase'),
      bossHpFill: q('#hud-boss-hp-fill'),
      ultBtn: q('#btn-act-ult'),
      parryBtn: q('#btn-act-parry'),
      dashBtn: q('#btn-act-dash'),
      barkBox: q('#hud-bark-box'),
      floatingLayer: q('#floating-damage-layer'),
    };

    this.input.bindTouchElements(q('#joy-zone'), q('#joy-base'), q('#joy-stick'), {
      slash: q('#btn-act-slash'),
      dash: q('#btn-act-dash'),
      parry: q('#btn-act-parry'),
      ultimate: q('#btn-act-ult'),
    });

    this.root.querySelector('#btn-hud-pause')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.input.triggerExternalAction('pause');
    });
  }

  public updateCombatHud(snap: ActiveCombatHudSnapshot): void {
    if (this.screen !== 'playing') return;

    const hpPct = Math.max(0, Math.min(100, (snap.hp / Math.max(1, snap.maxHp)) * 100));
    if (this.hudEls.hpFill) this.hudEls.hpFill.style.width = `${hpPct}%`;
    if (this.hudEls.hpText) this.hudEls.hpText.textContent = `HP ${snap.hp} / ${snap.maxHp}`;

    if (this.hudEls.odFill) {
      this.hudEls.odFill.style.width = `${snap.overdrive}%`;
      this.hudEls.odFill.classList.toggle('ready', snap.overdrive >= 100);
    }
    if (this.hudEls.odText) {
      this.hudEls.odText.textContent =
        snap.overdrive >= 100 ? '⚡ OVERDRIVE READY [Q / TAP SEVER]' : `OVERDRIVE ${snap.overdrive}%`;
    }

    if (this.hudEls.dashPips) {
      let html = '';
      for (let i = 0; i < snap.maxDashCharges; i++) {
        const filled = i < snap.dashCharges;
        html += `<span class="dash-pip ${filled ? 'filled' : ''}"></span>`;
      }
      if (this.hudEls.dashPips.innerHTML !== html) {
        this.hudEls.dashPips.innerHTML = html;
      }
    }

    if (this.hudEls.styleRank) {
      this.hudEls.styleRank.textContent = snap.styleRank;
      this.hudEls.styleRank.dataset.rank = snap.styleRank;
    }
    if (this.hudEls.comboText) {
      this.hudEls.comboText.textContent = snap.comboCount > 1 ? `${snap.comboCount} HIT COMBO` : 'READY';
    }
    if (this.hudEls.shardsText) {
      this.hudEls.shardsText.textContent = `💎 +${snap.shardsEarned}`;
    }
    if (this.hudEls.waveLabel) {
      this.hudEls.waveLabel.textContent = snap.waveTitle;
    }
    if (this.hudEls.chronoBanner) {
      this.hudEls.chronoBanner.classList.toggle('hidden', !snap.chronoActive);
    }

    if (this.hudEls.ultBtn) {
      this.hudEls.ultBtn.classList.toggle('ult-ready', snap.overdrive >= 100);
    }

    if (this.hudEls.bossWrap) {
      if (snap.boss) {
        this.hudEls.bossWrap.classList.remove('hidden');
        if (this.hudEls.bossName) this.hudEls.bossName.textContent = snap.boss.name;
        if (this.hudEls.bossPortrait && !this.hudEls.bossPortrait.src.endsWith(snap.boss.portrait.slice(2))) {
          this.hudEls.bossPortrait.src = snap.boss.portrait;
        }
        if (this.hudEls.bossPhase) {
          this.hudEls.bossPhase.textContent = snap.boss.phase === 2 ? '🔥 PHASE II' : 'PHASE I';
        }
        if (this.hudEls.bossHpFill) {
          const bPct = Math.max(0, Math.min(100, (snap.boss.hp / Math.max(1, snap.boss.maxHp)) * 100));
          this.hudEls.bossHpFill.style.width = `${bPct}%`;
        }
      } else {
        this.hudEls.bossWrap.classList.add('hidden');
      }
    }
  }

  public showBark(speaker: CharacterId, text: string): void {
    const box = this.hudEls.barkBox;
    if (!box) return;
    const profile = CHARACTERS[speaker];
    box.innerHTML = `
      <img src="${profile.portrait}" alt="${profile.name}" />
      <div class="bark-copy">
        <strong style="color:${profile.accentColor}">${profile.name}</strong>
        <p>${text}</p>
      </div>
    `;
    box.classList.remove('hidden');
    this.sound.playVoiceBlip(speaker);

    if (this.barkTimeout !== null) clearTimeout(this.barkTimeout);
    this.barkTimeout = window.setTimeout(() => {
      box.classList.add('hidden');
    }, 4600);
  }

  public spawnFloatingText(
    x: number,
    y: number,
    text: string,
    style: 'normal' | 'crit' | 'parry' | 'heal' | 'chrono'
  ): void {
    const layer = this.hudEls.floatingLayer;
    if (!layer) return;
    const el = document.createElement('div');
    el.className = `float-dmg float-${style}`;
    el.textContent = text;
    const jitterX = (Math.random() - 0.5) * 26;
    el.style.left = `${Math.max(30, Math.min(window.innerWidth - 60, x + jitterX))}px`;
    el.style.top = `${Math.max(40, Math.min(window.innerHeight - 60, y))}px`;
    layer.appendChild(el);
    window.setTimeout(() => el.remove(), 820);
  }

  public renderBoonDraft(): void {
    this.screen = 'boon_draft';
    const shuffled = [...SYNAPSE_BOONS].sort(() => Math.random() - 0.5);
    this.draftedBoons = shuffled.slice(0, 3);

    this.root.innerHTML = `
      <div class="screen overlay-screen">
        <div class="panel-container">
          <div class="center-heading">
            <div class="eyebrow-tag">SECTOR CLEARED // EIDOLON RESONANCE</div>
            <h2>CHOOSE A SYNAPSE BOON</h2>
            <p class="muted-sub">Attune one neural enhancement to amplify Kaelen’s blade for this run (+25% HP restored).</p>
          </div>

          <div class="boon-cards-row">
            ${this.draftedBoons
              .map(
                (b, idx) => `
              <button class="boon-card rarity-${b.rarity}" data-boon-idx="${idx}" style="--boon-color: ${b.accentColor}">
                <span class="boon-rarity">${b.rarity.toUpperCase()}</span>
                <div class="boon-glyph">${b.iconGlyph}</div>
                <h3>${b.name}</h3>
                <p>${b.description}</p>
                <span class="boon-pick-cta">ATTUNE SYNAPSE ▸</span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll<HTMLButtonElement>('[data-boon-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.boonIdx);
        const picked = this.draftedBoons[idx];
        if (picked) {
          this.sound.playParry(true);
          this.actions.onSelectBoon(picked);
        }
      });
    });
  }

  public renderMoralDilemma(dilemma: MoralDilemma): void {
    this.screen = 'moral_choice';
    this.activeDilemma = dilemma;
    const bossProfile = CHARACTERS[dilemma.speaker];

    this.root.innerHTML = `
      <div class="screen overlay-screen">
        <div class="panel-container wide-panel">
          <div class="dilemma-header">
            <img src="${bossProfile.portrait}" alt="${bossProfile.name}" class="dilemma-avatar" />
            <div>
              <div class="eyebrow-tag">MEMORY CRUCIBLE // FATE OF NEO-KASHI</div>
              <h2>${dilemma.title}</h2>
              <p class="dilemma-prompt">${dilemma.prompt}</p>
            </div>
          </div>

          <div class="dilemma-choices-grid">
            <button class="dilemma-card preserve-card" id="btn-choose-preserve">
              <div class="dilemma-badge">✦ HUMANITY PATH</div>
              <h3>${dilemma.preserveOption.label}</h3>
              <p class="dilemma-sub">${dilemma.preserveOption.subtext}</p>
              <div class="dilemma-reward">${dilemma.preserveOption.rewardDescription}</div>
            </button>

            <button class="dilemma-card burn-card" id="btn-choose-burn">
              <div class="dilemma-badge">🔥 OBLIVION PATH</div>
              <h3>${dilemma.burnOption.label}</h3>
              <p class="dilemma-sub">${dilemma.burnOption.subtext}</p>
              <div class="dilemma-reward">${dilemma.burnOption.rewardDescription}</div>
            </button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-choose-preserve')?.addEventListener('click', () => {
      this.sound.playParry(true);
      if (this.activeDilemma) this.actions.onSelectDilemma(this.activeDilemma, 'preserve');
    });

    this.root.querySelector('#btn-choose-burn')?.addEventListener('click', () => {
      this.sound.playUltimateSever();
      if (this.activeDilemma) this.actions.onSelectDilemma(this.activeDilemma, 'burn');
    });
  }

  public renderPauseMenu(): void {
    this.screen = 'paused';
    this.root.innerHTML = `
      <div class="screen overlay-screen">
        <div class="modal-card">
          <div class="eyebrow-tag">CHRONO-STASIS ACTIVE</div>
          <h2>TACTICAL PAUSE</h2>
          <div class="pause-controls-guide">
            <div><strong>SLASH:</strong> Tap ⚔️ / <code>J</code> / Left Click</div>
            <div><strong>CHRONO-DASH:</strong> Tap ⚡ / <code>Space</code> (Dodge last-second for Witch-Time!)</div>
            <div><strong>AETHER PARRY:</strong> Tap 🛡️ / <code>K</code> / Right Click (Reflects bullets!)</div>
            <div><strong>OVERDRIVE:</strong> Tap 🌌 / <code>Q</code> at 100% Charge</div>
          </div>
          <div class="modal-btn-col">
            <button class="btn-primary" id="btn-pause-resume">▶ RESUME COMBAT</button>
            <button class="btn-secondary" id="btn-pause-settings">⚙️ GRAPHICS & AUDIO</button>
            <button class="btn-ghost" id="btn-pause-quit">✕ RETURN TO TITLE (SAVES SHARDS)</button>
          </div>
          <div id="settings-modal-slot"></div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-pause-resume')?.addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.actions.onResumeCombat();
    });
    this.root.querySelector('#btn-pause-settings')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.openSettingsModal();
    });
    this.root.querySelector('#btn-pause-quit')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.actions.onQuitToTitle();
    });
  }

  public renderDefeatScreen(shardsKept: number, kills: number, parries: number): void {
    this.screen = 'defeat';
    this.root.innerHTML = `
      <div class="screen overlay-screen">
        <div class="modal-card defeat-card">
          <div class="eyebrow-tag" style="color:#ff1e56">NEURAL DESYNC // PULSE LOST</div>
          <h2>CHRONOS REWIND</h2>
          <p class="muted-sub">
            “Don’t let go of my voice, Kael! Mira stabilized your cortex—keep the Mnemosyne Shards you harvested and strike again!”
          </p>
          <div class="run-stats-grid">
            <div><span>SHARDS BANKED</span><strong>💎 +${shardsKept}</strong></div>
            <div><span>ENFORCERS SLAIN</span><strong>${kills}</strong></div>
            <div><span>PERFECT PARRIES</span><strong>${parries}</strong></div>
          </div>
          <div class="modal-btn-col">
            <button class="btn-primary" id="btn-defeat-retry">↻ REWIND & RETRY SECTOR</button>
            <button class="btn-secondary" id="btn-defeat-clinic">🔧 UPGRADE AT NEON LOTUS CLINIC</button>
            <button class="btn-ghost" id="btn-defeat-title">RETURN TO TITLE</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-defeat-retry')?.addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.actions.onRetryAct();
    });
    this.root.querySelector('#btn-defeat-clinic')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.renderSafehouse();
    });
    this.root.querySelector('#btn-defeat-title')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.renderTitle();
    });
  }

  public renderEndingVictory(
    ending: EndingDefinition,
    stats: { shards: number; kills: number; parries: number; breaches: number }
  ): void {
    this.screen = 'victory_ending';
    this.activeEnding = ending;
    const save = this.saveManager.get();

    this.root.innerHTML = `
      <div class="screen overlay-screen">
        <div class="panel-container victory-panel" style="--end-accent: ${ending.badgeColor}">
          <div class="eyebrow-tag">CHRONICLE COMPLETE // ENDINGS UNLOCKED: ${save.unlockedEndings.length} / 3</div>
          <h2 style="color:${ending.badgeColor}">${ending.title}</h2>
          <p class="victory-sub">${ending.subtitle}</p>
          <blockquote class="victory-quote">${ending.finalQuote}</blockquote>

          <div class="run-stats-grid four-col">
            <div><span>SHARDS HARVESTED</span><strong>💎 +${stats.shards}</strong></div>
            <div><span>TOTAL SLAIN</span><strong>${stats.kills}</strong></div>
            <div><span>PERFECT PARRIES</span><strong>${stats.parries}</strong></div>
            <div><span>CHRONO-BREACHES</span><strong>${stats.breaches}</strong></div>
          </div>

          <div class="victory-actions">
            <button class="btn-primary" id="btn-victory-endless">🌀 ENTER ABYSSAL ENDLESS MODE</button>
            <button class="btn-secondary" id="btn-victory-replay">↻ NEW ALIGNMENT RUN (UNLOCK ALL 3 ENDINGS)</button>
            <button class="btn-secondary" id="btn-victory-codex">📜 READ DECLASSIFIED CODEX</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-victory-endless')?.addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.actions.onStartEndless();
    });
    this.root.querySelector('#btn-victory-replay')?.addEventListener('click', () => {
      this.sound.playUiClick(true);
      this.actions.onStartStoryAct(0, true);
    });
    this.root.querySelector('#btn-victory-codex')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.renderCodex();
    });
  }

  private openSettingsModal(): void {
    const slot = this.root.querySelector('#settings-modal-slot');
    if (!slot) return;
    const s = this.saveManager.get().settings;

    slot.innerHTML = `
      <div class="settings-backdrop" id="settings-backdrop">
        <div class="modal-card settings-card">
          <h3>SYSTEM & ANDROID SETTINGS</h3>
          <div class="setting-row">
            <label>WebGL Shader & Bloom Quality</label>
            <div class="segmented-group">
              ${(['ultra', 'high', 'performance'] as GraphicsQuality[])
                .map(
                  (q) =>
                    `<button class="seg-btn ${s.graphics === q ? 'active' : ''}" data-gfx="${q}">${q.toUpperCase()}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="setting-row">
            <label>Music Synth Volume (${Math.round(s.musicVolume * 100)}%)</label>
            <input type="range" min="0" max="100" value="${Math.round(s.musicVolume * 100)}" id="rng-music" />
          </div>

          <div class="setting-row">
            <label>Combat SFX Volume (${Math.round(s.sfxVolume * 100)}%)</label>
            <input type="range" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}" id="rng-sfx" />
          </div>

          <div class="setting-toggle-row">
            <label><input type="checkbox" id="chk-haptics" ${s.haptics ? 'checked' : ''} /> Android Haptic Vibration</label>
            <label><input type="checkbox" id="chk-shake" ${s.screenShake ? 'checked' : ''} /> Impact Camera Shake</label>
            <label><input type="checkbox" id="chk-autoaim" ${s.autoAimTouch ? 'checked' : ''} /> Smart Katana Target Assist</label>
          </div>

          <button class="btn-primary full-width" id="btn-close-settings">APPLY & CLOSE</button>
        </div>
      </div>
    `;

    slot.querySelectorAll<HTMLButtonElement>('[data-gfx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        s.graphics = btn.dataset.gfx as GraphicsQuality;
        this.saveManager.save();
        this.actions.onSettingsChanged();
        this.openSettingsModal();
      });
    });

    slot.querySelector<HTMLInputElement>('#rng-music')?.addEventListener('input', (e) => {
      s.musicVolume = Number((e.target as HTMLInputElement).value) / 100;
      this.saveManager.save();
      this.actions.onSettingsChanged();
    });

    slot.querySelector<HTMLInputElement>('#rng-sfx')?.addEventListener('input', (e) => {
      s.sfxVolume = Number((e.target as HTMLInputElement).value) / 100;
      this.saveManager.save();
      this.actions.onSettingsChanged();
    });

    slot.querySelector<HTMLInputElement>('#chk-haptics')?.addEventListener('change', (e) => {
      s.haptics = (e.target as HTMLInputElement).checked;
      this.saveManager.save();
      this.actions.onSettingsChanged();
    });

    slot.querySelector<HTMLInputElement>('#chk-shake')?.addEventListener('change', (e) => {
      s.screenShake = (e.target as HTMLInputElement).checked;
      this.saveManager.save();
      this.actions.onSettingsChanged();
    });

    slot.querySelector<HTMLInputElement>('#chk-autoaim')?.addEventListener('change', (e) => {
      s.autoAimTouch = (e.target as HTMLInputElement).checked;
      this.saveManager.save();
      this.actions.onSettingsChanged();
    });

    slot.querySelector('#btn-close-settings')?.addEventListener('click', () => {
      this.sound.playUiClick(true);
      slot.innerHTML = '';
    });
  }

  private toggleFullscreen(): void {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }
}
