import type { DialogueLine, StoryAct } from '../types/game';

export const STORY_ACTS: StoryAct[] = [
  {
    actNumber: 1,
    id: 'act_1_clockwork_slums',
    title: 'ACT I // RAIN OF FORGOTTEN NAMES',
    subtitle: 'Sub-Level 44 Rooftops → The Clockwork Foundry',
    location: 'NEO-KASHI UNDERCITY // SECTOR 13',
    introCutscene: [
      {
        speaker: 'mira',
        text: 'Easy, Sleeping Beauty. Touch that katana any harder and my clinic’s circuit breakers are gonna blow a hole through Floor 43.',
      },
      {
        speaker: 'kaelen',
        text: '...Where am I? My head feels like someone poured molten glass behind my eyes. Who are you?',
      },
      {
        speaker: 'mira',
        text: 'Name’s Mira-9. Fished you out of the acid runoff six hours ago. Your memory cortex is carved clean—ninety-four percent blank.',
      },
      {
        speaker: 'sera',
        glitchEffect: true,
        cameraPulse: true,
        text: '—Kael! Thank the stars, your pulse is stabilizing! Don’t let go of the hilt. Choir Hound-Squads just breached the outer roof!',
      },
      {
        speaker: 'kaelen',
        text: 'Did my sword just talk... or am I losing the remaining six percent?',
      },
      {
        speaker: 'sera',
        text: 'My name is Sera. I’m locked inside Eidolon’s crystal edge—and if Dr. Vane’s harvesters take us alive, neither of us gets a tomorrow. Move! Dash *into* their strikes to bend the clock!',
      },
    ],
    waves: [
      {
        id: 'a1_w1',
        name: 'SECTOR 1-1 // ACID RAIN ROOFTOP',
        subtitle: 'Survive the Choir Hound Ambush',
        arenaTheme: 'slums_rooftop',
        spawns: [
          { archetype: 'hound', count: 4 },
          { archetype: 'warden', count: 2, delaySeconds: 3 },
        ],
        barks: [
          {
            trigger: 'start',
            speaker: 'sera',
            text: 'Red plasma bolts can be PARRIED right back down their throats, Kael! Feel my rhythm!',
          },
          {
            trigger: 'chrono_breach',
            speaker: 'kaelen',
            text: 'The rain... it stopped falling. My body still knows this stance.',
          },
        ],
      },
      {
        id: 'a1_w2',
        name: 'SECTOR 1-2 // NEON SKYBRIDGE',
        subtitle: 'Break Through the Aegis Blockade',
        arenaTheme: 'slums_rooftop',
        spawns: [
          { archetype: 'hound', count: 4 },
          { archetype: 'aegis', count: 2, delaySeconds: 1.5 },
          { archetype: 'warden', count: 3, delaySeconds: 4 },
        ],
        barks: [
          {
            trigger: 'start',
            speaker: 'mira',
            text: '[COMMS] Heavy Aegis Mechs ahead! Dash behind their riot shields or shatter them with a Parry Shockwave!',
          },
        ],
      },
      {
        id: 'a1_w3_boss',
        name: 'ACT I BOSS // THE EXTRACTION SANCTUM',
        subtitle: 'Confront Dr. Vane, The Clockwork Saint',
        arenaTheme: 'clockwork_clinic',
        isBoss: true,
        bossId: 'vane',
        spawns: [{ archetype: 'boss_vane', count: 1 }],
        barks: [
          {
            trigger: 'start',
            speaker: 'vane',
            text: 'Look at how you hold that blade, Kaelen... Fourteen years since Ward 13, and you don’t even recognize your own brother’s voice, do you?!',
          },
          {
            trigger: 'half_hp',
            speaker: 'vane',
            text: 'Malakai promised me my sister’s memories if I bring back your head! DON’T MAKE ME CARVE YOU OPEN!',
          },
          {
            trigger: 'low_player_hp',
            speaker: 'sera',
            text: 'Kael, stay with me! Watch his golden scalpels—dash when the brass halo flares!',
          },
        ],
      },
    ],
    postBossCutscene: [
      {
        speaker: 'vane',
        text: '*Coughs golden coolant* ...Hah. Still faster on the draw than me, Kael. Just like when we stole rations from Ward 13...',
      },
      {
        speaker: 'kaelen',
        text: 'Ward 13... Wait. Foil paper cranes over the thermal vents. You were the kid with the stitched coat. Vane—who wiped my mind?!',
      },
      {
        speaker: 'vane',
        cameraPulse: true,
        text: 'Nobody wiped you, brother... *You* did it to yourself. Listen closely: Lady Nyxia is waiting at the Spire Cathedral—and the ghost talking inside your sword isn’t telling you what she really is!',
      },
      {
        speaker: 'sera',
        glitchEffect: true,
        text: 'Kael... Vane’s neural core is rupturing! If you stabilize it, you’ll recover our past—but if you burn its raw Chronos charge into Eidolon, no inquisitor in the Spire will survive your edge.',
      },
    ],
    dilemma: {
      id: 'dilemma_vane',
      title: 'VANE’S RUPTURING MEMORY CORE',
      prompt:
        'Vane presses a flickering golden Mnemosyne Cylinder into your palm as rain washes the foundry floor. Will you preserve his human memories to uncover the truth, or burn the core into pure lethal Overdrive?',
      speaker: 'vane',
      preserveOption: {
        label: 'PRESERVE MEMORY // "Rest easy, brother."',
        subtext: '+1 Humanity Alignment • Unlocks Encrypted Shard #02',
        rewardDescription: '+35 Max HP, +0.8s Chrono-Breach Duration & +45 Mnemosyne Shards',
        humanityDelta: 1,
        shardsReward: 45,
        statBonus: { maxHpBonus: 35, chronoDurationBonus: 0.8, alignmentAura: 'cyan' },
        UnlockedLogId: 'log_02',
        reactionLine: {
          speaker: 'kaelen',
          text: 'A warm flash hits my skull—two starving kids laughing under neon rain. I won’t forget you twice, Vane. I swear it.',
        },
      },
      burnOption: {
        label: 'BURN FOR OBLIVION // Consume Core Power',
        subtext: '-1 Humanity (Oblivion Path) • Ignites Crimson Blade Aura',
        rewardDescription: '+32% Katana Damage, +15% Crit Chance & +70 Mnemosyne Shards',
        humanityDelta: -1,
        shardsReward: 70,
        statBonus: { damageMultiplier: 1.32, critChance: 0.27, alignmentAura: 'crimson' },
        reactionLine: {
          speaker: 'sera',
          glitchEffect: true,
          text: 'Kael—! The heat pouring into the blade is blinding... Your eyes flashed Choir-crimson for a second. Please don’t lose yourself.',
        },
      },
    },
  },
  {
    actNumber: 2,
    id: 'act_2_neon_cathedral',
    title: 'ACT II // HYMN OF SHATTERED GLASS',
    subtitle: 'Spire Transit Rail → Cathedral of the Silent Choir',
    location: 'UPPER SPIRE // CATHEDRAL OF LETHE',
    introCutscene: [
      {
        speaker: 'kaelen',
        text: 'Talk to me, Sera. Before we step off this elevator. Vane said you aren’t telling me what you really are.',
      },
      {
        speaker: 'sera',
        text: '...I didn’t want the shock to fracture what’s left of your cortex. I wasn’t a citizen the Choir harvested, Kael. I *built* The Loom.',
      },
      {
        speaker: 'kaelen',
        cameraPulse: true,
        text: 'You built the black hole hanging over eight million people?! And I was what—your bodyguard?',
      },
      {
        speaker: 'sera',
        text: 'Worse. You were the Choir’s Seventh Grand Inquisitor—sent to execute me when I tried to shut the reactor down. Instead, you cut out your own memories to hide me inside your sword.',
      },
      {
        speaker: 'nyxia',
        glitchEffect: true,
        cameraPulse: true,
        text: 'Step out of the lift, traitor! Six months I waited in this cathedral rain to ask why my mentor left me in chains for *her*!',
      },
    ],
    waves: [
      {
        id: 'a2_w1',
        name: 'SECTOR 2-1 // STAINED-GLASS NAVE',
        subtitle: 'Evade the Phase-Wraith Snipers',
        arenaTheme: 'neon_cathedral',
        spawns: [
          { archetype: 'wraith', count: 3 },
          { archetype: 'hound', count: 5, delaySeconds: 1.5 },
        ],
        barks: [
          {
            trigger: 'start',
            speaker: 'sera',
            text: 'Phase-Wraiths! When their violet laser sight locks onto your chest—DASH or PARRY at the flash!',
          },
        ],
      },
      {
        id: 'a2_w2',
        name: 'SECTOR 2-2 // SANCTUM CHOIR LOFT',
        subtitle: 'Purge the Elite Cathedral Garrison',
        arenaTheme: 'neon_cathedral',
        spawns: [
          { archetype: 'aegis', count: 3 },
          { archetype: 'wraith', count: 3, delaySeconds: 2 },
          { archetype: 'warden', count: 4, delaySeconds: 4 },
        ],
        barks: [
          {
            trigger: 'start',
            speaker: 'nyxia',
            text: 'Look at him—fighting on pure muscle memory like a hollow hound! Show him Choir discipline!',
          },
        ],
      },
      {
        id: 'a2_w3_boss',
        name: 'ACT II BOSS // ALTAR OF FALLING LIGHT',
        subtitle: 'Duel Lady Nyxia, The Silent Cantor',
        arenaTheme: 'neon_cathedral',
        isBoss: true,
        bossId: 'nyxia',
        spawns: [{ archetype: 'boss_nyxia', count: 1 }],
        barks: [
          {
            trigger: 'start',
            speaker: 'nyxia',
            text: 'You taught me the Seventh Stance, Kaelen! Let’s see if a man with no yesterday can parry six blades at once!',
          },
          {
            trigger: 'half_hp',
            speaker: 'nyxia',
            text: 'WHY HER?! Why throw away everything we swore to protect—and leave me to face Malakai’s knives alone?!',
          },
          {
            trigger: 'chrono_breach',
            speaker: 'kaelen',
            text: 'Your footwork still drops half an inch before a lunging thrust, Nyx... I *do* remember teaching you that.',
          },
        ],
      },
    ],
    postBossCutscene: [
      {
        speaker: 'nyxia',
        text: '*Drops to one knee, laser halo shattering into sparks* ...Finish it, Inquisitor. That’s Choir law.',
      },
      {
        speaker: 'kaelen',
        text: '*Lowers Eidolon an inch from her throat* I knocked you out that night because if you’d followed me, Malakai would’ve hunted you across every district on Earth.',
      },
      {
        speaker: 'nyxia',
        cameraPulse: true,
        text: '...You idiot. *Chuckles bitterly through rain and static* Listen to me before Malakai seals the Orbital Tether: Archon Malakai isn’t a man. Beneath that golden crown... is a clone of Sera’s own mind, feeding on the city’s grief!',
      },
      {
        speaker: 'sera',
        glitchEffect: true,
        text: 'No... He copied my neural lattice before you severed the uplink?! Kael—Nyxia’s Valkyrie Ribbon holds the override cipher to the Throne!',
      },
    ],
    dilemma: {
      id: 'dilemma_nyxia',
      title: 'NYXIA’S VALKYRIE RESONANCE RIBBON',
      prompt:
        'Nyxia offers her cracked crimson halo-core. You can attune it gently—sparing her neural link and restoring your bond—or drain every volt of Valkyrie plasma to turn Eidolon into an unstoppable god-slayer.',
      speaker: 'nyxia',
      preserveOption: {
        label: 'SPARE & ATTUNE // "Live free of them, Nyx."',
        subtext: '+1 Humanity Alignment • Unlocks Encrypted Shard #04',
        rewardDescription: 'Unlocks Piercing Blade-Waves + +45% Parry Reflection & +65 Shards',
        humanityDelta: 1,
        shardsReward: 65,
        statBonus: { bladeWaveProjectile: true, parryReflectMultiplier: 3.6, alignmentAura: 'cyan' },
        UnlockedLogId: 'log_04',
        reactionLine: {
          speaker: 'nyxia',
          text: '...Go tear down that fake sky, Sensei. I’ll hold the Cathedral lifts so no Choir reinforcements follow you up.',
        },
      },
      burnOption: {
        label: 'DRAIN VALKYRIE PLASMA // Total Severance',
        subtext: '-1 Humanity (Oblivion Path) • Unleashes Abyssal Lightning',
        rewardDescription: '+38 Chain-Lightning Slash Damage, +8 HP Lifesteal on Kill & +95 Shards',
        humanityDelta: -1,
        shardsReward: 95,
        statBonus: { chainLightningDamage: 38, lifestealOnKill: 8, alignmentAura: 'crimson' },
        reactionLine: {
          speaker: 'kaelen',
          glitchEffect: true,
          text: 'Nyxia collapses unconscious as crimson arcs crawl up my arm. One more step toward the sky—no matter what’s left of me at the top.',
        },
      },
    },
  },
  {
    actNumber: 3,
    id: 'act_3_loom_singularity',
    title: 'ACT III // ASHES OF CHRONOS',
    subtitle: 'Orbital Anchor Zero → Event Horizon of The Loom',
    location: 'STRATOSPHERE // THE LETHEAN THRONE',
    introCutscene: [
      {
        speaker: 'malakai',
        glitchEffect: true,
        cameraPulse: true,
        text: 'Welcome home, Seventh Blade. And welcome home, my original half. Look down upon Neo-Kashi—eight million souls sleeping without heartbreak.',
      },
      {
        speaker: 'sera',
        text: 'They aren’t sleeping, Malakai—you’ve hollowed them into ghosts! You twisted my equation into a slaughterhouse of yesterdays!',
      },
      {
        speaker: 'malakai',
        text: 'Memory IS slaughter, Sera! Every war is fought for ayesterday someone refused to let die! Give me the blade, Kaelen—and I will even give back the memories you carved out for her.',
      },
      {
        speaker: 'kaelen',
        cameraPulse: true,
        text: 'Keep your bargain. Even with an empty skull, my hands knew enough to cross a whole city for her. Sera—unlock every limiter on this edge!',
      },
      {
        speaker: 'sera',
        text: 'Limiters released! Watch out, Kael—at half health he’ll tear open the Singularity and weaponize your own stolen memories against us!',
      },
    ],
    waves: [
      {
        id: 'a3_w1',
        name: 'SECTOR 3-1 // ORBITAL TETHER RING',
        subtitle: 'Cut Through the Seraphim Vanguard',
        arenaTheme: 'orbital_elevator',
        spawns: [
          { archetype: 'wraith', count: 4 },
          { archetype: 'aegis', count: 3, delaySeconds: 1.5 },
          { archetype: 'hound', count: 5, delaySeconds: 3 },
        ],
        barks: [
          {
            trigger: 'start',
            speaker: 'mira',
            text: '[COMMS] Gravity’s warping at 80 kilometers up! Build your Style Rank and save EIDOLON OVERDRIVE for the Throne!',
          },
        ],
      },
      {
        id: 'a3_w2',
        name: 'SECTOR 3-2 // HALL OF TEN THOUSAND ECHOES',
        subtitle: 'Shatter the Throne Guardians',
        arenaTheme: 'loom_singularity',
        spawns: [
          { archetype: 'warden', count: 5 },
          { archetype: 'wraith', count: 4, delaySeconds: 2 },
          { archetype: 'aegis', count: 3, delaySeconds: 4 },
        ],
        barks: [
          {
            trigger: 'start',
            speaker: 'sera',
            text: 'Look at the rings overhead—every blue spark is someone’s first kiss, someone’s childhood home. Let’s give them back!',
          },
        ],
      },
      {
        id: 'a3_w3_boss',
        name: 'FINAL BOSS // THE EVENT HORIZON',
        subtitle: 'Archon Malakai, Sovereign of Lethe',
        arenaTheme: 'loom_singularity',
        isBoss: true,
        bossId: 'malakai',
        spawns: [{ archetype: 'boss_malakai', count: 1 }],
        barks: [
          {
            trigger: 'start',
            speaker: 'malakai',
            text: 'KNEEL BEFORE MERCIFUL OBLIVION! Every memory you cherish is merely ash waiting for the wind!',
          },
          {
            trigger: 'phase_two',
            speaker: 'malakai',
            text: 'PHASE SHIFT — SINGULARITY RUPTURE! Witness the monsters you slew as my Grand Inquisitor, Kaelen Vex!',
          },
          {
            trigger: 'low_player_hp',
            speaker: 'sera',
            text: 'Don’t let the horizon take you, Kael! Dash through the golden rings—I’m right here in your hands!',
          },
        ],
      },
    ],
    postBossCutscene: [
      {
        speaker: 'malakai',
        glitchEffect: true,
        text: '*Golden helm splits into stardust* ...When the sorrow of eight million returns tonight... ask yourself if you saved them... or condemned them to weep again...',
      },
      {
        speaker: 'sera',
        cameraPulse: true,
        text: 'Kael... The Loom’s containment core is wide open! Your alignment—every memory you preserved or burned on the climb here—is resonating with Eidolon right now!',
      },
    ],
  },
];

export interface EndingDefinition {
  id: 'dawn_of_lethe' | 'sovereign_of_ash' | 'twin_halves';
  title: string;
  subtitle: string;
  badgeColor: string;
  conditionSummary: string;
  epilogueLines: DialogueLine[];
  finalQuote: string;
}

export const ENDINGS: Record<EndingDefinition['id'], EndingDefinition> = {
  dawn_of_lethe: {
    id: 'dawn_of_lethe',
    title: 'ENDING I // DAWN OF STOLEN YESTERDAYS',
    subtitle: 'True Humanity Route — Preserved Every Memory',
    badgeColor: '#00f0ff',
    conditionSummary: 'Achieved by preserving human memories along your ascent (Humanity > 0).',
    epilogueLines: [
      {
        speaker: 'sera',
        text: 'Because you spared Vane and Nyxia’s cores, Kael, Eidolon has enough harmonic resonance to invert the Singularity without destroying my neural matrix!',
      },
      {
        speaker: 'kaelen',
        text: 'Wait—the crystal edge is shattering into golden light—Sera?!',
      },
      {
        speaker: 'sera',
        cameraPulse: true,
        text: '*Steps out from the dissolving light—warm, solid, catching Kaelen’s scarred hand as real sunlight breaks through Neo-Kashi’s storm clouds for the first time in forty years.*',
      },
      {
        speaker: 'kaelen',
        text: '...Every memory just rushed back at once. You told me to promise I’d fall in love with a ghost twice. Good thing I’m stubborn.',
      },
      {
        speaker: 'mira',
        text: '[COMMS] Uh, hate to ruin the rooftop cinema, lovebirds, but eight million people down here just woke up crying and cheering—and Nyxia says drinks at the Neon Lotus are on you!',
      },
    ],
    finalQuote: '"Memory hurts. That is how we know it was real."',
  },
  sovereign_of_ash: {
    id: 'sovereign_of_ash',
    title: 'ENDING II // SOVEREIGN OF CRIMSON ASH',
    subtitle: 'Oblivion Route — Burned Memories for Godhood',
    badgeColor: '#ff1e56',
    conditionSummary: 'Achieved by burning fallen cores into pure Oblivion power (Humanity < 0).',
    epilogueLines: [
      {
        speaker: 'sera',
        glitchEffect: true,
        text: 'Kael... stop! Eidolon is too overcharged with burned Choir plasma—if you strike the Loom Core like this, it won’t release the memories, it’ll fuse them into *you*!',
      },
      {
        speaker: 'kaelen',
        text: 'If the Loom collapses unanchored, the orbital ring crushes half the city. Step back into the hilt, Sera—no one else gets erased tonight.',
      },
      {
        speaker: 'sera',
        cameraPulse: true,
        text: 'KAEL, NO—! *A pillar of crimson-violet lightning swallows the sky, freezing the Singularity into an eternal obsidian crown.*',
      },
      {
        speaker: 'mira',
        text: 'Down in Sub-Level 44, the acid rain finally stops. Citizens wake up free—yet high in the silent Spire sits a new immortal watchman who no longer remembers his own name.',
      },
    ],
    finalQuote: '"He traded every yesterday he owned so eight million strangers could have a tomorrow."',
  },
  twin_halves: {
    id: 'twin_halves',
    title: 'ENDING III // ECHO IN THE RAIN',
    subtitle: 'Twilight Route — Walked Between Mercy and Fire',
    badgeColor: '#fbbf24',
    conditionSummary: 'Achieved with balanced Humanity & Oblivion choices (Humanity = 0).',
    epilogueLines: [
      {
        speaker: 'sera',
        text: 'We have just enough harmonic charge to rain every stolen memory back over Neo-Kashi, Kael... but Eidolon’s crystal lattice will have to stay sealed to keep me alive.',
      },
      {
        speaker: 'kaelen',
        text: 'Then we don’t stop here. Mira found schematics for a synthetic host chassis in Sector Zero. Until we build it, you’ve got front-row seats on my shoulder.',
      },
      {
        speaker: 'sera',
        cameraPulse: true,
        text: '*Laughs softly through the glowing cyan edge as golden memory-snow drifts down into the neon skyline* Deal, partner. Where to next?',
      },
    ],
    finalQuote: '"Two halves of one memory, cutting a path through the neon dark."',
  },
};
