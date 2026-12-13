<div align="center">

<img src="./public/assets/art/hero-banner.jpg" alt="Ashes of Chronos Key Art" width="100%" />

# ⚔️ ASHES OF CHRONOS: THE LAST MNEMONIST

**High-Intensity Cyberpunk Narrative Action-RPG for Android & WebGL**

*“Every memory you burn makes your blade unstoppable—and erases another piece of who she was to you.”*

[![Build Android APK](https://github.com/anurag29310/ashes-of-chronos/actions/workflows/android-apk.yml/badge.svg)](https://github.com/anurag29310/ashes-of-chronos/actions/workflows/android-apk.yml)
[![Deploy WebGL PWA](https://github.com/anurag29310/ashes-of-chronos/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/anurag29310/ashes-of-chronos/actions/workflows/deploy-pages.yml)
[![Download Android APK](https://img.shields.io/badge/Android_APK-Download_v1.0.0-00f0ff?style=for-the-badge&logo=android&logoColor=black)](https://github.com/anurag29310/ashes-of-chronos/releases)
[![Play Instant WebGL PWA](https://img.shields.io/badge/Play_Now-Live_WebGL_PWA-ff1e56?style=for-the-badge&logo=googlechrome&logoColor=white)](https://anurag29310.github.io/ashes-of-chronos/)

[**📲 Download Native Android `.apk`**](https://github.com/anurag29310/ashes-of-chronos/releases) • [**🎮 Play Instant PWA on Android/PC**](https://anurag29310.github.io/ashes-of-chronos/) • [**📜 Full Story & Lore Bible**](./STORY_AND_LORE.md) • [**📱 Android Build Guide**](./ANDROID_BUILD_GUIDE.md)

</div>

---

## 🔥 Overview

**Ashes of Chronos: The Last Mnemonist** blends lightning-fast **time-dilation katana combat** (*Katana ZERO* / *Hyper Light Drifter*), **roguelite Synapse Boon builds & character-driven narrative** (*Hades* / *Transistor*), and **3D HDR WebGL post-processing shaders** into a complete **Android-native (Capacitor 7) & offline-capable PWA** experience.

In **2149 Neo-Kashi**, a rain-lashed vertical megacity beneath a fracturing artificial black hole called **The Loom**, human memories are harvested as fuel by **The Lethean Choir**. You awaken as **Kaelen Vex**—a former Grand Inquisitor with 94% of his memory cortex carved out—wielding **Eidolon**, a fractured cyan-crimson katana housing the consciousness of **Sera**, the woman you were ordered to erase.

---

## 📸 Screenshots

| Title Screen & Singularity Backdrop | Interactive Visual-Novel Cutscenes |
| :---: | :---: |
| ![Title Screen](./docs/screenshots/01-title-screen.png) | ![Story Cutscene](./docs/screenshots/03-story-cutscene.png) |
| **3D WebGL Bloom Combat Arena** | **Android Landscape Multi-Touch HUD** |
| ![Intense Combat](./docs/screenshots/04-intense-combat.png) | ![Android HUD](./docs/screenshots/05-android-mobile-hud.png) |
| **The Neon Lotus Ripperdoc Clinic** | **Character Dossiers & Encrypted Codex** |
| ![Neon Lotus Clinic](./docs/screenshots/02-neon-lotus-clinic.png) | ![Memory Codex](./docs/screenshots/06-memory-codex.png) |

---

## ✨ Key Features

### 1. 🎭 Unforgettable Cast & Addictive Branching Storyline
- **3-Act Campaign + 3 Distinct Endings** (*Dawn of Stolen Yesterdays*, *Sovereign of Crimson Ash*, and *Echo in the Rain*).
- **The Memory Crucible (Moral Alignment System):** After defeating fallen bosses who knew Kaelen's forgotten past, choose whether to **Preserve their Memory Core** (unlocking encrypted lore & cyan harmonic arts) or **Burn it for Oblivion** (igniting crimson Choir fire & godlike lethality at the cost of your humanity).
- **Voice-Synthesized Cutscenes & Live Mid-Combat Radio Barks:** Characters react dynamically to low HP, Phase II boss shifts, and Perfect Dodges without breaking combat flow.
- **8 Collectible Encrypted Memory Shards & Classified Character Secrets** unlocked in the Codex.

### 2. ⚡ Intense 3D WebGL Graphics & Custom GLSL Shaders
- **Three.js 3D Cyberpunk Environments:** Five distinct Neo-Kashi arenas (*Acid Rain Rooftop*, *Clockwork Extraction Clinic*, *Neon Cathedral*, *Orbital Elevator*, and *Event Horizon of The Loom*) with wet specular hex-circuit floors, flying abyss traffic, neon rain particles, and a rotating orbital black-hole singularity.
- **Post-Processing Pipeline (`EffectComposer`):**
  - `UnrealBloomPass` for intense HDR glow on katana arcs, plasma bolts, and laser halos.
  - Custom **`ChronosPostShader` (GLSL)**: Drives radial **Chromatic Aberration** on heavy hits, **Selective Neon Desaturation + Temporal Ripple Waves** when time slows down, and **Dimensional Glass-Slash Screen Fractures** during Kaelen's Ultimate.
- **Visceral Game Feel:** 45–140ms impact hit-stop freeze frames, directional camera shake, dynamic FOV punches, and 360-particle additive spark bursts.

### 3. ⚔️ Razor-Sharp Combat & Roguelite Buildcraft
- **3-Hit Katana Combo:** Fluid crescent sweeps culminating in a 360° crimson-cyan vortex finisher with smart mobile target assist.
- **Chrono-Dash & Witch-Time (`CHRONO-BREACH`):** Dodge through enemy bullets or blades at the last split-second to freeze rain in mid-air and slow the entire world to **20% speed** while Kaelen strikes at hyper-speed.
- **Aether Parry Reflection:** Deflect enemy plasma volleys and sniper lances back at **2.8× velocity** for massive critical damage and instant shield shatter.
- **Eidolon Overdrive (`DIMENSIONAL SEVER`):** Charge your Style Rank (`D` → `C` → `B` → `A` → `S` → `SS` → `CHRONOS`) to halt time and teleport-slash every enemy across the arena simultaneously.
- **9 Roguelite Synapse Boons + 5 Persistent Neon Lotus Cyberware Implants + Endless "Abyssal Loom" Survival Mode.**

### 4. 🔊 Procedural Adaptive Darksynth WebAudio + Android Haptics
- Zero external MP3 bloat—100% real-time WebAudio synthesizer with **126–142 BPM Darksynth / Cyber-Cathedral Sequencer** that dynamically adds high-octave arpeggios as your Style Rank climbs and sweeps through a resonant low-pass filter during time dilation.
- Native **Android Haptic Feedback** (`@capacitor/haptics` + Vibration API) tuned for light slashes, heavy parries, and ultimate detonations.

---

## 🧬 Cast of Characters

| Portrait | Character | Role | Signature Trait |
| :---: | :--- | :--- | :--- |
| <img src="./public/assets/art/kaelen.webp" width="84" /> | **Kaelen Vex** | *Protagonist — The Severed Blade* | Ex-Seventh Grand Inquisitor who carved out his own memory cortex to hide Sera inside his blade. |
| <img src="./public/assets/art/sera.webp" width="84" /> | **Sera // Eidolon** | *Deuteragonist — Ghost in the Edge* | Chief Architect of The Loom; bends local time from inside Kaelen's fractured katana. |
| <img src="./public/assets/art/mira.webp" width="84" /> | **Mira-9** | *Ally — Undercity Ripperdoc* | Sharp-tongued Sub-Level 44 android surgeon who trades Mnemosyne Shards for Chronos cyberware. |
| <img src="./public/assets/art/vane.webp" width="84" /> | **Dr. Vane Krow** | *Act I Boss — The Clockwork Saint* | Kaelen's childhood friend from Ward 13; fights with six articulated golden surgical arms. |
| <img src="./public/assets/art/nyxia.webp" width="84" /> | **Lady Nyxia** | *Act II Boss — The Silent Cantor* | Kaelen's former apprentice crowned with six orbiting crimson-violet Valkyrie laser blades. |
| <img src="./public/assets/art/malakai.webp" width="84" /> | **Archon Malakai** | *Final Boss — Sovereign of Lethe* | Towering obsidian-gold seraphic deity housing a miniature singularity cloned from Sera's grief. |

---

## 🎮 Controls (Android Touch & Desktop)

| Action | 📱 Android Multi-Touch | ⌨️ Keyboard & Mouse | Tactical Tip |
| :--- | :--- | :--- | :--- |
| **Move** | Left-Thumb Floating Virtual Joystick | `W` `A` `S` `D` / `Arrow Keys` | Hold left thumb continuously while tapping actions with right thumb |
| **Katana Slash (3-Hit)** | Giant `⚔️ SLASH` Button | `J` / `Z` / `Left Click` | 3rd hit unleashes a 360° vortex slash (+ piercing sword-wave with boon) |
| **Chrono-Dash** | `⚡ DASH` Button | `Space` / `Shift` | Dash *just* as an attack/bullet nears you to trigger **Chrono-Breach** slow-mo! |
| **Aether Parry** | `🛡️ PARRY` Button | `K` / `X` / `Right Click` | Reflects red/violet projectiles at 2.8× speed & shatters Aegis riot shields! |
| **Dimensional Sever** | `🌌 SEVER` Button (at 100%) | `Q` / `L` / `E` | Clears all hostile projectiles and strikes every enemy in the arena |
| **Pause / Settings** | Top-Right `⏸` Button | `Esc` / `P` | Adjust WebGL Shader Quality (`ULTRA` / `HIGH` / `PERFORMANCE`) anytime |

---

## 🏗️ Architecture

```mermaid
flowchart TD
    subgraph Platform["📱 Android Native (Capacitor 7) & Offline PWA"]
        MainActivity["MainActivity.java (Immersive Landscape + KeepScreenOn)"]
        CapPlugins["@capacitor/haptics & @capacitor/status-bar"]
        SW["Service Worker (sw.js Offline Cache)"]
    end

    subgraph Core["⚡ TypeScript Game Core (src/)"]
        Main["AshesOfChronosGame (main.ts)"]
        Input["InputManager (Multi-Touch Joystick + WASD/Mouse)"]
        Combat["CombatEngine (60fps Simulation, Witch-Time, Boss AI)"]
        Save["SaveManager (Persistent Shards, Codex & Endings)"]
        UI["UIManager (VN Cutscenes, HUD, Boon Draft, Clinic)"]
        Audio["SoundEngine (Procedural WebAudio Darksynth + SFX)"]
    end

    subgraph Graphics["🌌 3D WebGL Rendering Pipeline (Three.js)"]
        Arena["ArenaBuilder (5 Cyber Themes, Rain, Loom Singularity)"]
        Rigs["CharacterMeshes (3D Cyber-Ronin & Multi-Phase Boss Rigs)"]
        VFX["VfxSystem (Double-Layer Slash Arcs, Lightning, Sparks)"]
        Post["PostProcessing (UnrealBloomPass + Custom GLSL ChronosShader)"]
    end

    Platform --> Main
    Main --> Input & Combat & Save & UI & Audio
    Combat --> Arena & Rigs & VFX & Post
```

---

## 🚀 Installing on Android & Running Locally

### 📲 Install on Android Phone (2 Easy Ways)
1. **Native `.apk` Download:** Grab `Ashes-of-Chronos-v1.0.0-Android.apk` from [**GitHub Releases**](https://github.com/anurag29310/ashes-of-chronos/releases) (automatically compiled on every push by GitHub Actions) and tap to install!
2. **Instant PWA:** Open [**`https://anurag29310.github.io/ashes-of-chronos/`**](https://anurag29310.github.io/ashes-of-chronos/) in Chrome on Android and tap **Install App / Add to Home Screen**.

### 💻 Local Development & Building APK from Source
```bash
# Clone repository
git clone https://github.com/anurag29310/ashes-of-chronos.git
cd ashes-of-chronos

# Install dependencies
npm install

# Start hot-reload dev server (http://localhost:5173)
npm run dev

# Typecheck & build production WebGL bundle
npm run build

# Sync production bundle into Native Android project
npm run android:sync

# Compile Android APK locally (requires JDK 21 + Android SDK)
cd android && ./gradlew assembleDebug
```

---

## 📂 Project Structure

```text
ashes-of-chronos/
├── .github/workflows/
│   ├── android-apk.yml          # Automated Gradle Android APK build & GitHub Release CI
│   └── deploy-pages.yml         # Automated GitHub Pages WebGL PWA deployment
├── android/                     # Native Capacitor 7 Android Studio project (com.anurag.ashesofchronos)
├── docs/screenshots/            # High-res gameplay & UI captures
├── public/
│   ├── assets/art/              # Bespoke painted character portraits, key art & icons
│   ├── icons/                   # Multi-resolution PWA & launcher icons
│   ├── manifest.webmanifest     # Fullscreen landscape Android PWA manifest
│   └── sw.js                    # Offline-first caching Service Worker
├── src/
│   ├── audio/SoundEngine.ts     # Procedural adaptive Darksynth soundtrack & combat SFX
│   ├── game/
│   │   ├── CombatEngine.ts      # 60fps arena combat, Chrono-Breach, Parry & Boss AI
│   │   ├── InputManager.ts      # Dual-thumb Android touch joystick + keyboard/mouse
│   │   └── SaveManager.ts       # Persistent progression, codex, endings & settings
│   ├── graphics/
│   │   ├── ArenaBuilder.ts      # 3D Neo-Kashi skyline, rain & orbital black hole
│   │   ├── CharacterMeshes.ts   # Procedural 3D rigs for Kaelen, Choir foes & 3 Bosses
│   │   ├── PostProcessing.ts    # UnrealBloomPass + Custom GLSL Chronos/Chromatic Shader
│   │   └── VfxSystem.ts         # HDR slash arcs, chain-lightning, shockwaves & sparks
│   ├── story/
│   │   ├── chapters.ts          # 3-Act script, boss barks, moral dilemmas & 3 endings
│   │   ├── characters.ts        # Character profiles, voice synth tuning & 8 memory logs
│   │   └── upgrades.ts          # Roguelite Synapse Boons & Neon Lotus implants
│   ├── types/game.ts            # Strict TypeScript domain interfaces
│   ├── ui/UIManager.ts          # Title, VN cutscenes, HUD, Clinic, Boon draft & Codex
│   ├── main.ts                  # Game bootstrapper & Capacitor Android lifecycle
│   └── style.css                # Responsive cyberpunk glassmorphic HUD & mobile styles
├── ANDROID_BUILD_GUIDE.md       # Detailed Android APK & Android Studio guide
├── STORY_AND_LORE.md            # Complete worldbuilding, character & endings bible
├── capacitor.config.ts          # Capacitor native configuration
└── vite.config.ts               # Relative-base Vite production bundler config
```

---

## 📄 License

Released under the **MIT License**. Crafted with passion for high-speed action and unforgettable storytelling.
