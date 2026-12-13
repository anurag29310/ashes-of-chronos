import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import type { GraphicsQuality } from '../types/game';

const ChronosPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uChromatic: { value: 0.0012 },
    uChronoFactor: { value: 0.0 },
    uSeverFlash: { value: 0.0 },
    uVignette: { value: 0.36 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uChromatic;
    uniform float uChronoFactor;
    uniform float uSeverFlash;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      // Subtle temporal ripple wave when Chrono-Breach Witch-Time is active
      vec2 uv = vUv;
      if (uChronoFactor > 0.01) {
        float ripple = sin(dist * 28.0 - uTime * 9.0) * 0.0045 * uChronoFactor;
        uv += normalize(centered + 0.0001) * ripple;
      }

      // Radial Chromatic Aberration (amplifies on impacts, parries, and Ultimate)
      float ca = (uChromatic + uChronoFactor * 0.0035 + uSeverFlash * 0.012) * (0.35 + dist * 1.65);
      vec2 dir = centered * ca;

      float r = texture2D(tDiffuse, uv + dir).r;
      float g = texture2D(tDiffuse, uv).g;
      float b = texture2D(tDiffuse, uv - dir).b;
      vec3 col = vec3(r, g, b);

      // Selective Neon Preservation during Chrono-Breach:
      // Desaturate muted background into cool indigo-silver while bright cyan/crimson stay vivid!
      if (uChronoFactor > 0.01) {
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        float vibrancy = max(col.r, max(col.g, col.b)) - min(col.r, min(col.g, col.b));
        vec3 chronoTint = vec3(luma * 0.78, luma * 0.88, luma * 1.22);
        float keepNeon = smoothstep(0.22, 0.68, vibrancy);
        col = mix(mix(col, chronoTint, uChronoFactor * 0.75), col * 1.18, keepNeon);
      }

      // Dimensional Sever Ultimate diagonal slash-lines & flash
      if (uSeverFlash > 0.01) {
        float slash1 = smoothstep(0.012, 0.0, abs((vUv.x * 0.85 + vUv.y * 0.52) - 0.68));
        float slash2 = smoothstep(0.010, 0.0, abs((vUv.x * -0.75 + vUv.y * 0.66) - 0.02));
        float slash3 = smoothstep(0.009, 0.0, abs((vUv.x * 0.32 - vUv.y * 0.94) + 0.35));
        float slashes = clamp(slash1 + slash2 + slash3, 0.0, 1.0);
        col = mix(col, vec3(1.0) - col * 0.5, uSeverFlash * 0.35);
        col += vec3(0.35, 0.95, 1.0) * slashes * uSeverFlash * 2.2;
      }

      // Cinema contrast curve & vignette
      float vig = smoothstep(0.92, 0.25, dist * (1.0 + uVignette));
      col *= mix(1.0 - uVignette * 0.65, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export class PostProcessingPipeline {
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private chronosPass: ShaderPass;
  private quality: GraphicsQuality = 'high';

  private chromaticSpike = 0;
  private chronoVisual = 0;
  private severFlash = 0;
  private elapsed = 0;

  constructor(
    private renderer: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    private camera: THREE.PerspectiveCamera,
    width: number,
    height: number
  ) {
    this.composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    this.composer.addPass(renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, width), Math.max(1, height)),
      1.05, // strength
      0.52, // radius
      0.24  // threshold
    );
    this.composer.addPass(this.bloomPass);

    this.chronosPass = new ShaderPass(ChronosPostShader);
    this.composer.addPass(this.chronosPass);
  }

  public setQuality(q: GraphicsQuality): void {
    this.quality = q;
    if (q === 'ultra') {
      this.bloomPass.enabled = true;
      this.bloomPass.strength = 1.18;
      this.bloomPass.radius = 0.58;
      this.chronosPass.enabled = true;
    } else if (q === 'high') {
      this.bloomPass.enabled = true;
      this.bloomPass.strength = 0.95;
      this.bloomPass.radius = 0.45;
      this.chronosPass.enabled = true;
    } else {
      this.bloomPass.enabled = false;
      this.chronosPass.enabled = true;
    }
  }

  public pulseChromatic(amount: number): void {
    this.chromaticSpike = Math.min(0.018, Math.max(this.chromaticSpike, amount));
  }

  public triggerSeverFlash(): void {
    this.severFlash = 1.0;
    this.chromaticSpike = 0.018;
  }

  public resize(width: number, height: number, pixelRatio: number): void {
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    this.bloomPass.resolution.set(width, height);
  }

  public render(dt: number, chronoActive: boolean): void {
    this.elapsed += dt;
    this.chromaticSpike = Math.max(0, this.chromaticSpike - dt * 0.032);
    this.severFlash = Math.max(0, this.severFlash - dt * 1.85);
    const targetChrono = chronoActive ? 1.0 : 0.0;
    this.chronoVisual += (targetChrono - this.chronoVisual) * Math.min(1, dt * 10);

    this.chronosPass.uniforms.uTime.value = this.elapsed;
    this.chronosPass.uniforms.uChromatic.value = 0.001 + this.chromaticSpike;
    this.chronosPass.uniforms.uChronoFactor.value = this.chronoVisual;
    this.chronosPass.uniforms.uSeverFlash.value = this.severFlash;

    if (this.quality === 'performance') {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }
}
