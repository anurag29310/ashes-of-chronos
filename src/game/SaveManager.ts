import type { AlignmentChoiceType, SaveData } from '../types/game';
import { META_UPGRADES } from '../story/upgrades';

const STORAGE_KEY = 'ashes_of_chronos_save_v1';

export function createDefaultSave(): SaveData {
  return {
    shards: 40, // Enough to test or inspect clinic right away!
    highestActCleared: 0,
    currentActIndex: 0,
    humanityScore: 0,
    unlockedLogs: ['log_01'],
    unlockedEndings: [],
    metaLevels: {
      neural_plating: 0,
      eidolon_honing: 0,
      synapse_capacitors: 0,
      chrono_anchor: 0,
      shard_extractor: 0,
    },
    bestEndlessWave: 0,
    bestStyleScore: 0,
    totalKills: 0,
    totalParries: 0,
    totalChronoBreaches: 0,
    choicesMade: {},
    settings: {
      graphics: 'high',
      musicVolume: 0.55,
      sfxVolume: 0.75,
      haptics: true,
      screenShake: true,
      autoAimTouch: true,
    },
  };
}

export class SaveManager {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const defaults = createDefaultSave();
      return {
        ...defaults,
        ...parsed,
        metaLevels: { ...defaults.metaLevels, ...(parsed.metaLevels ?? {}) },
        settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
        unlockedLogs: Array.isArray(parsed.unlockedLogs) ? parsed.unlockedLogs : ['log_01'],
        unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
      };
    } catch {
      return createDefaultSave();
    }
  }

  public save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota errors in restricted webviews
    }
  }

  public get(): SaveData {
    return this.data;
  }

  public resetCampaignProgress(): void {
    this.data.currentActIndex = 0;
    this.data.humanityScore = 0;
    this.data.choicesMade = {};
    this.save();
  }

  public unlockLog(id: string): void {
    if (!this.data.unlockedLogs.includes(id)) {
      this.data.unlockedLogs.push(id);
      this.save();
    }
  }

  public recordDilemmaChoice(dilemmaId: string, choice: AlignmentChoiceType, humanityDelta: number, shards: number): void {
    this.data.choicesMade[dilemmaId] = choice;
    this.data.humanityScore += humanityDelta;
    this.data.shards += shards;
    this.save();
  }

  public getUpgradeCost(upgradeId: string): number {
    const def = META_UPGRADES.find((u) => u.id === upgradeId);
    if (!def) return 9999;
    const lvl = this.data.metaLevels[upgradeId] ?? 0;
    return def.baseCost + lvl * def.costStep;
  }

  public purchaseMetaUpgrade(upgradeId: string): boolean {
    const def = META_UPGRADES.find((u) => u.id === upgradeId);
    if (!def) return false;
    const lvl = this.data.metaLevels[upgradeId] ?? 0;
    if (lvl >= def.maxLevel) return false;
    const cost = this.getUpgradeCost(upgradeId);
    if (this.data.shards < cost) return false;
    this.data.shards -= cost;
    this.data.metaLevels[upgradeId] = lvl + 1;
    this.save();
    return true;
  }
}
