import * as THREE from 'three';
import type { SectorWave } from '../types/game';

export const ARENA_HALF_WIDTH = 17.5;
export const ARENA_HALF_DEPTH = 12.5;

interface ThemePalette {
  primaryNeon: number;
  secondaryNeon: number;
  fogColor: number;
  floorTint: number;
  rainColor: number;
  singularityScale: number;
}

const THEME_PALETTES: Record<SectorWave['arenaTheme'], ThemePalette> = {
  slums_rooftop: {
    primaryNeon: 0x00f0ff,
    secondaryNeon: 0xff1e56,
    fogColor: 0x050814,
    floorTint: 0x0b1222,
    rainColor: 0x5eead4,
    singularityScale: 1.0,
  },
  clockwork_clinic: {
    primaryNeon: 0xfbbf24,
    secondaryNeon: 0xff1e56,
    fogColor: 0x0d0808,
    floorTint: 0x171012,
    rainColor: 0xfde68a,
    singularityScale: 1.15,
  },
  neon_cathedral: {
    primaryNeon: 0xff1e56,
    secondaryNeon: 0xa855f7,
    fogColor: 0x0c0514,
    floorTint: 0x130b20,
    rainColor: 0xf472b6,
    singularityScale: 1.35,
  },
  orbital_elevator: {
    primaryNeon: 0x38bdf8,
    secondaryNeon: 0xf59e0b,
    fogColor: 0x040712,
    floorTint: 0x091326,
    rainColor: 0x7dd3fc,
    singularityScale: 1.7,
  },
  loom_singularity: {
    primaryNeon: 0xfbbf24,
    secondaryNeon: 0x00f0ff,
    fogColor: 0x06040f,
    floorTint: 0x100b1e,
    rainColor: 0xfef08a,
    singularityScale: 2.2,
  },
};

export class ArenaBuilder {
  public root = new THREE.Group();
  private floorMat!: THREE.MeshStandardMaterial;
  private gridEmissiveTexture!: THREE.CanvasTexture;
  private borderLines: THREE.Mesh[] = [];
  private pylonLights: THREE.Mesh[] = [];
  private rainPoints!: THREE.Points;
  private rainPositions!: Float32Array;
  private rainCount = 750;
  private loomGroup = new THREE.Group();
  private loomRing1!: THREE.Mesh;
  private loomRing2!: THREE.Mesh;
  private trafficCars: { mesh: THREE.Mesh; speed: number; baseZ: number }[] = [];
  private currentTheme: SectorWave['arenaTheme'] = 'slums_rooftop';

  constructor(private scene: THREE.Scene) {
    this.scene.add(this.root);
    this.buildHexFloor();
    this.buildArenaPerimeter();
    this.buildSkylineBackdrop();
    this.buildLoomSingularity();
    this.buildNeonRain();
    this.applyTheme('slums_rooftop');
  }

  private createHexCircuitTexture(primaryHex: string, secondaryHex: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle metallic tech tiles + glowing circuit traces
    ctx.strokeStyle = primaryHex;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.42;

    const step = 64;
    for (let x = 0; x <= 512; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Glowing diagonal circuit nodes
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = secondaryHex;
    for (let i = 0; i < 16; i++) {
      const gx = ((i * 137) % 8) * step;
      const gy = ((i * 97) % 8) * step;
      ctx.beginPath();
      ctx.moveTo(gx + 8, gy + 8);
      ctx.lineTo(gx + step - 8, gy + step - 8);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? primaryHex : secondaryHex;
      ctx.beginPath();
      ctx.arc(gx + step * 0.5, gy + step * 0.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 5);
    return tex;
  }

  private buildHexFloor(): void {
    this.gridEmissiveTexture = this.createHexCircuitTexture('#00f0ff', '#ff1e56');
    const geo = new THREE.PlaneGeometry(ARENA_HALF_WIDTH * 2, ARENA_HALF_DEPTH * 2, 1, 1);
    this.floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b1222,
      roughness: 0.24,
      metalness: 0.84,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: this.gridEmissiveTexture,
      emissiveIntensity: 0.55,
    });
    const floor = new THREE.Mesh(geo, this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.root.add(floor);

    // Center Chronos Medallion Inlay on the arena floor
    const ringGeo = new THREE.RingGeometry(3.4, 3.62, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    });
    const centerRing = new THREE.Mesh(ringGeo, ringMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.02;
    this.root.add(centerRing);

    // Underneath abyssal platform slab
    const slabGeo = new THREE.BoxGeometry(ARENA_HALF_WIDTH * 2 + 0.8, 3.5, ARENA_HALF_DEPTH * 2 + 0.8);
    const slabMat = new THREE.MeshStandardMaterial({
      color: 0x070a14,
      roughness: 0.5,
      metalness: 0.7,
    });
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.y = -1.78;
    this.root.add(slab);
  }

  private buildArenaPerimeter(): void {
    const w = ARENA_HALF_WIDTH;
    const d = ARENA_HALF_DEPTH;

    // Glowing energy barrier rails
    const railMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const horizGeo = new THREE.BoxGeometry(w * 2, 0.12, 0.12);
    const vertGeo = new THREE.BoxGeometry(0.12, 0.12, d * 2);

    const north = new THREE.Mesh(horizGeo, railMat.clone());
    north.position.set(0, 0.35, -d);
    const south = new THREE.Mesh(horizGeo, railMat.clone());
    south.position.set(0, 0.35, d);
    const west = new THREE.Mesh(vertGeo, railMat.clone());
    west.position.set(-w, 0.35, 0);
    const east = new THREE.Mesh(vertGeo, railMat.clone());
    east.position.set(w, 0.35, 0);

    this.borderLines.push(north, south, west, east);
    this.root.add(north, south, west, east);

    // Corner & mid-wall cybernetic obelisk pylons
    const pylonPositions = [
      [-w, -d],
      [w, -d],
      [-w, d],
      [w, d],
      [0, -d],
      [-w, 0],
      [w, 0],
    ];
    const bodyGeo = new THREE.BoxGeometry(0.75, 2.5, 0.75);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.85,
      roughness: 0.25,
    });
    const stripGeo = new THREE.BoxGeometry(0.22, 2.1, 0.82);

    for (const [px, pz] of pylonPositions) {
      const pylon = new THREE.Mesh(bodyGeo, bodyMat);
      pylon.position.set(px, 1.1, pz);
      this.root.add(pylon);

      const stripMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(px, 1.15, pz);
      this.pylonLights.push(strip);
      this.root.add(strip);
    }
  }

  private buildSkylineBackdrop(): void {
    // Distant towering Neo-Kashi megastructures around the abyss
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x060913,
      roughness: 0.7,
      metalness: 0.5,
    });

    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 1.35 - Math.PI * 1.18; // Concentrated behind & flanking camera view
      const radius = 29 + (i % 4) * 7.5;
      const tx = Math.cos(angle) * radius;
      const tz = Math.sin(angle) * radius - 6;
      if (tz > 14) continue; // Keep camera foreground unobstructed

      const bw = 3.2 + (i % 3) * 1.8;
      const bh = 18 + ((i * 7) % 24);
      const bd = 3.2 + ((i + 1) % 3) * 1.6;

      const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), towerMat);
      tower.position.set(tx, bh * 0.32 - 12, tz);
      this.root.add(tower);

      // Vertical neon billboard strip on skyscrapers
      const neonColor = i % 3 === 0 ? 0x00f0ff : i % 3 === 1 ? 0xff1e56 : 0xfbbf24;
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(0.45, bh * 0.65),
        new THREE.MeshBasicMaterial({ color: neonColor, side: THREE.DoubleSide })
      );
      strip.position.set(tx, bh * 0.36 - 11, tz + bd * 0.52);
      this.root.add(strip);
    }

    // Flying spinner traffic streaks in the abyss below
    const carGeo = new THREE.BoxGeometry(1.4, 0.14, 0.28);
    for (let i = 0; i < 16; i++) {
      const isEast = i % 2 === 0;
      const carMat = new THREE.MeshBasicMaterial({
        color: isEast ? 0x00f0ff : 0xff1e56,
      });
      const car = new THREE.Mesh(carGeo, carMat);
      const laneZ = -18 - (i % 5) * 4.5;
      const laneY = -3.5 - (i % 4) * 2.2;
      car.position.set((Math.random() - 0.5) * 70, laneY, laneZ);
      this.root.add(car);
      this.trafficCars.push({
        mesh: car,
        speed: (isEast ? 1 : -1) * (8 + (i % 5) * 3.2),
        baseZ: laneZ,
      });
    }
  }

  private buildLoomSingularity(): void {
    // Giant Orbital Black Hole Singularity ("THE LOOM") visible right above the northern horizon during combat!
    this.loomGroup.position.set(0, 7.8, -38);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(5.8, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0x020206 })
    );
    this.loomGroup.add(core);

    // Accretion Halo 1
    this.loomRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(8.8, 0.38, 16, 72),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    this.loomRing1.rotation.x = Math.PI * 0.36;
    this.loomRing1.rotation.y = 0.22;
    this.loomGroup.add(this.loomRing1);

    // Accretion Halo 2
    this.loomRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(11.4, 0.2, 12, 72),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff })
    );
    this.loomRing2.rotation.x = -Math.PI * 0.28;
    this.loomRing2.rotation.z = 0.4;
    this.loomGroup.add(this.loomRing2);

    this.root.add(this.loomGroup);
  }

  private buildNeonRain(): void {
    this.rainPositions = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 48;
      this.rainPositions[i * 3 + 1] = Math.random() * 24;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 36;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x5eead4,
      size: 0.16,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.rainPoints = new THREE.Points(geo, mat);
    this.root.add(this.rainPoints);
  }

  public applyTheme(theme: SectorWave['arenaTheme']): void {
    this.currentTheme = theme;
    const p = THEME_PALETTES[theme];

    this.scene.background = new THREE.Color(p.fogColor);
    this.scene.fog = new THREE.FogExp2(p.fogColor, 0.0155);

    const hex1 = '#' + p.primaryNeon.toString(16).padStart(6, '0');
    const hex2 = '#' + p.secondaryNeon.toString(16).padStart(6, '0');
    this.gridEmissiveTexture.dispose();
    this.gridEmissiveTexture = this.createHexCircuitTexture(hex1, hex2);
    this.floorMat.emissiveMap = this.gridEmissiveTexture;
    this.floorMat.color.setHex(p.floorTint);
    this.floorMat.needsUpdate = true;

    this.borderLines.forEach((line, idx) => {
      (line.material as THREE.MeshBasicMaterial).color.setHex(idx % 2 === 0 ? p.primaryNeon : p.secondaryNeon);
    });
    this.pylonLights.forEach((strip, idx) => {
      (strip.material as THREE.MeshBasicMaterial).color.setHex(idx % 2 === 0 ? p.primaryNeon : p.secondaryNeon);
    });

    (this.rainPoints.material as THREE.PointsMaterial).color.setHex(p.rainColor);
    this.loomGroup.scale.setScalar(p.singularityScale);
  }

  public update(worldDt: number, rawDt: number): void {
    // Rain freezes dramatically in mid-air when worldDt slows during Chrono-Breach!
    const fallDistance = 22 * worldDt;
    const windDrift = 3.2 * worldDt;
    for (let i = 0; i < this.rainCount; i++) {
      let y = this.rainPositions[i * 3 + 1] - fallDistance;
      let x = this.rainPositions[i * 3] - windDrift;
      if (y < 0) {
        y = 23 + Math.random() * 2;
        x = (Math.random() - 0.5) * 48;
      }
      this.rainPositions[i * 3] = x;
      this.rainPositions[i * 3 + 1] = y;
    }
    this.rainPoints.geometry.attributes.position.needsUpdate = true;

    // Singularity rings rotate ominously
    this.loomRing1.rotation.z += worldDt * 0.35;
    this.loomRing2.rotation.y -= worldDt * 0.48;

    // Distant flying cars streak across Neo-Kashi abyss
    for (const car of this.trafficCars) {
      car.mesh.position.x += car.speed * worldDt;
      if (car.mesh.position.x > 42) car.mesh.position.x = -42;
      if (car.mesh.position.x < -42) car.mesh.position.x = 42;
    }

    // Subtle floor circuit pulse
    this.floorMat.emissiveIntensity = 0.48 + Math.sin(performance.now() * 0.003 + rawDt) * 0.1;
  }
}
