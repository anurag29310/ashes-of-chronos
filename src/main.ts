import './style.css';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SoundEngine } from './audio/SoundEngine';
import { CombatEngine } from './game/CombatEngine';
import { InputManager } from './game/InputManager';
import { SaveManager } from './game/SaveManager';
import { ENDINGS, STORY_ACTS } from './story/chapters';
import { UIManager } from './ui/UIManager';
import type { AlignmentChoiceType, GameMode, MoralDilemma, SynapseBoon } from './types/game';

class AshesOfChronosGame {
  private saveManager = new SaveManager();
  private sound = new SoundEngine();
  private input = new InputManager();
  private combat: CombatEngine;
  private ui: UIManager;

  private activeMode: GameMode = 'story';
  private activeActIdx = 0;
  private lastFrameTime = performance.now();

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    const uiRoot = document.getElementById('ui-root') as HTMLElement;
    const flashOverlay = document.getElementById('fx-flash-overlay') as HTMLElement;

    this.sound.applySettings(this.saveManager.get().settings);

    this.ui = new UIManager(uiRoot, flashOverlay, this.saveManager, this.sound, this.input, {
      onStartStoryAct: (actIdx, fresh) => this.startStoryAct(actIdx, fresh),
      onStartEndless: () => this.startEndless(),
      onSelectBoon: (boon) => this.handleBoonSelected(boon),
      onSelectDilemma: (dilemma, choice) => this.handleDilemmaSelected(dilemma, choice),
      onResumeCombat: () => this.resumeCombat(),
      onQuitToTitle: () => this.returnToTitle(),
      onRetryAct: () => this.retryCurrentRun(),
      onSettingsChanged: () => this.syncSettings(),
    });

    this.combat = new CombatEngine(canvas, this.sound, {
      onFloatingText: (x, y, text, style) => this.ui.spawnFloatingText(x, y, text, style),
      onBark: (speaker, text) => this.ui.showBark(speaker, text),
      onWaveCleared: (isActComplete) => this.handleWaveCleared(isActComplete),
      onPlayerDefeated: () => this.handlePlayerDefeated(),
      onScreenFlash: (col, dur) => this.ui.flashScreen(col, dur),
    });

    this.syncSettings();
    this.initAndroidPlatform();
    this.registerServiceWorker();

    this.combat.setBackdropShowcaseTheme('slums_rooftop');
    this.sound.setMood('ambient');
    this.ui.renderTitle();

    requestAnimationFrame(this.loop);
  }

  private initAndroidPlatform(): void {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {});
      StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      StatusBar.hide().catch(() => {});
    }
  }

  private registerServiceWorker(): void {
    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  private syncSettings(): void {
    const settings = this.saveManager.get().settings;
    this.sound.applySettings(settings);
    this.combat.applySettings(settings);
  }

  private startStoryAct(actIndex: number, freshCampaign: boolean): void {
    this.sound.unlock();
    if (freshCampaign) {
      this.saveManager.resetCampaignProgress();
      actIndex = 0;
    }

    this.activeMode = 'story';
    this.activeActIdx = Math.max(0, Math.min(STORY_ACTS.length - 1, actIndex));

    const save = this.saveManager.get();
    if (this.activeActIdx === 2) {
      this.saveManager.unlockLog('log_06');
    }

    const act = STORY_ACTS[this.activeActIdx];
    this.combat.configureRunFromSave(save, this.activeActIdx > 0 && !freshCampaign);
    this.combat.setBackdropShowcaseTheme(act.waves[0].arenaTheme);
    this.sound.setMood('ambient');

    this.ui.playCutscene(act.location, act.introCutscene, () => {
      this.ui.mountCombatHud();
      this.combat.startActWaves(act.title, act.waves);
    });
  }

  private startEndless(): void {
    this.sound.unlock();
    this.activeMode = 'endless';
    this.ui.mountCombatHud();
    this.combat.startEndlessMode(this.saveManager.get());
  }

  private handleWaveCleared(isActComplete: boolean): void {
    this.bankRunStats();

    if (this.activeMode === 'endless') {
      const snap = this.combat.getHudSnapshot();
      const save = this.saveManager.get();
      if (snap.endlessWave > save.bestEndlessWave) {
        save.bestEndlessWave = snap.endlessWave;
        this.saveManager.save();
      }
      this.ui.renderBoonDraft();
      return;
    }

    if (!isActComplete) {
      // Between waves inside an Act -> Offer Roguelite Synapse Boon!
      this.ui.renderBoonDraft();
      return;
    }

    // Act Boss defeated! Unlock Act completion logs & play Post-Boss Cutscene!
    const act = STORY_ACTS[this.activeActIdx];
    const save = this.saveManager.get();
    save.highestActCleared = Math.max(save.highestActCleared, act.actNumber);
    if (act.actNumber === 1) this.saveManager.unlockLog('log_03');
    if (act.actNumber === 2) this.saveManager.unlockLog('log_05');
    this.saveManager.save();

    this.sound.setMood('ambient');
    this.ui.playCutscene(act.location, act.postBossCutscene, () => {
      if (act.dilemma) {
        this.ui.renderMoralDilemma(act.dilemma);
      } else {
        this.triggerCampaignFinale();
      }
    });
  }

  private handleBoonSelected(boon: SynapseBoon): void {
    boon.apply(this.combat.runModifiers);
    this.combat.refreshModifiersStats();
    this.ui.mountCombatHud();
    this.combat.advanceToNextWave();
  }

  private handleDilemmaSelected(dilemma: MoralDilemma, choice: AlignmentChoiceType): void {
    const branch = choice === 'preserve' ? dilemma.preserveOption : dilemma.burnOption;
    this.saveManager.recordDilemmaChoice(dilemma.id, choice, branch.humanityDelta, branch.shardsReward);

    if (choice === 'preserve') {
      this.saveManager.unlockLog(dilemma.preserveOption.UnlockedLogId);
    }

    // Apply stat bonuses to current run modifiers
    const mods = this.combat.runModifiers;
    if (branch.statBonus.maxHpBonus) mods.maxHpBonus += branch.statBonus.maxHpBonus;
    if (branch.statBonus.chronoDurationBonus) mods.chronoDurationBonus += branch.statBonus.chronoDurationBonus;
    if (branch.statBonus.damageMultiplier) mods.damageMultiplier *= branch.statBonus.damageMultiplier;
    if (branch.statBonus.critChance) mods.critChance = Math.max(mods.critChance, branch.statBonus.critChance);
    if (branch.statBonus.bladeWaveProjectile) mods.bladeWaveProjectile = true;
    if (branch.statBonus.parryReflectMultiplier) mods.parryReflectMultiplier = branch.statBonus.parryReflectMultiplier;
    if (branch.statBonus.chainLightningDamage) mods.chainLightningDamage += branch.statBonus.chainLightningDamage;
    if (branch.statBonus.lifestealOnKill) mods.lifestealOnKill += branch.statBonus.lifestealOnKill;
    if (branch.statBonus.alignmentAura) mods.alignmentAura = branch.statBonus.alignmentAura;
    this.combat.refreshModifiersStats();

    // Advance saved Act index
    const save = this.saveManager.get();
    save.currentActIndex = Math.min(STORY_ACTS.length - 1, this.activeActIdx + 1);
    this.saveManager.save();

    this.ui.playCutscene('MEMORY RESONANCE', [branch.reactionLine], () => {
      this.startStoryAct(save.currentActIndex, false);
    });
  }

  private triggerCampaignFinale(): void {
    const save = this.saveManager.get();
    let endingKey: keyof typeof ENDINGS = 'twin_halves';
    if (save.humanityScore > 0) {
      endingKey = 'dawn_of_lethe';
      this.saveManager.unlockLog('log_07');
    } else if (save.humanityScore < 0) {
      endingKey = 'sovereign_of_ash';
      this.saveManager.unlockLog('log_08');
    } else {
      endingKey = 'twin_halves';
      this.saveManager.unlockLog('log_07');
    }

    if (!save.unlockedEndings.includes(endingKey)) {
      save.unlockedEndings.push(endingKey);
    }
    save.currentActIndex = 0; // Ready for a new alignment playthrough!
    this.saveManager.save();

    const ending = ENDINGS[endingKey];
    this.combat.setBackdropShowcaseTheme('loom_singularity');
    this.ui.playCutscene('THE EVENT HORIZON // EPILOGUE', ending.epilogueLines, () => {
      this.ui.renderEndingVictory(ending, {
        shards: this.combat.shardsEarnedThisRun,
        kills: this.combat.killsThisRun,
        parries: this.combat.parriesThisRun,
        breaches: this.combat.chronoBreachesThisRun,
      });
    });
  }

  private handlePlayerDefeated(): void {
    const shards = this.bankRunStats();
    this.sound.setMood('ambient');
    this.ui.renderDefeatScreen(shards, this.combat.killsThisRun, this.combat.parriesThisRun);
  }

  private bankRunStats(): number {
    const save = this.saveManager.get();
    const earned = this.combat.shardsEarnedThisRun;
    if (earned > 0) {
      save.shards += earned;
      this.combat.shardsEarnedThisRun = 0;
    }
    save.totalKills += this.combat.killsThisRun;
    save.totalParries += this.combat.parriesThisRun;
    save.totalChronoBreaches += this.combat.chronoBreachesThisRun;
    this.saveManager.save();
    return earned;
  }

  private resumeCombat(): void {
    this.ui.mountCombatHud();
    this.combat.setCombatPaused(false);
  }

  private returnToTitle(): void {
    this.bankRunStats();
    this.combat.setBackdropShowcaseTheme('slums_rooftop');
    this.sound.setMood('ambient');
    this.ui.renderTitle();
  }

  private retryCurrentRun(): void {
    if (this.activeMode === 'endless') {
      this.startEndless();
    } else {
      this.startStoryAct(this.activeActIdx, false);
    }
  }

  private loop = (now: number): void => {
    const dt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;

    const polled = this.input.poll();
    const screen = this.ui.getScreen();

    if (polled.pausePressed) {
      if (screen === 'playing') {
        this.combat.setCombatPaused(true);
        this.ui.renderPauseMenu();
      } else if (screen === 'paused') {
        this.resumeCombat();
      }
    }

    const shardLvl = this.saveManager.get().metaLevels.shard_extractor ?? 0;
    const shardMult = 1 + shardLvl * 0.18;

    this.combat.step(dt, polled, shardMult);

    if (screen === 'playing') {
      this.ui.updateCombatHud(this.combat.getHudSnapshot());
    }

    requestAnimationFrame(this.loop);
  };
}

new AshesOfChronosGame();
