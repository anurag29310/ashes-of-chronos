import type { MetaUpgrade, PlayerRunModifiers, SynapseBoon } from '../types/game';

export function createDefaultModifiers(): PlayerRunModifiers {
  return {
    maxHpBonus: 0,
    damageMultiplier: 1,
    critChance: 0.12,
    critMultiplier: 1.75,
    dashCooldownMultiplier: 1,
    chronoDurationBonus: 0,
    parryReflectMultiplier: 2.5,
    overdriveGainMultiplier: 1,
    chainLightningDamage: 0,
    dashCloneDamage: 0,
    lifestealOnKill: 0,
    parryShockwaveRadiusBonus: 0,
    bladeWaveProjectile: false,
    singularityPullOnDash: false,
    alignmentAura: 'harmonic',
  };
}

export const SYNAPSE_BOONS: SynapseBoon[] = [
  {
    id: 'boon_arc_conductor',
    name: 'STORM-THREAD EDGE',
    category: 'eidolon',
    rarity: 'epic',
    accentColor: '#00f0ff',
    iconGlyph: '⚡',
    description: 'Every katana slash arcs cyan chain-lightning to up to 3 nearby enemies for +26 resonance damage.',
    apply: (m) => {
      m.chainLightningDamage += 26;
    },
  },
  {
    id: 'boon_phantom_echo',
    name: 'MIRAGE AFTERIMAGE',
    category: 'chrono',
    rarity: 'epic',
    accentColor: '#38bdf8',
    iconGlyph: '✦',
    description: 'Chrono-Dashing leaves an explosive holographic clone of Kaelen that detonates for 48 AoE damage.',
    apply: (m) => {
      m.dashCloneDamage += 48;
    },
  },
  {
    id: 'boon_moonlight_wave',
    name: 'CRESCENT SEVERANCE',
    category: 'eidolon',
    rarity: 'mythic',
    accentColor: '#22d3ee',
    iconGlyph: '🌙',
    description: 'Your 3rd combo finisher hurls a piercing neon-cyan sword beam across the arena.',
    apply: (m) => {
      m.bladeWaveProjectile = true;
      m.damageMultiplier += 0.12;
    },
  },
  {
    id: 'boon_crimson_thirst',
    name: 'INQUISITOR’S THIRST',
    category: 'crimson',
    rarity: 'rare',
    accentColor: '#ff1e56',
    iconGlyph: '🩸',
    description: 'Slaying any foe restores +6 HP immediately and increases Critical Strike Chance by +15%.',
    apply: (m) => {
      m.lifestealOnKill += 6;
      m.critChance += 0.15;
    },
  },
  {
    id: 'boon_witch_eternity',
    name: 'DILATED HEARTBEAT',
    category: 'chrono',
    rarity: 'epic',
    accentColor: '#818cf8',
    iconGlyph: '⏳',
    description: 'Perfect Dodge Chrono-Breach slows time for +1.4s longer and reduces Dash recharge time by 22%.',
    apply: (m) => {
      m.chronoDurationBonus += 1.4;
      m.dashCooldownMultiplier *= 0.78;
    },
  },
  {
    id: 'boon_golden_rebound',
    name: 'AEGIS REVERSAL',
    category: 'aegis',
    rarity: 'rare',
    accentColor: '#fbbf24',
    iconGlyph: '🛡️',
    description: 'Parrying projectiles reflects them at 4.2x damage with a +45% wider kinetic shockwave.',
    apply: (m) => {
      m.parryReflectMultiplier += 1.7;
      m.parryShockwaveRadiusBonus += 2.2;
    },
  },
  {
    id: 'boon_gravity_step',
    name: 'EVENT HORIZON STEP',
    category: 'chrono',
    rarity: 'mythic',
    accentColor: '#c084fc',
    iconGlyph: '🌀',
    description: 'Dashing creates a micro-singularity vortex that pulls surrounding enemies tight into slash range.',
    apply: (m) => {
      m.singularityPullOnDash = true;
      m.overdriveGainMultiplier += 0.25;
    },
  },
  {
    id: 'boon_executioner_edge',
    name: 'SEVERED FATE',
    category: 'crimson',
    rarity: 'epic',
    accentColor: '#f43f5e',
    iconGlyph: '⚔️',
    description: 'All katana strikes deal +28% damage and Critical Hits deal +55% bonus devastation.',
    apply: (m) => {
      m.damageMultiplier += 0.28;
      m.critMultiplier += 0.55;
    },
  },
  {
    id: 'boon_titanium_ribcage',
    name: 'MIRA’S OVERCLOCKED CORE',
    category: 'aegis',
    rarity: 'rare',
    accentColor: '#10b981',
    iconGlyph: '💠',
    description: 'Increases Max Neural Integrity by +45 HP and charges Eidolon Overdrive 35% faster.',
    apply: (m) => {
      m.maxHpBonus += 45;
      m.overdriveGainMultiplier += 0.35;
    },
  },
];

export const META_UPGRADES: MetaUpgrade[] = [
  {
    id: 'neural_plating',
    name: 'Subdermal Mythril Weave',
    description: 'Permanently reinforces Kaelen’s max HP at the start of every deployment.',
    iconGlyph: '❤️',
    maxLevel: 5,
    baseCost: 35,
    costStep: 30,
    statLabel: (lvl) => `+${lvl * 25} Max HP`,
  },
  {
    id: 'eidolon_honing',
    name: 'Harmonic Crystal Edge',
    description: 'Tunes Eidolon’s fractured lattice for permanently higher base katana & ultimate damage.',
    iconGlyph: '⚔️',
    maxLevel: 5,
    baseCost: 40,
    costStep: 35,
    statLabel: (lvl) => `+${lvl * 12}% Blade Damage`,
  },
  {
    id: 'synapse_capacitors',
    name: 'Twin-Phase Dash Coils',
    description: 'Speeds up Chrono-Dash capacitor recovery and adds a 3rd Dash Charge at Level 3+.',
    iconGlyph: '⚡',
    maxLevel: 4,
    baseCost: 50,
    costStep: 45,
    statLabel: (lvl) => `-${lvl * 8}% Cooldown${lvl >= 3 ? ' & +1 Dash Charge' : ''}`,
  },
  {
    id: 'chrono_anchor',
    name: 'Temporal Anchor Valve',
    description: 'Extends Witch-Time Chrono-Breach duration on last-second dodges and parries.',
    iconGlyph: '⏳',
    maxLevel: 4,
    baseCost: 45,
    costStep: 40,
    statLabel: (lvl) => `+${(lvl * 0.45).toFixed(1)}s Chrono-Breach`,
  },
  {
    id: 'shard_extractor',
    name: 'Mnemosyne Siphon Lens',
    description: 'Extracts bonus Mnemosyne Shards from fallen Choir enforcers and bosses.',
    iconGlyph: '💎',
    maxLevel: 4,
    baseCost: 35,
    costStep: 35,
    statLabel: (lvl) => `+${lvl * 18}% Shard Yield`,
  },
];
