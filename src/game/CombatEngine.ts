import * as THREE from 'three';
import { ArenaBuilder, ARENA_HALF_DEPTH, ARENA_HALF_WIDTH } from '../graphics/ArenaBuilder';
import { createEnemyRig, createKaelenRig, type EnemyRig, type PlayerRig } from '../graphics/CharacterMeshes';
import { PostProcessingPipeline } from '../graphics/PostProcessing';
import { VfxSystem } from '../graphics/VfxSystem';
import { SoundEngine } from '../audio/SoundEngine';
import { CHARACTERS } from '../story/characters';
import { createDefaultModifiers } from '../story/upgrades';
import type {
  ActiveCombatHudSnapshot,
  CharacterId,
  CombatBark,
  EnemyArchetype,
  GameMode,
  GraphicsQuality,
  PlayerRunModifiers,
  SaveData,
  SectorWave,
} from '../types/game';
import type { ActionTriggerState } from './InputManager';

interface ProjectileEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  piercing: boolean;
  life: number;
  colorHex: number;
}

interface EnemyEntity {
  id: number;
  archetype: EnemyArchetype;
  rig: EnemyRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotY: number;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  contactDamage: number;
  shieldActive: boolean;
  isBoss: boolean;
  bossId?: CharacterId;
  bossPhase: number;
  aiTimer: number;
  attackCooldown: number;
  windupTimer: number;
  windupType: 'melee' | 'shoot' | 'slam' | 'sniper' | 'spiral' | 'dash_slash' | 'none';
  hitFlashTimer: number;
  staggerTimer: number;
}

interface PendingSpawn {
  archetype: EnemyArchetype;
  delay: number;
}

export interface CombatCallbacks {
  onFloatingText: (screenX: number, screenY: number, text: string, style: 'normal' | 'crit' | 'parry' | 'heal' | 'chrono') => void;
  onBark: (speaker: CharacterId, text: string) => void;
  onWaveCleared: (isActComplete: boolean) => void;
  onPlayerDefeated: () => void;
  onScreenFlash: (colorCss: string, intensity: number) => void;
}

export class CombatEngine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private post: PostProcessingPipeline;
  private arena: ArenaBuilder;
  private vfx: VfxSystem;

  private playerRig: PlayerRig;
  private playerPos = new THREE.Vector3(0, 0, 4);
  private playerVel = new THREE.Vector3();
  private playerRotY = Math.PI;
  private playerHp = 120;
  private playerMaxHp = 120;

  // Combat resources & cooldowns
  private dashCharges = 2;
  private maxDashCharges = 2;
  private dashRechargeTimer = 0;
  private dashActiveTimer = 0;
  private dashDir = new THREE.Vector3(0, 0, -1);
  private invulnTimer = 0;

  private slashCooldown = 0;
  private slashAnimTimer = 0;
  private comboStep = 0;
  private comboResetTimer = 0;

  private parryActiveTimer = 0;
  private parryCooldownTimer = 0;

  private overdrive = 30; // Start with a taste of charge
  private chronoTimer = 0;
  private chronoMaxDuration = 2.6;

  private stylePoints = 0;
  private styleDecayTimer = 0;
  private hitCountCombo = 0;
  private comboMeterTimer = 0;

  // Entities
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private pendingSpawns: PendingSpawn[] = [];
  private nextEnemyId = 1;

  // Wave & Run state
  private mode: GameMode = 'story';
  private activeActTitle = '';
  private activeWaves: SectorWave[] = [];
  private currentWaveIdx = 0;
  private endlessWaveNum = 1;
  private waveClearDelay = 0;
  private waveClearedTriggered = false;
  private triggeredBarks = new Set<string>();
  private currentWaveBarks: CombatBark[] = [];

  public runModifiers: PlayerRunModifiers = createDefaultModifiers();
  public shardsEarnedThisRun = 0;
  public killsThisRun = 0;
  public parriesThisRun = 0;
  public chronoBreachesThisRun = 0;

  // Camera & Juice
  private camShake = 0;
  private camZoomKick = 0;
  private hitStopTimer = 0;
  private screenShakeEnabled = true;
  private autoAimTouch = true;

  private isCombatRunning = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private sound: SoundEngine,
    private callbacks: CombatCallbacks
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / Math.max(1, window.innerHeight), 0.5, 140);
    this.camera.position.set(0, 18.5, 16.5);
    this.camera.lookAt(0, 0.5, 0);

    // Rich dramatic 3-point cyber lighting
    const ambient = new THREE.AmbientLight(0x283558, 1.35);
    this.scene.add(ambient);

    const moonDir = new THREE.DirectionalLight(0x7dd3fc, 1.45);
    moonDir.position.set(-12, 26, 14);
    this.scene.add(moonDir);

    const rimDir = new THREE.DirectionalLight(0xff1e56, 0.95);
    rimDir.position.set(16, 14, -16);
    this.scene.add(rimDir);

    this.arena = new ArenaBuilder(this.scene);
    this.vfx = new VfxSystem(this.scene);

    this.playerRig = createKaelenRig();
    this.scene.add(this.playerRig.root);

    this.post = new PostProcessingPipeline(
      this.renderer,
      this.scene,
      this.camera,
      window.innerWidth,
      window.innerHeight
    );

    window.addEventListener('resize', this.handleResize);
    this.handleResize();
  }

  public handleResize = (): void => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // Automatically widen vertical FOV if the user plays in portrait on Android so the full arena fits comfortably!
    this.camera.fov = aspect < 1.0 ? 62 : aspect < 1.4 ? 52 : 45;
    this.camera.updateProjectionMatrix();

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h);
    this.post.resize(w, h, dpr);
  };

  public applySettings(settings: SaveData['settings']): void {
    this.post.setQuality(settings.graphics as GraphicsQuality);
    this.screenShakeEnabled = settings.screenShake;
    this.autoAimTouch = settings.autoAimTouch;
  }

  public configureRunFromSave(save: SaveData, preserveExistingBoons = false): void {
    if (!preserveExistingBoons) {
      this.runModifiers = createDefaultModifiers();
      this.shardsEarnedThisRun = 0;
      this.killsThisRun = 0;
      this.parriesThisRun = 0;
      this.chronoBreachesThisRun = 0;
    }

    const hpLvl = save.metaLevels.neural_plating ?? 0;
    const dmgLvl = save.metaLevels.eidolon_honing ?? 0;
    const dashLvl = save.metaLevels.synapse_capacitors ?? 0;
    const chronoLvl = save.metaLevels.chrono_anchor ?? 0;

    if (!preserveExistingBoons) {
      this.runModifiers.maxHpBonus += hpLvl * 25;
      this.runModifiers.damageMultiplier += dmgLvl * 0.12;
      this.runModifiers.dashCooldownMultiplier *= Math.max(0.5, 1 - dashLvl * 0.08);
      this.runModifiers.chronoDurationBonus += chronoLvl * 0.45;
      if (save.humanityScore > 0) this.runModifiers.alignmentAura = 'cyan';
      else if (save.humanityScore < 0) this.runModifiers.alignmentAura = 'crimson';
    }

    this.maxDashCharges = dashLvl >= 3 ? 3 : 2;
    this.dashCharges = this.maxDashCharges;
    this.playerMaxHp = 125 + this.runModifiers.maxHpBonus;
    this.playerHp = this.playerMaxHp;
    this.syncBladeAura();
  }

  public refreshModifiersStats(): void {
    const prevMax = this.playerMaxHp;
    this.playerMaxHp = 125 + this.runModifiers.maxHpBonus;
    if (this.playerMaxHp > prevMax) {
      this.playerHp += this.playerMaxHp - prevMax;
    }
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + Math.round(this.playerMaxHp * 0.25));
    this.syncBladeAura();
  }

  private syncBladeAura(): void {
    const aura = this.runModifiers.alignmentAura;
    const cyanMat = this.playerRig.bladeCyan.material as THREE.MeshBasicMaterial;
    const crimMat = this.playerRig.bladeCrimson.material as THREE.MeshBasicMaterial;
    const haloMat = this.playerRig.groundHalo.material as THREE.MeshBasicMaterial;

    if (aura === 'cyan') {
      cyanMat.color.setHex(0x00f0ff);
      crimMat.color.setHex(0x38bdf8);
      this.playerRig.bladeLight.color.setHex(0x00f0ff);
      haloMat.color.setHex(0x00f0ff);
    } else if (aura === 'crimson') {
      cyanMat.color.setHex(0xff1e56);
      crimMat.color.setHex(0xfbbf24);
      this.playerRig.bladeLight.color.setHex(0xff1e56);
      haloMat.color.setHex(0xff1e56);
    } else {
      cyanMat.color.setHex(0x00f0ff);
      crimMat.color.setHex(0xff1e56);
      this.playerRig.bladeLight.color.setHex(0x00f0ff);
      haloMat.color.setHex(0x00f0ff);
    }
  }

  public startActWaves(actTitle: string, waves: SectorWave[]): void {
    this.mode = 'story';
    this.activeActTitle = actTitle;
    this.activeWaves = waves;
    this.currentWaveIdx = 0;
    this.playerHp = this.playerMaxHp;
    this.overdrive = Math.max(this.overdrive, 35);
    this.loadWave(waves[0]);
    this.isCombatRunning = true;
  }

  public advanceToNextWave(): boolean {
    if (this.mode === 'endless') {
      this.endlessWaveNum++;
      this.loadWave(this.generateEndlessWave(this.endlessWaveNum));
      this.isCombatRunning = true;
      return true;
    }
    this.currentWaveIdx++;
    if (this.currentWaveIdx >= this.activeWaves.length) {
      this.isCombatRunning = false;
      return false;
    }
    this.loadWave(this.activeWaves[this.currentWaveIdx]);
    this.isCombatRunning = true;
    return true;
  }

  public startEndlessMode(save: SaveData): void {
    this.mode = 'endless';
    this.configureRunFromSave(save, false);
    this.endlessWaveNum = 1;
    this.activeActTitle = 'ABYSSAL LOOM // ENDLESS SURVIVAL';
    this.overdrive = 50;
    this.loadWave(this.generateEndlessWave(1));
    this.isCombatRunning = true;
  }

  private generateEndlessWave(waveNum: number): SectorWave {
    const themes: SectorWave['arenaTheme'][] = [
      'slums_rooftop',
      'clockwork_clinic',
      'neon_cathedral',
      'orbital_elevator',
      'loom_singularity',
    ];
    const theme = themes[(waveNum - 1) % themes.length];
    if (waveNum % 5 === 0) {
      const bosses: { arch: EnemyArchetype; id: CharacterId; label: string }[] = [
        { arch: 'boss_vane', id: 'vane', label: 'Echo of Vane' },
        { arch: 'boss_nyxia', id: 'nyxia', label: 'Echo of Nyxia' },
        { arch: 'boss_malakai', id: 'malakai', label: 'Echo of Malakai' },
      ];
      const pick = bosses[Math.floor(waveNum / 5 - 1) % bosses.length];
      return {
        id: `endless_${waveNum}`,
        name: `ABYSSAL FLOOR ${waveNum} // BOSS ANOMALY`,
        subtitle: pick.label,
        arenaTheme: theme,
        isBoss: true,
        bossId: pick.id,
        spawns: [
          { archetype: pick.arch, count: 1 },
          { archetype: 'hound', count: Math.min(4, Math.floor(waveNum / 5)), delaySeconds: 4 },
        ],
      };
    }

    return {
      id: `endless_${waveNum}`,
      name: `ABYSSAL FLOOR ${waveNum}`,
      subtitle: 'Survive the Memory Storm',
      arenaTheme: theme,
      spawns: [
        { archetype: 'hound', count: 3 + Math.floor(waveNum * 0.7) },
        { archetype: 'warden', count: 1 + Math.floor(waveNum * 0.5), delaySeconds: 1.5 },
        ...(waveNum >= 2 ? [{ archetype: 'aegis' as const, count: 1 + Math.floor(waveNum / 3), delaySeconds: 2.5 }] : []),
        ...(waveNum >= 3 ? [{ archetype: 'wraith' as const, count: 1 + Math.floor(waveNum / 3), delaySeconds: 3.5 }] : []),
      ],
    };
  }

  public setCombatPaused(paused: boolean): void {
    this.isCombatRunning = !paused;
  }

  public setBackdropShowcaseTheme(theme: SectorWave['arenaTheme']): void {
    this.isCombatRunning = false;
    this.clearArenaEntities();
    this.arena.applyTheme(theme);
    this.playerPos.set(0, 0, 3.2);
    this.playerRotY = Math.PI * 0.85;
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;
  }

  private clearArenaEntities(): void {
    for (const e of this.enemies) {
      this.scene.remove(e.rig.root);
    }
    this.enemies = [];
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
    }
    this.projectiles = [];
    this.pendingSpawns = [];
    this.vfx.clearAll();
  }

  private loadWave(wave: SectorWave): void {
    this.clearArenaEntities();
    this.arena.applyTheme(wave.arenaTheme);
    this.playerPos.set(0, 0, 5.5);
    this.playerVel.set(0, 0, 0);
    this.playerRotY = Math.PI; // Face north toward bosses/spawns
    this.chronoTimer = 0;
    this.waveClearDelay = 0;
    this.waveClearedTriggered = false;
    this.triggeredBarks.clear();
    this.currentWaveBarks = wave.barks ?? [];

    this.sound.setMood(wave.isBoss ? 'boss' : 'combat');
    this.sound.setTimeDilationFilter(false);

    for (const group of wave.spawns) {
      for (let i = 0; i < group.count; i++) {
        const delay = (group.delaySeconds ?? 0) + (group.archetype.startsWith('boss_') ? 0 : i * 0.35);
        if (delay <= 0.01) {
          this.spawnEnemy(group.archetype);
        } else {
          this.pendingSpawns.push({ archetype: group.archetype, delay });
        }
      }
    }

    this.triggerBark('start');
  }

  private triggerBark(trigger: CombatBark['trigger']): void {
    if (this.triggeredBarks.has(trigger)) return;
    const found = this.currentWaveBarks.find((b) => b.trigger === trigger);
    if (found) {
      this.triggeredBarks.add(trigger);
      this.callbacks.onBark(found.speaker, found.text);
    }
  }

  private spawnEnemy(archetype: EnemyArchetype): void {
    const rig = createEnemyRig(archetype);
    const isBoss = archetype.startsWith('boss_');

    let x = (Math.random() - 0.5) * (ARENA_HALF_WIDTH * 1.55);
    let z = -ARENA_HALF_DEPTH * 0.68 + (Math.random() - 0.5) * 4.5;
    if (isBoss) {
      x = 0;
      z = -5.5;
    } else if (this.playerPos.distanceTo(new THREE.Vector3(x, 0, z)) < 5.5) {
      z = -this.playerPos.z * 0.7;
    }

    const endlessScale = this.mode === 'endless' ? 1 + (this.endlessWaveNum - 1) * 0.14 : 1;

    let maxHp = 75;
    let speed = 5.6;
    let radius = 0.72;
    let contactDamage = 14;
    let bossId: CharacterId | undefined;

    switch (archetype) {
      case 'hound':
        maxHp = 68;
        speed = 6.9;
        contactDamage = 14;
        break;
      case 'warden':
        maxHp = 82;
        speed = 4.1;
        contactDamage = 12;
        break;
      case 'aegis':
        maxHp = 155;
        speed = 3.2;
        radius = 1.05;
        contactDamage = 20;
        break;
      case 'wraith':
        maxHp = 78;
        speed = 5.0;
        contactDamage = 16;
        break;
      case 'boss_vane':
        maxHp = 680;
        speed = 5.2;
        radius = 1.25;
        contactDamage = 22;
        bossId = 'vane';
        break;
      case 'boss_nyxia':
        maxHp = 820;
        speed = 6.4;
        radius = 1.2;
        contactDamage = 24;
        bossId = 'nyxia';
        break;
      case 'boss_malakai':
        maxHp = 1080;
        speed = 4.8;
        radius = 1.45;
        contactDamage = 26;
        bossId = 'malakai';
        break;
    }

    maxHp = Math.round(maxHp * endlessScale);

    const pos = new THREE.Vector3(x, 0, z);
    rig.root.position.copy(pos);
    this.scene.add(rig.root);
    this.vfx.spawnShockwave(pos, isBoss ? 4.5 : 1.8, isBoss ? 0xfbbf24 : 0xff1e56, 0.35);

    this.enemies.push({
      id: this.nextEnemyId++,
      archetype,
      rig,
      pos,
      vel: new THREE.Vector3(),
      rotY: 0,
      hp: maxHp,
      maxHp,
      radius,
      speed,
      contactDamage,
      shieldActive: archetype === 'aegis',
      isBoss,
      bossId,
      bossPhase: 1,
      aiTimer: 0.5 + Math.random() * 0.6,
      attackCooldown: isBoss ? 1.3 : 1.2 + Math.random() * 0.8,
      windupTimer: 0,
      windupType: 'none',
      hitFlashTimer: 0,
      staggerTimer: 0,
    });
  }

  public step(rawDt: number, input: ActionTriggerState, shardBonusMultiplier = 1): void {
    const dt = Math.min(0.05, rawDt);

    // Showcase idle animation on menus/cutscenes
    if (!this.isCombatRunning) {
      this.arena.update(dt * 0.65, dt);
      this.vfx.update(dt);
      const t = performance.now() * 0.002;
      this.playerRig.seraWisp.position.y = 2.05 + Math.sin(t * 1.8) * 0.14;
      this.playerRig.seraWisp.rotation.y += dt * 1.6;
      this.camera.position.lerp(new THREE.Vector3(2.2, 11.5, 13.5), Math.min(1, dt * 2.5));
      this.camera.lookAt(0, 1.4, -2);
      this.post.render(dt, false);
      return;
    }

    // Impact Hit-Stop freeze frames for visceral crunch!
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.post.render(dt * 0.1, this.chronoTimer > 0);
      return;
    }

    // Time-dilation calculation (Chrono-Breach slows enemies & bullets to 20% while Kaelen moves at 112%!)
    const chronoActive = this.chronoTimer > 0;
    if (chronoActive) {
      this.chronoTimer = Math.max(0, this.chronoTimer - dt);
      if (this.chronoTimer <= 0) {
        this.sound.setTimeDilationFilter(false);
      }
    }
    const worldDt = chronoActive ? dt * 0.2 : dt;
    const playerDt = chronoActive ? dt * 1.12 : dt;

    // Pending wave spawns
    for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
      this.pendingSpawns[i].delay -= worldDt;
      if (this.pendingSpawns[i].delay <= 0) {
        this.spawnEnemy(this.pendingSpawns[i].archetype);
        this.pendingSpawns.splice(i, 1);
      }
    }

    this.updatePlayer(playerDt, input, shardBonusMultiplier);
    this.updateEnemies(worldDt, shardBonusMultiplier);
    this.updateProjectiles(worldDt, playerDt, shardBonusMultiplier);
    this.checkWaveCompletion(dt);

    // Style & music intensity decay
    if (this.comboMeterTimer > 0) {
      this.comboMeterTimer -= dt;
      if (this.comboMeterTimer <= 0) this.hitCountCombo = 0;
    }
    if (this.styleDecayTimer > 0) {
      this.styleDecayTimer -= dt;
    } else {
      this.stylePoints = Math.max(0, this.stylePoints - dt * 14);
    }
    this.sound.setCombatIntensity(Math.min(1, this.stylePoints / 120));

    // Arena, VFX, Dynamic Camera & Post-Processing
    this.arena.update(worldDt, dt);
    this.vfx.update(dt);
    this.updateCamera(dt);
    this.post.render(dt, chronoActive);
  }

  private updatePlayer(dt: number, input: ActionTriggerState, shardMult: number): void {
    // Recharge Dash Charges
    if (this.dashCharges < this.maxDashCharges) {
      const cd = 1.45 * this.runModifiers.dashCooldownMultiplier;
      this.dashRechargeTimer += dt;
      if (this.dashRechargeTimer >= cd) {
        this.dashRechargeTimer = 0;
        this.dashCharges++;
      }
    }

    this.slashCooldown = Math.max(0, this.slashCooldown - dt);
    this.slashAnimTimer = Math.max(0, this.slashAnimTimer - dt);
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    if (this.comboResetTimer <= 0) this.comboStep = 0;

    this.parryActiveTimer = Math.max(0, this.parryActiveTimer - dt);
    this.parryCooldownTimer = Math.max(0, this.parryCooldownTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    // Trigger ULTIMATE: EIDOLON OVERDRIVE (Dimensional Sever)
    if (input.ultimatePressed && this.overdrive >= 100) {
      this.executeDimensionalSever(shardMult);
    }

    // Trigger CHRONO-DASH
    if (input.dashPressed && this.dashCharges > 0 && this.dashActiveTimer <= 0) {
      this.executeChronoDash(input.moveX, input.moveZ, shardMult);
    }

    // Trigger AETHER PARRY
    if (input.parryPressed && this.parryCooldownTimer <= 0) {
      this.executeParry(shardMult);
    }

    // Trigger KATANA SLASH COMBO
    if (input.slashPressed && this.slashCooldown <= 0) {
      this.executeKatanaSlash(input, shardMult);
    }

    // Movement physics
    if (this.dashActiveTimer > 0) {
      this.dashActiveTimer -= dt;
      this.playerPos.addScaledVector(this.dashDir, 27.5 * dt);
      if (Math.random() < 0.55) {
        this.vfx.spawnDashAfterimage(this.playerPos, this.playerRotY, false);
      }
    } else {
      const moveSpeed = 9.4;
      this.playerVel.set(input.moveX * moveSpeed, 0, input.moveZ * moveSpeed);
      this.playerPos.addScaledVector(this.playerVel, dt);

      if (Math.hypot(input.moveX, input.moveZ) > 0.1 && this.slashAnimTimer <= 0.05) {
        const targetRot = Math.atan2(input.moveX, input.moveZ);
        this.playerRotY = this.lerpAngle(this.playerRotY, targetRot, Math.min(1, dt * 16));
      }
    }

    // Clamp to Arena bounds
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -ARENA_HALF_WIDTH + 0.9, ARENA_HALF_WIDTH - 0.9);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -ARENA_HALF_DEPTH + 0.9, ARENA_HALF_DEPTH - 0.9);

    // Animate Kaelen Rig
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;

    // Sword swing animation
    if (this.slashAnimTimer > 0) {
      const p = 1 - this.slashAnimTimer / 0.2;
      const swing = this.comboStep === 1 ? -1.4 + p * 2.8 : 1.4 - p * 2.8;
      this.playerRig.swordPivot.rotation.y = swing;
    } else {
      this.playerRig.swordPivot.rotation.y = THREE.MathUtils.lerp(this.playerRig.swordPivot.rotation.y, -0.35, dt * 12);
    }

    // Sera wisp orbits faster & glows gold when Overdrive is 100% ready!
    const now = performance.now() * 0.004;
    const ready = this.overdrive >= 100;
    this.playerRig.seraWisp.position.set(
      Math.cos(now * (ready ? 2.4 : 1.1)) * 0.72,
      2.05 + Math.sin(now * 2) * 0.14,
      Math.sin(now * (ready ? 2.4 : 1.1)) * 0.72
    );
    this.playerRig.seraWisp.scale.setScalar(ready ? 1.35 : 0.95);
  }

  private executeChronoDash(moveX: number, moveZ: number, shardMult: number): void {
    this.dashCharges--;
    this.dashActiveTimer = 0.17;
    this.invulnTimer = 0.3;

    if (Math.hypot(moveX, moveZ) > 0.1) {
      this.dashDir.set(moveX, 0, moveZ).normalize();
      this.playerRotY = Math.atan2(this.dashDir.x, this.dashDir.z);
    } else {
      this.dashDir.set(Math.sin(this.playerRotY), 0, Math.cos(this.playerRotY)).normalize();
    }

    this.sound.playDash();
    this.vfx.spawnDashAfterimage(this.playerPos, this.playerRotY, this.runModifiers.dashCloneDamage > 0);

    // Mirage Afterimage Boon explosion
    if (this.runModifiers.dashCloneDamage > 0) {
      const origin = this.playerPos.clone();
      this.vfx.spawnShockwave(origin, 3.4, 0xfbbf24, 0.32);
      for (const e of [...this.enemies]) {
        if (e.pos.distanceTo(origin) <= 3.6 + e.radius) {
          this.damageEnemy(e, this.runModifiers.dashCloneDamage, false, shardMult);
        }
      }
    }

    // Event Horizon Step Boon: Pull nearby enemies inward!
    if (this.runModifiers.singularityPullOnDash) {
      this.vfx.spawnShockwave(this.playerPos, 5.2, 0xc084fc, 0.36);
      for (const e of this.enemies) {
        const dist = e.pos.distanceTo(this.playerPos);
        if (dist < 6.5 && dist > 1.2 && !e.isBoss) {
          const pull = new THREE.Vector3().subVectors(this.playerPos, e.pos).normalize().multiplyScalar(2.4);
          e.pos.add(pull);
        }
      }
    }

    // CHECK PERFECT DODGE -> TRIGGER WITCH-TIME CHRONO-BREACH!
    let dangerNearby = false;
    for (const p of this.projectiles) {
      if (!p.fromPlayer && p.pos.distanceTo(this.playerPos) < 3.1) {
        dangerNearby = true;
        break;
      }
    }
    if (!dangerNearby) {
      for (const e of this.enemies) {
        if (e.windupTimer > 0 && e.windupTimer < 0.42 && e.pos.distanceTo(this.playerPos) < 4.5 + e.radius) {
          dangerNearby = true;
          break;
        }
      }
    }

    if (dangerNearby && this.chronoTimer <= 0.2) {
      this.triggerChronoBreach();
    }
  }

  private triggerChronoBreach(): void {
    this.chronoMaxDuration = 2.6 + this.runModifiers.chronoDurationBonus;
    this.chronoTimer = this.chronoMaxDuration;
    this.chronoBreachesThisRun++;
    this.addStylePoints(26);
    this.addOverdrive(18);
    this.sound.playChronoBreach();
    this.sound.setTimeDilationFilter(true);
    this.post.pulseChromatic(0.014);
    this.vfx.spawnShockwave(this.playerPos, 8.5, 0x00f0ff, 0.48);
    this.callbacks.onScreenFlash('rgba(0, 240, 255, 0.28)', 220);
    this.emitWorldText(this.playerPos, '⏳ CHRONO-BREACH!', 'chrono');
    this.triggerBark('chrono_breach');
  }

  private executeParry(shardMult: number): void {
    this.parryActiveTimer = 0.28;
    this.parryCooldownTimer = 0.72;
    const radius = 3.5 + this.runModifiers.parryShockwaveRadiusBonus;

    let reflectedCount = 0;
    for (const p of this.projectiles) {
      if (!p.fromPlayer && p.pos.distanceTo(this.playerPos) <= radius) {
        p.fromPlayer = true;
        p.piercing = true;
        p.damage = Math.round(p.damage * this.runModifiers.parryReflectMultiplier * 2.2);
        p.life = 2.5;

        // Aim reflected bolt straight at nearest enemy!
        const nearest = this.findNearestEnemy(p.pos, 40);
        if (nearest) {
          const dir = new THREE.Vector3().subVectors(nearest.pos, p.pos).setY(0).normalize();
          p.vel.copy(dir).multiplyScalar(28);
        } else {
          p.vel.negate().multiplyScalar(1.8);
        }
        (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(0x00f0ff);
        reflectedCount++;
      }
    }

    // Shatter nearby Aegis shields & stagger melee attackers!
    let staggeredMelee = false;
    for (const e of [...this.enemies]) {
      if (e.pos.distanceTo(this.playerPos) <= radius + e.radius) {
        if (e.shieldActive) {
          e.shieldActive = false;
          if (e.rig.shieldMesh) e.rig.shieldMesh.visible = false;
          this.emitWorldText(e.pos, 'SHIELD SHATTERED!', 'parry');
          staggeredMelee = true;
        }
        if (e.windupTimer > 0 && e.windupTimer < 0.45) {
          e.windupTimer = 0;
          e.staggerTimer = 1.25;
          this.damageEnemy(e, 34 * this.runModifiers.damageMultiplier, true, shardMult);
          staggeredMelee = true;
        } else {
          const push = new THREE.Vector3().subVectors(e.pos, this.playerPos).setY(0).normalize();
          if (!e.isBoss) e.pos.addScaledVector(push, 1.35);
        }
      }
    }

    const perfect = reflectedCount > 0 || staggeredMelee;
    this.sound.playParry(perfect);
    this.vfx.spawnShockwave(this.playerPos, radius, perfect ? 0xfbbf24 : 0x38bdf8, 0.28);

    if (perfect) {
      this.parriesThisRun++;
      this.invulnTimer = Math.max(this.invulnTimer, 0.35);
      this.hitStopTimer = 0.055;
      this.camShake = 0.38;
      this.post.pulseChromatic(0.012);
      this.addStylePoints(30);
      this.addOverdrive(22);
      this.parryCooldownTimer = 0.25; // Instant reset reward on perfect parry!
      this.emitWorldText(this.playerPos, '⚡ PERFECT PARRY!', 'parry');
    }
  }

  private executeKatanaSlash(input: ActionTriggerState, shardMult: number): void {
    const step = this.comboStep;
    this.comboStep = (this.comboStep + 1) % 3;
    this.comboResetTimer = 0.95;
    this.slashCooldown = step === 2 ? 0.28 : 0.17;
    this.slashAnimTimer = 0.2;

    // Determine facing: auto-aim snap on touch/keyboard or cursor aim on mouse
    const nearest = this.findNearestEnemy(this.playerPos, 6.2);
    if (this.autoAimTouch && nearest && (input.isTouchActive || input.aimAngle === null)) {
      this.playerRotY = Math.atan2(nearest.pos.x - this.playerPos.x, nearest.pos.z - this.playerPos.z);
    } else if (input.aimAngle !== null) {
      this.playerRotY = input.aimAngle;
    } else if (Math.hypot(input.moveX, input.moveZ) > 0.1) {
      this.playerRotY = Math.atan2(input.moveX, input.moveZ);
    }

    // Forward katana lunge step
    const forward = new THREE.Vector3(Math.sin(this.playerRotY), 0, Math.cos(this.playerRotY));
    this.playerPos.addScaledVector(forward, step === 2 ? 0.95 : 0.55);

    this.sound.playSlash(step);
    this.vfx.spawnSlashArc(this.playerPos, this.playerRotY, step, this.runModifiers.alignmentAura);

    // Crescent Blade-Wave Projectile on 3rd finisher if unlocked!
    if (step === 2 && this.runModifiers.bladeWaveProjectile) {
      this.spawnSwordWave(this.playerPos, forward);
    }

    const reach = step === 2 ? 3.85 : 3.35;
    const coneCos = step === 2 ? -1.0 : -0.15; // 3rd hit is a full 360° vortex slash!
    const baseDmg = (step === 2 ? 46 : step === 1 ? 31 : 25) * this.runModifiers.damageMultiplier;

    let landedHit = false;
    for (const e of [...this.enemies]) {
      const toEnemy = new THREE.Vector3().subVectors(e.pos, this.playerPos).setY(0);
      const dist = toEnemy.length();
      if (dist > reach + e.radius) continue;
      const dot = dist > 0.01 ? forward.dot(toEnemy.clone().normalize()) : 1;
      if (dot < coneCos) continue;

      // Check frontal Aegis Riot Shield
      if (e.shieldActive) {
        const enemyForward = new THREE.Vector3(Math.sin(e.rotY), 0, Math.cos(e.rotY));
        const toPlayer = toEnemy.clone().negate().normalize();
        if (enemyForward.dot(toPlayer) > 0.25) {
          this.sound.playParry(false);
          this.vfx.spawnSparks(e.pos, 8, 0x38bdf8, 8);
          this.emitWorldText(e.pos, 'BLOCKED — FLANK OR PARRY!', 'normal');
          continue;
        }
      }

      const isCrit = Math.random() < this.runModifiers.critChance || this.chronoTimer > 0;
      const finalDmg = Math.round(baseDmg * (isCrit ? this.runModifiers.critMultiplier : 1));
      this.damageEnemy(e, finalDmg, isCrit, shardMult);
      landedHit = true;

      // Chain-Lightning Boon!
      if (this.runModifiers.chainLightningDamage > 0) {
        let jumps = 0;
        for (const other of [...this.enemies]) {
          if (other.id !== e.id && other.pos.distanceTo(e.pos) < 6.5 && jumps < 3) {
            this.vfx.spawnChainLightning(e.pos, other.pos, 0x00f0ff);
            this.damageEnemy(other, this.runModifiers.chainLightningDamage, false, shardMult);
            jumps++;
          }
        }
      }
    }

    if (landedHit) {
      this.camZoomKick = step === 2 ? 0.55 : 0.22;
      if (step === 2) {
        this.hitStopTimer = 0.042;
        this.camShake = 0.28;
      }
    }
  }

  private spawnSwordWave(origin: THREE.Vector3, dir: THREE.Vector3): void {
    const geo = new THREE.TorusGeometry(0.95, 0.09, 8, 20, Math.PI);
    const mat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.rotation.z = -Math.atan2(dir.x, dir.z);
    const pos = origin.clone().addScaledVector(dir, 1.1);
    pos.y = 1.05;
    mesh.position.copy(pos);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      pos,
      vel: dir.clone().multiplyScalar(22),
      radius: 1.15,
      damage: Math.round(44 * this.runModifiers.damageMultiplier),
      fromPlayer: true,
      piercing: true,
      life: 1.4,
      colorHex: 0x00f0ff,
    });
  }

  private executeDimensionalSever(shardMult: number): void {
    this.overdrive = 0;
    this.invulnTimer = 1.1;
    this.hitStopTimer = 0.09;
    this.camShake = 0.75;

    this.sound.playUltimateSever();
    this.post.triggerSeverFlash();
    this.callbacks.onScreenFlash('rgba(0, 240, 255, 0.52)', 340);
    this.emitWorldText(this.playerPos, '⚔️ EIDOLON OVERDRIVE: DIMENSIONAL SEVER!', 'chrono');

    // Clear all hostile projectiles in the arena!
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      if (!this.projectiles[i].fromPlayer) {
        this.scene.remove(this.projectiles[i].mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Strike every enemy across the arena with Judgement-Cut slashes!
    const targets = [...this.enemies];
    let lastPos = this.playerPos.clone();
    for (const e of targets) {
      e.shieldActive = false;
      if (e.rig.shieldMesh) e.rig.shieldMesh.visible = false;
      this.vfx.spawnChainLightning(lastPos, e.pos, 0x00f0ff);
      this.vfx.spawnShockwave(e.pos, 3.2, 0xff1e56, 0.42);
      this.vfx.spawnSparks(e.pos, 18, 0x00f0ff, 14);
      const ultDmg = Math.round((e.isBoss ? 185 : 240) * this.runModifiers.damageMultiplier);
      this.damageEnemy(e, ultDmg, true, shardMult);
      lastPos = e.pos.clone();
    }
    this.addStylePoints(45);
  }

  private damageEnemy(e: EnemyEntity, amount: number, isCrit: boolean, shardMult: number): void {
    if (e.hp <= 0) return;
    e.hp = Math.max(0, e.hp - amount);
    e.hitFlashTimer = 0.11;
    if (!e.isBoss) e.staggerTimer = Math.max(e.staggerTimer, 0.18);

    this.hitCountCombo++;
    this.comboMeterTimer = 3.4;
    this.addStylePoints(isCrit ? 11 : 7);
    this.addOverdrive(isCrit ? 7.5 : 5);

    this.sound.playHitImpact(isCrit);
    this.vfx.spawnSparks(e.pos, isCrit ? 14 : 8, isCrit ? 0xfbbf24 : 0x00f0ff, isCrit ? 12 : 8);
    this.emitWorldText(e.pos, isCrit ? `${amount}!` : `${amount}`, isCrit ? 'crit' : 'normal');

    // Boss Mid-Fight Story Barks & Phase 2 Transitions!
    if (e.isBoss && e.hp > 0 && e.hp <= e.maxHp * 0.5 && e.bossPhase === 1) {
      e.bossPhase = 2;
      this.post.pulseChromatic(0.016);
      this.camShake = 0.55;
      this.vfx.spawnShockwave(e.pos, 9.5, 0xff1e56, 0.55);
      this.triggerBark(e.archetype === 'boss_malakai' ? 'phase_two' : 'half_hp');

      // Archon Malakai summons Shadow Echoes in Phase 2!
      if (e.archetype === 'boss_malakai') {
        this.spawnEnemy('hound');
        this.spawnEnemy('wraith');
      } else if (e.archetype === 'boss_nyxia') {
        this.spawnEnemy('wraith');
      }
    }

    if (e.hp <= 0) {
      this.killEnemy(e, shardMult);
    }
  }

  private killEnemy(e: EnemyEntity, shardMult: number): void {
    const idx = this.enemies.indexOf(e);
    if (idx !== -1) this.enemies.splice(idx, 1);
    this.scene.remove(e.rig.root);

    this.killsThisRun++;
    const baseShards = e.isBoss ? 55 : e.archetype === 'aegis' ? 11 : 7;
    const gained = Math.round(baseShards * shardMult);
    this.shardsEarnedThisRun += gained;

    this.vfx.spawnShockwave(e.pos, e.isBoss ? 7.5 : 2.6, e.isBoss ? 0xfbbf24 : 0xff1e56, e.isBoss ? 0.6 : 0.32);
    this.vfx.spawnSparks(e.pos, e.isBoss ? 42 : 18, e.isBoss ? 0xfbbf24 : 0xff1e56, 14);
    this.addStylePoints(e.isBoss ? 60 : 14);

    if (e.isBoss) {
      this.hitStopTimer = 0.14;
      this.camShake = 0.8;
      this.post.pulseChromatic(0.018);
      this.callbacks.onScreenFlash('rgba(251, 191, 36, 0.42)', 380);
    }

    if (this.runModifiers.lifestealOnKill > 0 && this.playerHp < this.playerMaxHp) {
      const heal = this.runModifiers.lifestealOnKill;
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + heal);
      this.emitWorldText(this.playerPos, `+${heal} HP`, 'heal');
    }
  }

  private updateEnemies(dt: number, _shardMult: number): void {
    for (const e of this.enemies) {
      // Hit-flash material feedback
      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer -= dt;
        const flashing = e.hitFlashTimer > 0;
        for (const m of e.rig.hitFlashMeshes) {
          m.emissive.setHex(flashing ? 0xffffff : 0x000000);
          m.emissiveIntensity = flashing ? 0.9 : 0.25;
        }
      }

      // Animate boss ornaments (surgical arms, laser halo, cosmic memory rings)
      e.rig.ornaments.forEach((obj, idx) => {
        if (e.archetype === 'boss_nyxia') {
          obj.rotation.z += dt * (e.bossPhase === 2 ? 3.4 : 1.8);
        } else if (e.archetype === 'boss_malakai') {
          obj.rotation.y += dt * (1.1 + idx * 0.45) * (idx % 2 === 0 ? 1 : -1);
          obj.rotation.x += dt * 0.5;
        } else if (e.archetype === 'wraith') {
          obj.rotation.x += dt * 2.2;
        }
      });

      if (e.staggerTimer > 0) {
        e.staggerTimer -= dt;
        e.rig.root.position.copy(e.pos);
        continue;
      }

      const toPlayer = new THREE.Vector3().subVectors(this.playerPos, e.pos).setY(0);
      const dist = Math.max(0.001, toPlayer.length());
      const dir = toPlayer.clone().divideScalar(dist);
      e.rotY = this.lerpAngle(e.rotY, Math.atan2(dir.x, dir.z), Math.min(1, dt * 8));

      // Handle active attack windups
      if (e.windupTimer > 0) {
        e.windupTimer -= dt;
        if (e.rig.telegraphRing) {
          const pulse = 1 + Math.sin(performance.now() * 0.035) * 0.22;
          e.rig.telegraphRing.scale.setScalar(pulse);
        }
        if (e.windupTimer <= 0) {
          this.performEnemyAttack(e, dir);
          e.windupType = 'none';
          if (e.rig.telegraphRing) e.rig.telegraphRing.scale.setScalar(1);
        }
        e.rig.root.position.copy(e.pos);
        e.rig.root.rotation.y = e.rotY;
        continue;
      }

      e.attackCooldown -= dt;

      // Archetype AI movement & attack selection
      if (e.archetype === 'hound') {
        if (dist > 2.0) {
          e.pos.addScaledVector(dir, e.speed * dt);
        } else if (e.attackCooldown <= 0) {
          e.windupType = 'melee';
          e.windupTimer = 0.34;
          e.attackCooldown = 1.35;
        }
      } else if (e.archetype === 'warden') {
        const preferred = 8.5;
        if (dist > preferred + 1.5) e.pos.addScaledVector(dir, e.speed * dt);
        else if (dist < preferred - 2.0) e.pos.addScaledVector(dir, -e.speed * 0.7 * dt);

        if (e.attackCooldown <= 0) {
          e.windupType = 'shoot';
          e.windupTimer = 0.38;
          e.attackCooldown = 1.95;
        }
      } else if (e.archetype === 'aegis') {
        if (dist > 2.5) {
          e.pos.addScaledVector(dir, e.speed * dt);
        } else if (e.attackCooldown <= 0) {
          e.windupType = 'slam';
          e.windupTimer = 0.52;
          e.attackCooldown = 2.4;
          this.vfx.spawnShockwave(e.pos, 3.6, 0xfbbf24, 0.5);
        }
      } else if (e.archetype === 'wraith') {
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          // Teleport to perimeter sniper perch
          e.pos.set(
            (Math.random() - 0.5) * (ARENA_HALF_WIDTH * 1.5),
            0,
            (Math.random() - 0.5) * (ARENA_HALF_DEPTH * 1.5)
          );
          this.vfx.spawnShockwave(e.pos, 1.8, 0xc084fc, 0.25);
          e.aiTimer = 4.2;
        }
        if (e.attackCooldown <= 0) {
          e.windupType = 'sniper';
          e.windupTimer = 0.62;
          e.attackCooldown = 2.6;
          this.vfx.spawnLaserSight(e.pos, this.playerPos, 0xc084fc, 0.6);
        }
      } else if (e.isBoss) {
        const phaseSpeedMult = e.bossPhase === 2 ? 1.28 : 1.0;
        if (dist > 4.2) {
          e.pos.addScaledVector(dir, e.speed * phaseSpeedMult * dt);
        }
        if (e.attackCooldown <= 0) {
          const roll = Math.random();
          if (roll < 0.38) {
            e.windupType = 'spiral';
            e.windupTimer = 0.45;
          } else if (roll < 0.72) {
            e.windupType = 'dash_slash';
            e.windupTimer = 0.42;
            this.vfx.spawnLaserSight(e.pos, this.playerPos, 0xff1e56, 0.4);
          } else {
            e.windupType = 'slam';
            e.windupTimer = 0.5;
            this.vfx.spawnShockwave(e.pos, 4.8, 0xfbbf24, 0.48);
          }
          e.attackCooldown = e.bossPhase === 2 ? 1.05 : 1.55;
        }
      }

      // Soft separation between enemies
      for (const other of this.enemies) {
        if (other.id === e.id) continue;
        const diff = new THREE.Vector3().subVectors(e.pos, other.pos).setY(0);
        const d = diff.length();
        const minSep = e.radius + other.radius + 0.3;
        if (d > 0.001 && d < minSep) {
          e.pos.addScaledVector(diff.divideScalar(d), (minSep - d) * 3 * dt);
        }
      }

      e.pos.x = THREE.MathUtils.clamp(e.pos.x, -ARENA_HALF_WIDTH + 1.1, ARENA_HALF_WIDTH - 1.1);
      e.pos.z = THREE.MathUtils.clamp(e.pos.z, -ARENA_HALF_DEPTH + 1.1, ARENA_HALF_DEPTH - 1.1);

      e.rig.root.position.copy(e.pos);
      e.rig.root.rotation.y = e.rotY;
    }
  }

  private performEnemyAttack(e: EnemyEntity, dirToPlayer: THREE.Vector3): void {
    const dist = e.pos.distanceTo(this.playerPos);

    if (e.windupType === 'melee') {
      e.pos.addScaledVector(dirToPlayer, 1.55);
      this.vfx.spawnSparks(e.pos, 6, 0xff1e56, 7);
      if (e.pos.distanceTo(this.playerPos) < 2.25) {
        this.hurtPlayer(e.contactDamage);
      }
    } else if (e.windupType === 'shoot') {
      this.spawnEnemyProjectile(e.pos, dirToPlayer, 13.5, 14, 0xff1e56);
    } else if (e.windupType === 'sniper') {
      this.spawnEnemyProjectile(e.pos, dirToPlayer, 23.0, 20, 0xc084fc);
    } else if (e.windupType === 'slam') {
      const slamRadius = e.isBoss ? 4.8 : 3.6;
      this.vfx.spawnShockwave(e.pos, slamRadius, 0xff1e56, 0.32);
      if (dist <= slamRadius) {
        this.hurtPlayer(e.contactDamage);
      }
    } else if (e.windupType === 'dash_slash') {
      // Boss lunges rapidly across the floor leaving sparks + firing flanking blades!
      e.pos.addScaledVector(dirToPlayer, Math.min(dist, 6.8));
      this.vfx.spawnShockwave(e.pos, 3.4, 0xff1e56, 0.28);
      if (e.pos.distanceTo(this.playerPos) < 2.9) {
        this.hurtPlayer(e.contactDamage);
      }
      const baseAngle = Math.atan2(dirToPlayer.x, dirToPlayer.z);
      for (let i = -1; i <= 1; i++) {
        const a = baseAngle + i * 0.28;
        this.spawnEnemyProjectile(
          e.pos,
          new THREE.Vector3(Math.sin(a), 0, Math.cos(a)),
          14.5,
          15,
          e.archetype === 'boss_vane' ? 0xfbbf24 : 0xff1e56
        );
      }
    } else if (e.windupType === 'spiral') {
      // Boss signature radial / fan bullet pattern (all parriable!)
      const count = e.archetype === 'boss_malakai' ? (e.bossPhase === 2 ? 12 : 9) : e.bossPhase === 2 ? 8 : 6;
      const baseAngle = Math.atan2(dirToPlayer.x, dirToPlayer.z);
      for (let i = 0; i < count; i++) {
        const angle =
          e.archetype === 'boss_malakai'
            ? baseAngle + (i / count) * Math.PI * 2
            : baseAngle + ((i - (count - 1) / 2) / count) * 1.65;
        const col = e.archetype === 'boss_vane' ? 0xfbbf24 : e.archetype === 'boss_nyxia' ? 0xff1e56 : 0xc084fc;
        this.spawnEnemyProjectile(e.pos, new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)), 13.0, 16, col);
      }
    }
  }

  private spawnEnemyProjectile(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    speed: number,
    damage: number,
    colorHex: number
  ): void {
    const geo = new THREE.SphereGeometry(0.24, 10, 10);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const mesh = new THREE.Mesh(geo, mat);
    const pos = new THREE.Vector3(origin.x, 1.05, origin.z).addScaledVector(dir, 0.85);
    mesh.position.copy(pos);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      pos,
      vel: dir.clone().multiplyScalar(speed),
      radius: 0.34,
      damage,
      fromPlayer: false,
      piercing: false,
      life: 3.4,
      colorHex,
    });
  }

  private updateProjectiles(worldDt: number, playerDt: number, shardMult: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const stepDt = p.fromPlayer ? playerDt : worldDt;
      p.life -= stepDt;
      p.pos.addScaledVector(p.vel, stepDt);
      p.mesh.position.copy(p.pos);

      if (
        p.life <= 0 ||
        Math.abs(p.pos.x) > ARENA_HALF_WIDTH + 1.5 ||
        Math.abs(p.pos.z) > ARENA_HALF_DEPTH + 1.5
      ) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromPlayer) {
        let consumed = false;
        for (const e of [...this.enemies]) {
          if (e.pos.distanceTo(new THREE.Vector3(p.pos.x, 0, p.pos.z)) <= e.radius + p.radius) {
            this.damageEnemy(e, p.damage, true, shardMult);
            if (!p.piercing) {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          this.scene.remove(p.mesh);
          this.projectiles.splice(i, 1);
        }
      } else {
        const playerDist = Math.hypot(p.pos.x - this.playerPos.x, p.pos.z - this.playerPos.z);
        if (playerDist <= 0.68 + p.radius) {
          if (this.parryActiveTimer > 0) {
            // Auto-reflect if projectile hits active parry shield!
            p.fromPlayer = true;
            p.vel.negate().multiplyScalar(2.1);
            p.damage = Math.round(p.damage * this.runModifiers.parryReflectMultiplier * 2);
            (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(0x00f0ff);
            this.sound.playParry(true);
            this.emitWorldText(this.playerPos, '⚡ REFLECTED!', 'parry');
          } else if (this.invulnTimer <= 0) {
            this.hurtPlayer(p.damage);
            this.scene.remove(p.mesh);
            this.projectiles.splice(i, 1);
          }
        }
      }
    }
  }

  private hurtPlayer(amount: number): void {
    if (this.invulnTimer > 0 || this.playerHp <= 0) return;
    this.playerHp = Math.max(0, this.playerHp - amount);
    this.invulnTimer = 0.68;
    this.stylePoints = Math.max(0, this.stylePoints - 28);
    this.hitCountCombo = 0;

    this.sound.playPlayerHurt();
    this.camShake = 0.52;
    this.post.pulseChromatic(0.015);
    this.callbacks.onScreenFlash('rgba(255, 30, 86, 0.38)', 260);
    this.vfx.spawnSparks(this.playerPos, 14, 0xff1e56, 10);

    if (this.playerHp > 0 && this.playerHp <= this.playerMaxHp * 0.35) {
      this.triggerBark('low_player_hp');
    }

    if (this.playerHp <= 0) {
      this.isCombatRunning = false;
      this.callbacks.onPlayerDefeated();
    }
  }

  private checkWaveCompletion(dt: number): void {
    if (this.waveClearedTriggered || this.playerHp <= 0) return;
    if (this.enemies.length === 0 && this.pendingSpawns.length === 0) {
      this.waveClearDelay += dt;
      if (this.waveClearDelay >= 0.95) {
        this.waveClearedTriggered = true;
        this.isCombatRunning = false;
        const isActComplete = this.mode === 'story' && this.currentWaveIdx >= this.activeWaves.length - 1;
        this.callbacks.onWaveCleared(isActComplete);
      }
    }
  }

  private updateCamera(dt: number): void {
    // Frame player + active boss slightly biased toward center for crisp mobile visibility
    let focusX = this.playerPos.x * 0.58;
    let focusZ = this.playerPos.z * 0.55;
    const boss = this.enemies.find((e) => e.isBoss);
    if (boss) {
      focusX = (this.playerPos.x + boss.pos.x) * 0.34;
      focusZ = (this.playerPos.z + boss.pos.z) * 0.34;
    }

    this.camZoomKick = Math.max(0, this.camZoomKick - dt * 2.5);
    // Dramatic 3/4 cyber-action angle that showcases both Kaelen's 3D silhouette AND The Loom Singularity on the horizon!
    const targetPos = new THREE.Vector3(focusX, 11.4 - this.camZoomKick * 1.2, focusZ + 15.6 - this.camZoomKick * 1.3);

    if (this.camShake > 0) {
      this.camShake = Math.max(0, this.camShake - dt * 2.4);
      if (this.screenShakeEnabled) {
        targetPos.x += (Math.random() - 0.5) * this.camShake * 1.2;
        targetPos.y += (Math.random() - 0.5) * this.camShake * 0.8;
      }
    }

    this.camera.position.lerp(targetPos, Math.min(1, dt * 7.5));
    this.camera.lookAt(focusX, 2.1, focusZ - 4.8);
  }

  private addStylePoints(pts: number): void {
    this.stylePoints = Math.min(150, this.stylePoints + pts);
    this.styleDecayTimer = 3.2;
  }

  private addOverdrive(amount: number): void {
    this.overdrive = Math.min(100, this.overdrive + amount * this.runModifiers.overdriveGainMultiplier);
  }

  private findNearestEnemy(from: THREE.Vector3, maxRange: number): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestDist = maxRange;
    for (const e of this.enemies) {
      const d = e.pos.distanceTo(from);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private emitWorldText(
    worldPos: THREE.Vector3,
    text: string,
    style: 'normal' | 'crit' | 'parry' | 'heal' | 'chrono'
  ): void {
    const projected = worldPos.clone();
    projected.y += 2.1;
    projected.project(this.camera);
    const sx = (projected.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-projected.y * 0.5 + 0.5) * window.innerHeight;
    this.callbacks.onFloatingText(sx, sy, text, style);
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  public getHudSnapshot(): ActiveCombatHudSnapshot {
    let styleRank: ActiveCombatHudSnapshot['styleRank'] = 'D';
    if (this.stylePoints >= 130) styleRank = 'CHRONOS';
    else if (this.stylePoints >= 105) styleRank = 'SS';
    else if (this.stylePoints >= 80) styleRank = 'S';
    else if (this.stylePoints >= 55) styleRank = 'A';
    else if (this.stylePoints >= 32) styleRank = 'B';
    else if (this.stylePoints >= 15) styleRank = 'C';

    const bossEntity = this.enemies.find((e) => e.isBoss);
    let bossSnapshot: ActiveCombatHudSnapshot['boss'];
    if (bossEntity && bossEntity.bossId) {
      const profile = CHARACTERS[bossEntity.bossId];
      bossSnapshot = {
        name: profile.name,
        title: profile.title,
        portrait: profile.portrait,
        hp: bossEntity.hp,
        maxHp: bossEntity.maxHp,
        phase: bossEntity.bossPhase,
        shield: 0,
      };
    }

    const wave =
      this.mode === 'story'
        ? this.activeWaves[this.currentWaveIdx]
        : { name: `ABYSSAL FLOOR ${this.endlessWaveNum}` };

    const dashCd = 1.45 * this.runModifiers.dashCooldownMultiplier;

    return {
      hp: this.playerHp,
      maxHp: this.playerMaxHp,
      overdrive: Math.floor(this.overdrive),
      dashCharges: this.dashCharges,
      maxDashCharges: this.maxDashCharges,
      dashRechargeProgress: this.dashCharges < this.maxDashCharges ? this.dashRechargeTimer / dashCd : 1,
      parryCooldownRatio: Math.min(1, this.parryCooldownTimer / 0.72),
      comboCount: this.hitCountCombo,
      comboTimerRatio: Math.min(1, this.comboMeterTimer / 3.4),
      styleRank,
      stylePoints: Math.round(this.stylePoints),
      chronoActive: this.chronoTimer > 0,
      chronoRemainingRatio: this.chronoTimer > 0 ? this.chronoTimer / this.chronoMaxDuration : 0,
      shardsEarned: this.shardsEarnedThisRun,
      actTitle: this.activeActTitle,
      waveTitle: wave?.name ?? '',
      waveIndex: this.currentWaveIdx + 1,
      totalWaves: this.mode === 'story' ? this.activeWaves.length : 99,
      endlessWave: this.endlessWaveNum,
      boss: bossSnapshot,
    };
  }
}
