import type { CharacterId, CharacterProfile, MemoryLog } from '../types/game';

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  kaelen: {
    id: 'kaelen',
    name: 'KAELEN VEX',
    title: 'The Severed Blade // Ex-Inquisitor Seventh Seat',
    faction: 'Defector — Unbound',
    portrait: './assets/art/kaelen.webp',
    accentColor: '#00f0ff',
    voiceFreq: 138,
    voiceWaveform: 'triangle',
    bio: 'Woke in a flooded Neo-Kashi drainage vault with a shattered neural core, zero memory of his own face, and a contraband Choir katana chained to his wrist. His reflexes still remember how to kill gods—even if his mind cannot remember why.',
    secretBio:
      'DECLASSIFIED TRUTH: Kaelen was never betrayed by the Choir—he volunteered for self-erasure. On the Night of Falling Glass, he carved out 94% of his own hippocampus to create an encrypted partition inside his blade where Archon Malakai could never trace Sera.',
    unlockSecretAtAct: 2,
  },
  sera: {
    id: 'sera',
    name: 'SERA // EIDOLON',
    title: 'The Ghost in the Edge // Resonance Core',
    faction: 'Bound to the Fractured Blade',
    portrait: './assets/art/sera.webp',
    accentColor: '#38bdf8',
    voiceFreq: 330,
    voiceWaveform: 'sine',
    bio: 'A luminous consciousness woven into the fractured crystal edge of Eidolon. She can bend local time for three heartbeats whenever Kaelen brushes death. Warm, sharp-witted, and terrified of what happens if Kaelen burns too many memories.',
    secretBio:
      'DECLASSIFIED TRUTH: Dr. Sera Vael was the Chief Architect of The Loom. When the Singularity began devouring human sorrow and joy alike, the Choir cloned her neural matrix to crown an immortal ruler—and ordered Kaelen to delete the original.',
    unlockSecretAtAct: 3,
  },
  mira: {
    id: 'mira',
    name: 'MIRA-9',
    title: 'Undercity Ripperdoc // Keeper of the Neon Lotus',
    faction: 'Sub-Level 44 Free Clinic',
    portrait: './assets/art/mira.webp',
    accentColor: '#f59e0b',
    voiceFreq: 265,
    voiceWaveform: 'sawtooth',
    bio: 'A sarcastic black-market android surgeon who pulled Kaelen out of the acid rain and stitched his nervous system back together with contraband copper wire. She trades raw Mnemosyne Shards for illegal Chronos cyberware.',
    secretBio:
      'DECLASSIFIED TRUTH: Mira-9 was originally Kaelen’s tactical medical drone during the Siege of Sector Zero. Before wiping his own mind, Kaelen left her one hard-coded directive: "Find me when I wake up, and don’t tell me what I cost you."',
    unlockSecretAtAct: 1,
  },
  vane: {
    id: 'vane',
    name: 'DR. VANE KROW',
    title: 'The Clockwork Saint // Choir Harvester-Prime',
    faction: 'The Lethean Choir — Surgical Wing',
    portrait: './assets/art/vane.webp',
    accentColor: '#fbbf24',
    voiceFreq: 112,
    voiceWaveform: 'sawtooth',
    bio: 'Wears a cracked porcelain saint-mask and commands six articulated brass surgical arms. Runs the Orphan Ward Extraction Foundries, harvesting childhood memories to keep the Loom’s outer stabilizers burning.',
    secretBio:
      'DECLASSIFIED TRUTH: Vane grew up beside Kaelen in Ward 13. He joined the Choir only to steal back his little sister’s erased memories—not knowing Malakai fed those memories into the reactor three years ago.',
    unlockSecretAtAct: 1,
  },
  nyxia: {
    id: 'nyxia',
    name: 'LADY NYXIA',
    title: 'The Silent Cantor // High Valkyrie of Lethe',
    faction: 'The Lethean Choir — Cathedral Guard',
    portrait: './assets/art/nyxia.webp',
    accentColor: '#ff1e56',
    voiceFreq: 295,
    voiceWaveform: 'triangle',
    bio: 'Crowned with six hovering crimson-violet laser blades, Nyxia guards the Spire Cathedral where stolen memories are sung into orbital light. Every strike she lands vibrates with cold, personal fury toward Kaelen.',
    secretBio:
      'DECLASSIFIED TRUTH: Kaelen trained Nyxia from the day she was inducted. On the night Kaelen defected, he knocked her unconscious rather than let her become a fugitive beside him—leaving her to face Malakai’s "re-education" alone.',
    unlockSecretAtAct: 2,
  },
  malakai: {
    id: 'malakai',
    name: 'ARCHON MALAKAI',
    title: 'Sovereign of Lethe // Voice of the Singularity',
    faction: 'The Lethean Throne',
    portrait: './assets/art/malakai.webp',
    accentColor: '#a855f7',
    voiceFreq: 86,
    voiceWaveform: 'square',
    bio: 'An immortal seraphic titan of obsidian and gilded armor whose split helm houses a miniature naked singularity. Malakai preaches that human memory is the root of all war, grief, and vengeance—and offers Neo-Kashi eternal peace through total forgetting.',
    secretBio:
      'DECLASSIFIED TRUTH: Beneath the golden armor, Malakai has no human body at all—only an amalgam of ten thousand erased Choir martyrs anchored around a corrupted copy of Sera’s own grief.',
    unlockSecretAtAct: 3,
  },
};

export const MEMORY_LOGS: MemoryLog[] = [
  {
    id: 'log_01',
    number: 'SHARD // 01',
    title: 'Rain in Drainage Vault 09',
    author: 'Mira-9 Diagnostic Recorder',
    unlockHint: 'Unlocked at the start of your journey.',
    content:
      'Subject pulled from Sub-Canal 09 at 03:14. Pulse: 28 BPM. Hippocampal index: 6% intact. Strange part? His hand was locked so tight around that cracked Choir katana I broke two titanium pry-bars trying to open his fingers. When the blade hummed, his heart restarted on its own.',
  },
  {
    id: 'log_02',
    number: 'SHARD // 02',
    title: 'Two Paper Cranes in Ward 13',
    author: 'Vane Krow’s Cracked Core',
    unlockHint: 'Preserve Vane’s Memory Core at the end of Act I.',
    content:
      '"Look, Kael! Even if the rain never stops in Neo-Kashi, fold the foil wrapper tight enough and it floats up the thermal vent all the way to the sky!" — Recorded 14 years ago. Attached note from Vane: "I kept your half of the crane in my coat pocket, brother. Even after you forgot my name."',
  },
  {
    id: 'log_03',
    number: 'SHARD // 03',
    title: 'The Architecture of Mercy',
    author: 'Dr. Sera Vael — Loom Lab Entry #404',
    unlockHint: 'Complete Act I (any path).',
    content:
      'We built The Loom to archive dying stars and power the hemisphere for ten millennia. We never realized quantum-entangled computation hungers for associative entropy. Silicon is too orderly. Only human nostalgia—the ache of a Tuesday you can never return to—burns hot enough to stabilize the horizon.',
  },
  {
    id: 'log_04',
    number: 'SHARD // 04',
    title: 'Seventh Wooden Sword',
    author: 'Nyxia’s Private Sanctum',
    unlockHint: 'Preserve Nyxia’s Resonance Ribbon at the end of Act II.',
    content:
      '"Stop swinging at where I am, Nyx. Swing at the second I have to breathe." Kaelen’s voice echoes across the training courtyard. Beneath the recording, Nyxia whispered six months later: "You taught me how to parry every blade in Neo-Kashi—except the lie you told when you left me behind."',
  },
  {
    id: 'log_05',
    number: 'SHARD // 05',
    title: 'Order 99: Severance',
    author: 'High Seat Encrypted Dispatch',
    unlockHint: 'Complete Act II (any path).',
    content:
      'TO: Grand Inquisitor Kaelen Vex. TARGET: Dr. Sera Vael. DIRECTIVE: Complete neural extraction and disposal before 04:00. ADDENDUM: Seven minutes after entering Dr. Vael’s spire, Inquisitor Vex severed all twelve Choir surveillance uplinks and turned his blade on Squad Alpha.',
  },
  {
    id: 'log_06',
    number: 'SHARD // 06',
    title: 'What You Asked Me To Do',
    author: 'Kaelen’s Sealed Partition',
    unlockHint: 'Reach Act III — The Orbital Singularity.',
    content:
      '"If Malakai takes me alive, Kael, he gets the master key to eight million minds. Put me in the blade. Wipe the keycode from your own cortex so they can’t torture it out of you." — "Sera, if I cut that deep, I won’t know who you are when I open my eyes." — "Then promise me you’ll fall in love with a ghost twice."',
  },
  {
    id: 'log_07',
    number: 'SHARD // 07',
    title: 'Epilogue: First Real Sunrise',
    author: 'Neo-Kashi Broadcast Tower',
    unlockHint: 'Unlock Ending I (Dawn of Lethe) or Ending III (Twin Halves).',
    content:
      'When the Loom’s containment rings opened, it looked like golden snow falling upward into the rain. Across twelve vertical districts, three million citizens stopped in the middle of the crosswalk, touched their cheeks, and remembered their mothers’ voices at the exact same second.',
  },
  {
    id: 'log_08',
    number: 'SHARD // 08',
    title: 'Epilogue: The Quiet Throne',
    author: 'Sovereign Telemetry — Null Epoch',
    unlockHint: 'Unlock Ending II (Sovereign of Ash).',
    content:
      'No grief. No vendettas. No tears in the neon rain. A silver-haired king sits alone upon an obsidian ring above a painless city, turning a silent, dark katana over in his hands—wondering why his chest aches whenever thunder rolls.',
  },
];
