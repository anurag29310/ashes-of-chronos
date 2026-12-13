export type CharacterId = 'kaelen' | 'sera' | 'mira' | 'vane' | 'nyxia' | 'malakai';

export type AlignmentChoiceType = 'preserve' | 'burn';

export type GraphicsQuality = 'ultra' | 'high' | 'performance';

export type GameMode = 'story' | 'endless';

export type ScreenState =
  | 'title'
  | 'safehouse'
  | 'cutscene'
  | 'playing'
  | 'boon_draft'
  | 'moral_choice'
  | 'paused'
  | 'victory_ending'
  | 'defeat'
  | 'codex';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  title: string;
  faction: string;
  portrait: string;
  accentColor: string;
  voiceFreq: number;
  voiceWaveform: OscillatorType;
  bio: string;
  secretBio?: string;
  unlockSecretAtAct?: number;
}

export interface DialogueLine {
  speaker: CharacterId;
  emotion?: string;
  text: string;
  glitchEffect?: boolean;
  cameraPulse?: boolean;
}

export interface MoralDilemma {
  id: string;
  title: string;
  prompt: string;
  speaker: CharacterId;
  preserveOption: {
    label: string;
    subtext: string;
    rewardDescription: string;
    humanityDelta: number;
    shardsReward: number;
    statBonus: Partial<PlayerRunModifiers>;
    UnlockedLogId: string;
    reactionLine: DialogueLine;
  };
  burnOption: {
    label: string;
    subtext: string;
    rewardDescription: string;
    humanityDelta: number;
    shardsReward: number;
    statBonus: Partial<PlayerRunModifiers>;
    reactionLine: DialogueLine;
  };
}

export type EnemyArchetype =
  | 'hound'       // Fast cyber-assassin rusher with crimson twin-blades
  | 'warden'      // Ranged plasma rifle marksman — bullets can be parried back!
  | 'aegis'       // Heavy riot mech with front shield & ground slam shockwave
  | 'wraith'      // Teleporting phase-sniper with laser lock-on telegraph
  | 'boss_vane'   // Act I Boss: 6 golden surgical arms, scalpel fan + dash grapple
  | 'boss_nyxia'  // Act II Boss: 6 crimson halo blades, laser cathedral beams, mirage clones
  | 'boss_malakai'; // Act III Boss: Singularity gravity rings, bullet-hell halos, Phase 2 shadow echo!

export interface WaveSpawnGroup {
  archetype: EnemyArchetype;
  count: number;
  delaySeconds?: number;
}

export interface CombatBark {
  trigger: 'start' | 'half_hp' | 'phase_two' | 'low_player_hp' | 'chrono_breach';
  speaker: CharacterId;
  text: string;
}

export interface SectorWave {
  id: string;
  name: string;
  subtitle: string;
  arenaTheme: 'slums_rooftop' | 'clockwork_clinic' | 'neon_cathedral' | 'orbital_elevator' | 'loom_singularity';
  spawns: WaveSpawnGroup[];
  isBoss?: boolean;
  bossId?: CharacterId;
  barks?: CombatBark[];
}

export interface StoryAct {
  actNumber: number;
  id: string;
  title: string;
  subtitle: string;
  location: string;
  introCutscene: DialogueLine[];
  waves: SectorWave[];
  postBossCutscene: DialogueLine[];
  dilemma?: MoralDilemma;
}

export interface MemoryLog {
  id: string;
  number: string;
  title: string;
  author: string;
  unlockHint: string;
  content: string;
}

export interface SynapseBoon {
  id: string;
  name: string;
  category: 'chrono' | 'eidolon' | 'crimson' | 'aegis';
  rarity: 'rare' | 'epic' | 'mythic';
  accentColor: string;
  iconGlyph: string;
  description: string;
  apply: (mods: PlayerRunModifiers) => void;
}

export interface MetaUpgrade {
  id: string;
  name: string;
  description: string;
  iconGlyph: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  statLabel: (level: number) => string;
}

export interface PlayerRunModifiers {
  maxHpBonus: number;
  damageMultiplier: number;
  critChance: number;
  critMultiplier: number;
  dashCooldownMultiplier: number;
  chronoDurationBonus: number;
  parryReflectMultiplier: number;
  overdriveGainMultiplier: number;
  chainLightningDamage: number;
  dashCloneDamage: number;
  lifestealOnKill: number;
  parryShockwaveRadiusBonus: number;
  bladeWaveProjectile: boolean;
  singularityPullOnDash: boolean;
  alignmentAura: 'cyan' | 'crimson' | 'harmonic';
}

export interface SaveData {
  shards: number;
  highestActCleared: number;
  currentActIndex: number;
  humanityScore: number; // Positive = Preserve/Humanity, Negative = Burn/Oblivion
  unlockedLogs: string[];
  unlockedEndings: ('dawn_of_lethe' | 'sovereign_of_ash' | 'twin_halves')[];
  metaLevels: Record<string, number>;
  bestEndlessWave: number;
  bestStyleScore: number;
  totalKills: number;
  totalParries: number;
  totalChronoBreaches: number;
  choicesMade: Record<string, AlignmentChoiceType>;
  settings: {
    graphics: GraphicsQuality;
    musicVolume: number;
    sfxVolume: number;
    haptics: boolean;
    screenShake: boolean;
    autoAimTouch: boolean;
  };
}

export interface ActiveCombatHudSnapshot {
  hp: number;
  maxHp: number;
  overdrive: number; // 0..100
  dashCharges: number;
  maxDashCharges: number;
  dashRechargeProgress: number;
  parryCooldownRatio: number; // 0 ready .. 1 cooling
  comboCount: number;
  comboTimerRatio: number;
  styleRank: 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'CHRONOS';
  stylePoints: number;
  chronoActive: boolean;
  chronoRemainingRatio: number;
  shardsEarned: number;
  actTitle: string;
  waveTitle: string;
  waveIndex: number;
  totalWaves: number;
  endlessWave: number;
  boss?: {
    name: string;
    title: string;
    portrait: string;
    hp: number;
    maxHp: number;
    phase: number;
    shield: number;
  };
}
