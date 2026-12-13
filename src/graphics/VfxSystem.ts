import * as THREE from 'three';

interface TransientMesh {
  mesh: THREE.Object3D;
  age: number;
  lifetime: number;
  onUpdate: (t: number, dt: number) => void;
}

interface SparkParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  color: THREE.Color;
}

export class VfxSystem {
  public root = new THREE.Group();
  private transients: TransientMesh[] = [];

  // High-performance batched spark particles
  private maxSparks = 360;
  private sparks: SparkParticle[] = [];
  private sparkPositions: Float32Array;
  private sparkColors: Float32Array;
  private sparkPoints: THREE.Points;

  constructor(scene: THREE.Scene) {
    scene.add(this.root);

    this.sparkPositions = new Float32Array(this.maxSparks * 3);
    this.sparkColors = new Float32Array(this.maxSparks * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.sparkColors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.28,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkPoints = new THREE.Points(geo, mat);
    this.sparkPoints.frustumCulled = false;
    this.root.add(this.sparkPoints);
  }

  public spawnSlashArc(
    origin: THREE.Vector3,
    facingAngle: number,
    comboStep: number,
    aura: 'cyan' | 'crimson' | 'harmonic'
  ): void {
    const radius = comboStep === 2 ? 3.85 : comboStep === 1 ? 3.35 : 3.0;
    const arcLength = comboStep === 2 ? Math.PI * 1.92 : Math.PI * 1.15;

    let colorHex = 0x00f0ff;
    if (aura === 'crimson') colorHex = 0xff1e56;
    else if (aura === 'harmonic') colorHex = comboStep === 2 ? 0xff1e56 : comboStep === 1 ? 0x38bdf8 : 0x00f0ff;

    const group = new THREE.Group();
    group.position.set(origin.x, 1.08, origin.z);
    group.rotation.order = 'YXZ';
    group.rotation.y = facingAngle - Math.PI / 2;
    group.rotation.x = -Math.PI / 2 + (comboStep === 1 ? 0.22 : comboStep === 0 ? -0.22 : 0);

    // Outer wide neon plasma blade wave
    const outerGeo = new THREE.RingGeometry(radius * 0.42, radius, 32, 1, -arcLength / 2, arcLength);
    const outerMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.Mesh(outerGeo, outerMat));

    // Inner razor-hot white-gold core edge for intense bloom!
    const coreGeo = new THREE.RingGeometry(radius * 0.82, radius * 0.98, 32, 1, -arcLength / 2, arcLength);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.Mesh(coreGeo, coreMat));

    this.root.add(group);
    this.spawnSparks(origin, comboStep === 2 ? 22 : 12, colorHex, 11);

    this.transients.push({
      mesh: group,
      age: 0,
      lifetime: 0.23,
      onUpdate: (t) => {
        group.scale.setScalar(0.86 + t * 0.34);
        outerMat.opacity = (1 - t) * 0.95;
        coreMat.opacity = (1 - t) * 0.98;
      },
    });
  }

  public spawnDashAfterimage(pos: THREE.Vector3, rotY: number, isCloneExplosion: boolean): void {
    const group = new THREE.Group();
    group.position.copy(pos);
    group.rotation.y = rotY;

    const mat = new THREE.MeshBasicMaterial({
      color: isCloneExplosion ? 0xfbbf24 : 0x00f0ff,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const silhouette = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 1.65, 7), mat);
    silhouette.position.y = 0.95;
    group.add(silhouette);

    this.root.add(group);
    this.transients.push({
      mesh: group,
      age: 0,
      lifetime: isCloneExplosion ? 0.42 : 0.28,
      onUpdate: (t) => {
        mat.opacity = (1 - t) * 0.55;
        group.scale.setScalar(1 + t * (isCloneExplosion ? 0.45 : 0.1));
      },
    });
  }

  public spawnShockwave(pos: THREE.Vector3, maxRadius: number, colorHex: number, duration = 0.34): void {
    const geo = new THREE.RingGeometry(0.75, 1.0, 40);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.12, pos.z);
    this.root.add(ring);

    this.transients.push({
      mesh: ring,
      age: 0,
      lifetime: duration,
      onUpdate: (t) => {
        const eased = 1 - Math.pow(1 - t, 3);
        ring.scale.setScalar(0.2 + eased * maxRadius);
        mat.opacity = (1 - t) * 0.9;
      },
    });
  }

  public spawnChainLightning(from: THREE.Vector3, to: THREE.Vector3, colorHex = 0x00f0ff): void {
    const segments = 6;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const p = new THREE.Vector3().lerpVectors(from, to, u);
      p.y = 1.15;
      if (i > 0 && i < segments) {
        p.x += (Math.random() - 0.5) * 0.85;
        p.z += (Math.random() - 0.5) * 0.85;
        p.y += (Math.random() - 0.5) * 0.4;
      }
      pts.push(p);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 1,
    });
    const line = new THREE.Line(geo, mat);
    this.root.add(line);

    this.transients.push({
      mesh: line,
      age: 0,
      lifetime: 0.2,
      onUpdate: (t) => {
        mat.opacity = 1 - t;
      },
    });
  }

  public spawnLaserSight(from: THREE.Vector3, to: THREE.Vector3, colorHex = 0xc084fc, duration = 0.45): void {
    const pts = [new THREE.Vector3(from.x, 1.2, from.z), new THREE.Vector3(to.x, 1.0, to.z)];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
    });
    const line = new THREE.Line(geo, mat);
    this.root.add(line);

    this.transients.push({
      mesh: line,
      age: 0,
      lifetime: duration,
      onUpdate: (t) => {
        mat.opacity = (1 - t) * 0.9;
      },
    });
  }

  public spawnSparks(pos: THREE.Vector3, count: number, colorHex: number, speed = 10): void {
    const col = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      if (this.sparks.length >= this.maxSparks) {
        this.sparks.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      this.sparks.push({
        pos: new THREE.Vector3(pos.x, pos.y + 0.9, pos.z),
        vel: new THREE.Vector3(Math.cos(angle) * spd, 2.5 + Math.random() * 5.5, Math.sin(angle) * spd),
        age: 0,
        life: 0.25 + Math.random() * 0.32,
        color: col,
      });
    }
  }

  public clearAll(): void {
    for (const item of this.transients) {
      this.root.remove(item.mesh);
    }
    this.transients = [];
    this.sparks = [];
  }

  public update(dt: number): void {
    for (let i = this.transients.length - 1; i >= 0; i--) {
      const item = this.transients[i];
      item.age += dt;
      const t = Math.min(1, item.age / item.lifetime);
      item.onUpdate(t, dt);
      if (item.age >= item.lifetime) {
        this.root.remove(item.mesh);
        this.transients.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt;
      if (s.age >= s.life) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.vel.y -= 16 * dt;
      s.pos.addScaledVector(s.vel, dt);
      if (s.pos.y < 0.05) {
        s.pos.y = 0.05;
        s.vel.y *= -0.4;
      }
    }

    // Sync GPU buffers
    for (let i = 0; i < this.maxSparks; i++) {
      if (i < this.sparks.length) {
        const s = this.sparks[i];
        const fade = 1 - s.age / s.life;
        this.sparkPositions[i * 3] = s.pos.x;
        this.sparkPositions[i * 3 + 1] = s.pos.y;
        this.sparkPositions[i * 3 + 2] = s.pos.z;
        this.sparkColors[i * 3] = s.color.r * fade;
        this.sparkColors[i * 3 + 1] = s.color.g * fade;
        this.sparkColors[i * 3 + 2] = s.color.b * fade;
      } else {
        this.sparkPositions[i * 3 + 1] = -999;
      }
    }
    this.sparkPoints.geometry.attributes.position.needsUpdate = true;
    this.sparkPoints.geometry.attributes.color.needsUpdate = true;
  }
}
