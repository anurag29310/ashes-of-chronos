import * as THREE from 'three';
import type { EnemyArchetype } from '../types/game';

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  swordPivot: THREE.Group;
  bladeCyan: THREE.Mesh;
  bladeCrimson: THREE.Mesh;
  bladeLight: THREE.PointLight;
  seraWisp: THREE.Group;
  groundHalo: THREE.Mesh;
}

export interface EnemyRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  ornaments: THREE.Object3D[]; // Surgical arms, laser halo blades, or cosmic rings
  shieldMesh?: THREE.Mesh;
  telegraphRing?: THREE.Mesh;
  hitFlashMeshes: THREE.MeshStandardMaterial[];
}

export function createKaelenRig(): PlayerRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Ground cyber-resonance ring under Kaelen's boots for crisp spatial readability on mobile
  const groundHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 0.88, 32),
    new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    })
  );
  groundHalo.rotation.x = -Math.PI / 2;
  groundHalo.position.y = 0.03;
  root.add(groundHalo);

  // Techwear torso + armored coat
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.35,
    metalness: 0.75,
  });
  const trimMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 1.25, 8), coatMat);
  torso.position.y = 0.95;
  bodyGroup.add(torso);

  // Flowing coat tails
  const tailGeo = new THREE.BoxGeometry(0.68, 0.72, 0.14);
  const tail = new THREE.Mesh(tailGeo, coatMat);
  tail.position.set(0, 0.55, -0.32);
  tail.rotation.x = 0.28;
  bodyGroup.add(tail);

  // Glowing cyan circuit collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 20), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.54;
  bodyGroup.add(collar);

  // Head + Silver Hair + Cybernetic Eye Visor
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45 })
  );
  head.position.y = 1.82;
  bodyGroup.add(head);

  const hair = new THREE.Mesh(
    new THREE.ConeGeometry(0.31, 0.38, 7),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 })
  );
  hair.position.set(0, 2.02, -0.04);
  hair.rotation.x = -0.25;
  bodyGroup.add(hair);

  // Glowing cyan left eye scar/visor
  const eyeVisor = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.06, 0.12),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff })
  );
  eyeVisor.position.set(0.05, 1.84, 0.22);
  bodyGroup.add(eyeVisor);

  // Sword Pivot + Fractured Dual-Tone Katana "EIDOLON"
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, 1.12, 0);
  bodyGroup.add(swordPivot);

  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9 })
  );
  hilt.rotation.x = Math.PI / 2;
  hilt.position.set(0.45, 0, 0.25);
  swordPivot.add(hilt);

  const bladeCyan = new THREE.Mesh(
    new THREE.BoxGeometry(0.065, 0.03, 1.05),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff })
  );
  bladeCyan.position.set(0.45, 0, 0.95);
  swordPivot.add(bladeCyan);

  const bladeCrimson = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.032, 0.85),
    new THREE.MeshBasicMaterial({ color: 0xff1e56 })
  );
  bladeCrimson.position.set(0.45, 0.01, 1.82);
  swordPivot.add(bladeCrimson);

  // Real dynamic point light emitted by Eidolon!
  const bladeLight = new THREE.PointLight(0x00f0ff, 2.6, 9.5);
  bladeLight.position.set(0.45, 0.6, 1.2);
  swordPivot.add(bladeLight);

  // Sera's Holographic Spirit Wisp orbiting Kaelen's shoulder
  const seraWisp = new THREE.Group();
  const wispCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  const wispHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.02, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  seraWisp.add(wispCore, wispHalo);
  seraWisp.position.set(-0.65, 2.05, -0.25);
  root.add(seraWisp);

  return {
    root,
    bodyGroup,
    swordPivot,
    bladeCyan,
    bladeCrimson,
    bladeLight,
    seraWisp,
    groundHalo,
  };
}

export function createEnemyRig(archetype: EnemyArchetype): EnemyRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const ornaments: THREE.Object3D[] = [];
  const hitFlashMeshes: THREE.MeshStandardMaterial[] = [];

  const makeArmorMat = (hex: number, emissiveHex = 0x000000) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.3,
      metalness: 0.8,
      emissive: new THREE.Color(emissiveHex),
      emissiveIntensity: 0.35,
    });
    hitFlashMeshes.push(m);
    return m;
  };

  let shieldMesh: THREE.Mesh | undefined;
  if (archetype === 'hound') {
    // Fast cyber-assassin with dual crimson mantis blades
    const mat = makeArmorMat(0x1f2436);
    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.35, 6), mat);
    torso.position.y = 0.85;
    torso.rotation.x = 0.25;
    bodyGroup.add(torso);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.08, 0.22),
      new THREE.MeshBasicMaterial({ color: 0xff1e56 })
    );
    visor.position.set(0, 1.35, 0.2);
    bodyGroup.add(visor);

    const bladeGeo = new THREE.BoxGeometry(0.05, 0.05, 1.05);
    const bladeMat = new THREE.MeshBasicMaterial({ color: 0xff1e56 });
    const leftB = new THREE.Mesh(bladeGeo, bladeMat);
    leftB.position.set(-0.42, 0.85, 0.45);
    const rightB = new THREE.Mesh(bladeGeo, bladeMat);
    rightB.position.set(0.42, 0.85, 0.45);
    bodyGroup.add(leftB, rightB);
  } else if (archetype === 'warden') {
    // Ranged Choir plasma marksman
    const mat = makeArmorMat(0x1e293b);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 1.45, 8), mat);
    torso.position.y = 0.9;
    bodyGroup.add(torso);

    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mat);
    head.position.y = 1.82;
    bodyGroup.add(head);

    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    eye.position.set(0, 1.82, 0.22);
    bodyGroup.add(eye);

    const rifle = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.16, 1.25),
      new THREE.MeshBasicMaterial({ color: 0xfb7185 })
    );
    rifle.position.set(0.32, 1.15, 0.55);
    bodyGroup.add(rifle);
  } else if (archetype === 'aegis') {
    // Heavy Juggernaut Mech with glowing riot shield
    const mat = makeArmorMat(0x27272a);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.65, 0.95), mat);
    torso.position.y = 1.05;
    bodyGroup.add(torso);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    core.position.set(0, 1.25, 0.48);
    bodyGroup.add(core);

    shieldMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 1.75, 0.12),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.48,
      })
    );
    shieldMesh.position.set(0, 1.05, 0.85);
    bodyGroup.add(shieldMesh);
  } else if (archetype === 'wraith') {
    // Teleporting Phase-Wraith Sniper
    const mat = makeArmorMat(0x1e1b4b);
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.75, 7), mat);
    cloak.position.y = 1.25;
    bodyGroup.add(cloak);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.035, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xc084fc })
    );
    halo.position.set(0, 1.95, 0);
    bodyGroup.add(halo);
    ornaments.push(halo);
  } else if (archetype === 'boss_vane') {
    // ACT I BOSS: DR. VANE, THE CLOCKWORK SAINT (6 Golden Surgical Arms!)
    const mat = makeArmorMat(0x450a1a, 0x22040a);
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.78, 2.05, 10), mat);
    coat.position.y = 1.15;
    bodyGroup.add(coat);

    // Cracked ivory porcelain mask head
    const mask = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.25 })
    );
    mask.position.y = 2.38;
    bodyGroup.add(mask);

    // 6 Articulated Golden-Brass Clockwork Surgical Arms fanning out behind him
    const armMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const scalpelMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    for (let i = 0; i < 6; i++) {
      const pivot = new THREE.Group();
      const angle = ((i - 2.5) / 2.8) * 1.35;
      pivot.position.set(0, 1.75, -0.25);
      pivot.rotation.z = angle;

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.35, 0.11), armMat);
      upper.position.y = 0.7;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.65, 4), scalpelMat);
      blade.position.set(0, 1.55, 0.25);
      blade.rotation.x = 0.45;
      pivot.add(upper, blade);
      bodyGroup.add(pivot);
      ornaments.push(pivot);
    }

    const bossLight = new THREE.PointLight(0xfbbf24, 2.8, 12);
    bossLight.position.set(0, 2.4, 0.5);
    bodyGroup.add(bossLight);
  } else if (archetype === 'boss_nyxia') {
    // ACT II BOSS: LADY NYXIA, THE SILENT CANTOR (Porcelain Armor + 6 Laser Halo Blades!)
    const mat = makeArmorMat(0xf1f5f9, 0x1e1b4b);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 1.95, 10), mat);
    torso.position.y = 1.18;
    bodyGroup.add(torso);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.1, 0.3),
      new THREE.MeshBasicMaterial({ color: 0xff1e56 })
    );
    visor.position.set(0, 2.34, 0.18);
    bodyGroup.add(visor);

    const hair = new THREE.Mesh(
      new THREE.ConeGeometry(0.44, 0.95, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2 })
    );
    hair.position.set(0, 2.25, -0.14);
    hair.rotation.x = 0.35;
    bodyGroup.add(hair);

    // 6 Hovering Crimson-Violet Laser Halo Blades
    const haloRing = new THREE.Group();
    haloRing.position.set(0, 2.0, -0.35);
    const wingMat = new THREE.MeshBasicMaterial({ color: 0xff1e56 });
    for (let i = 0; i < 6; i++) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.05), wingMat);
      const a = (i / 6) * Math.PI * 2;
      wing.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0);
      wing.rotation.z = a + Math.PI / 2;
      haloRing.add(wing);
    }
    bodyGroup.add(haloRing);
    ornaments.push(haloRing);

    const bossLight = new THREE.PointLight(0xff1e56, 3.2, 13);
    bossLight.position.set(0, 2.3, 0.4);
    bodyGroup.add(bossLight);
  } else if (archetype === 'boss_malakai') {
    // ACT III BOSS: ARCHON MALAKAI, SOVEREIGN OF LETHE (Obsidian-Gold Seraph + Singularity Crown!)
    const mat = makeArmorMat(0x0f172a, 0x3b0764);
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.05, 2.65, 12), mat);
    robe.position.y = 1.65;
    bodyGroup.add(robe);

    const shoulderGold = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.12, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    shoulderGold.rotation.x = Math.PI / 2;
    shoulderGold.position.y = 2.65;
    bodyGroup.add(shoulderGold);

    // Blinding Singularity Core inside Split Golden Crown
    const singularityHead = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 1),
      new THREE.MeshBasicMaterial({ color: 0xe879f9 })
    );
    singularityHead.position.y = 3.25;
    bodyGroup.add(singularityHead);

    // 3 Concentric Rotating Memory Rings
    const ringColors = [0x00f0ff, 0xfbbf24, 0xa855f7];
    ringColors.forEach((col, idx) => {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(1.45 + idx * 0.42, 0.045, 10, 42),
        new THREE.MeshBasicMaterial({ color: col })
      );
      r.position.y = 2.35;
      r.rotation.x = idx * 0.6;
      bodyGroup.add(r);
      ornaments.push(r);
    });

    const bossLight = new THREE.PointLight(0xc084fc, 3.8, 16);
    bossLight.position.set(0, 3.0, 0);
    bodyGroup.add(bossLight);
  }

  // Danger ground ring under every enemy
  const isBoss = archetype.startsWith('boss_');
  const ringRadius = isBoss ? 1.45 : archetype === 'aegis' ? 0.95 : 0.65;
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(ringRadius * 0.84, ringRadius, 28),
    new THREE.MeshBasicMaterial({
      color: isBoss ? 0xfbbf24 : 0xff1e56,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    })
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.025;
  root.add(telegraphRing);

  return { root, bodyGroup, ornaments, shieldMesh, telegraphRing, hitFlashMeshes };
}
