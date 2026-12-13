import { Haptics, ImpactStyle } from '@capacitor/haptics';
import type { CharacterId, SaveData } from '../types/game';
import { CHARACTERS } from '../story/characters';

export type MusicMood = 'silent' | 'ambient' | 'combat' | 'boss';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private sfxGain: GainNode | null = null;

  private mood: MusicMood = 'silent';
  private intensity = 0.3; // 0..1 driven by Style Rank
  private stepIndex = 0;
  private schedulerId: number | null = null;
  private nextNoteTime = 0;

  private musicVolume = 0.55;
  private sfxVolume = 0.75;
  private hapticsEnabled = true;

  public applySettings(settings: SaveData['settings']): void {
    this.musicVolume = settings.musicVolume;
    this.sfxVolume = settings.sfxVolume;
    this.hapticsEnabled = settings.haptics;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.36, this.ctx.currentTime, 0.08);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.65, this.ctx.currentTime, 0.05);
    }
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.ctx.destination);

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 4800;
      this.musicFilter.Q.value = 1.4;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume * 0.36;
      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume * 0.65;
      this.sfxGain.connect(this.masterGain);

      this.nextNoteTime = this.ctx.currentTime + 0.05;
      this.schedulerId = window.setInterval(() => this.scheduleMusic(), 85);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMood(mood: MusicMood): void {
    if (this.mood === mood) return;
    this.mood = mood;
    this.stepIndex = 0;
  }

  public setCombatIntensity(normalizedStyle: number): void {
    this.intensity = Math.max(0, Math.min(1, normalizedStyle));
  }

  public setTimeDilationFilter(active: boolean): void {
    if (!this.ctx || !this.musicFilter) return;
    const target = active ? 480 : 5200;
    this.musicFilter.frequency.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }

  public vibrate(pattern: 'light' | 'medium' | 'heavy' | 'ultimate'): void {
    if (!this.hapticsEnabled) return;
    try {
      if (pattern === 'light') {
        Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
        navigator.vibrate?.(12);
      } else if (pattern === 'medium') {
        Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
        navigator.vibrate?.(26);
      } else if (pattern === 'heavy') {
        Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
        navigator.vibrate?.([35, 20, 45]);
      } else {
        Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
        navigator.vibrate?.([40, 25, 40, 25, 90]);
      }
    } catch {
      // Ignore haptics errors on unsupported desktop browsers
    }
  }

  private scheduleMusic(): void {
    if (!this.ctx || !this.musicFilter || this.mood === 'silent' || this.musicVolume <= 0.01) return;
    const lookahead = 0.2;
    const bpm = this.mood === 'boss' ? 142 : this.mood === 'combat' ? 126 : 76;
    const sixteenth = 60 / bpm / 4;

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      this.playSequencerStep(this.stepIndex, this.nextNoteTime, sixteenth);
      this.nextNoteTime += sixteenth;
      this.stepIndex = (this.stepIndex + 1) % 32;
    }
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private playSequencerStep(step: number, time: number, dur: number): void {
    if (!this.ctx || !this.musicFilter) return;

    if (this.mood === 'ambient') {
      // Neo-noir Blade Runner style melancholic chords on every 8 steps
      if (step % 8 === 0) {
        const roots = [50, 46, 48, 45]; // D min -> Bb -> C -> A min
        const root = roots[Math.floor(step / 8) % roots.length];
        [root, root + 7, root + 12, root + 15].forEach((note, idx) => {
          const osc = this.ctx!.createOscillator();
          const g = this.ctx!.createGain();
          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(this.midiToFreq(note), time);
          g.gain.setValueAtTime(0.0001, time);
          g.gain.linearRampToValueAtTime(0.07, time + dur * 2.2);
          g.gain.exponentialRampToValueAtTime(0.0008, time + dur * 8.5);
          osc.connect(g);
          g.connect(this.musicFilter!);
          osc.start(time);
          osc.stop(time + dur * 8.7);
        });
      }
      return;
    }

    // Driving Darksynth Bassline (D Phrygian / Harmonic Minor)
    const bassProgression =
      this.mood === 'boss'
        ? [38, 38, 39, 38, 41, 38, 44, 43] // D, Eb, F, Ab, G tense boss ostinato
        : [38, 38, 50, 38, 46, 46, 48, 45];
    const barSection = Math.floor(step / 8);
    const bassMidi = bassProgression[(step % 4 === 2 ? step : barSection * 2 + (step % 2)) % bassProgression.length];

    // Rolling 16th darksynth sawtooth sub-bass
    const bassOsc = this.ctx.createOscillator();
    const bassGain = this.ctx.createGain();
    bassOsc.type = 'sawtooth';
    bassOsc.frequency.setValueAtTime(this.midiToFreq(bassMidi), time);
    bassGain.gain.setValueAtTime(0.16, time);
    bassGain.gain.exponentialRampToValueAtTime(0.008, time + dur * 0.92);
    bassOsc.connect(bassGain);
    bassGain.connect(this.musicFilter);
    bassOsc.start(time);
    bassOsc.stop(time + dur * 0.95);

    // Cyber Kick on 0, 4, 8, 12...
    if (step % 4 === 0) {
      const kickOsc = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(135, time);
      kickOsc.frequency.exponentialRampToValueAtTime(36, time + 0.11);
      kickGain.gain.setValueAtTime(0.32, time);
      kickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
      kickOsc.connect(kickGain);
      kickGain.connect(this.musicFilter);
      kickOsc.start(time);
      kickOsc.stop(time + 0.15);
    }

    // Snare burst on 4, 12, 20, 28
    if (step % 8 === 4) {
      this.triggerNoiseBurst(time, 0.09, 1300, 0.12, this.musicFilter);
    }

    // High-energy cyber lead arpeggio scales with Style Intensity or Boss mode
    if ((this.intensity > 0.25 || this.mood === 'boss') && step % 2 === 0) {
      const arpNotes =
        this.mood === 'boss'
          ? [62, 65, 69, 70, 74, 70, 69, 65]
          : [62, 65, 69, 72, 74, 72, 69, 65];
      const note = arpNotes[(step / 2) % arpNotes.length] + (this.intensity > 0.7 ? 12 : 0);
      const lead = this.ctx.createOscillator();
      const leadG = this.ctx.createGain();
      lead.type = 'triangle';
      lead.frequency.setValueAtTime(this.midiToFreq(note), time);
      const vol = 0.045 + this.intensity * 0.06;
      leadG.gain.setValueAtTime(vol, time);
      leadG.gain.exponentialRampToValueAtTime(0.001, time + dur * 1.7);
      lead.connect(leadG);
      leadG.connect(this.musicFilter);
      lead.start(time);
      lead.stop(time + dur * 1.8);
    }
  }

  private triggerNoiseBurst(
    time: number,
    duration: number,
    centerFreq: number,
    gainAmount: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerFreq, time);
    filter.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainAmount, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(time);
  }

  public playSlash(comboStep: number): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const baseFreq = comboStep === 2 ? 520 : comboStep === 1 ? 410 : 340;

    // Metallic katana ring
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq * 1.9, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.13);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);

    this.triggerNoiseBurst(now, 0.11, 2400 + comboStep * 500, 0.2, this.sfxGain);
    this.vibrate(comboStep === 2 ? 'medium' : 'light');
  }

  public playHitImpact(isCrit: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isCrit ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(isCrit ? 220 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
    g.gain.setValueAtTime(isCrit ? 0.34 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
    if (isCrit) this.vibrate('medium');
  }

  public playDash(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
    this.triggerNoiseBurst(now, 0.09, 3200, 0.14, this.sfxGain);
    this.vibrate('light');
  }

  public playChronoBreach(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Deep cinematic time-stop sub-drop + crystalline chime
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    subG.gain.setValueAtTime(0.5, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    sub.connect(subG);
    subG.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.62);

    const chime = this.ctx.createOscillator();
    const chimeG = this.ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(1180, now);
    chime.frequency.exponentialRampToValueAtTime(880, now + 0.45);
    chimeG.gain.setValueAtTime(0.2, now);
    chimeG.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    chime.connect(chimeG);
    chimeG.connect(this.sfxGain);
    chime.start(now);
    chime.stop(now + 0.5);
    this.vibrate('heavy');
  }

  public playParry(perfectReflect: boolean): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freqs = perfectReflect ? [880, 1320, 1760] : [540, 810];
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.92, now + (perfectReflect ? 0.36 : 0.16));
      g.gain.setValueAtTime(perfectReflect ? 0.22 : 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (perfectReflect ? 0.38 : 0.18));
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.4);
    });
    if (perfectReflect) this.vibrate('heavy');
  }

  public playUltimateSever(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Dimensional glass shatter + rapid slashes + final boom
    this.triggerNoiseBurst(now, 0.28, 4200, 0.38, this.sfxGain);
    for (let i = 0; i < 5; i++) {
      const t = now + 0.07 * i;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(600 + i * 160, t);
      osc.frequency.exponentialRampToValueAtTime(200, t + 0.08);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.1);
    }
    const boom = this.ctx.createOscillator();
    const boomG = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(140, now + 0.36);
    boom.frequency.exponentialRampToValueAtTime(30, now + 0.95);
    boomG.gain.setValueAtTime(0.55, now + 0.36);
    boomG.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
    boom.connect(boomG);
    boomG.connect(this.sfxGain);
    boom.start(now + 0.36);
    boom.stop(now + 1.0);
    this.vibrate('ultimate');
  }

  public playPlayerHurt(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.linearRampToValueAtTime(55, now + 0.22);
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
    this.vibrate('heavy');
  }

  public playVoiceBlip(speaker: CharacterId): void {
    if (!this.ctx || !this.sfxGain) return;
    const profile = CHARACTERS[speaker];
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = profile.voiceWaveform;
    const jitter = 0.94 + Math.random() * 0.14;
    osc.frequency.setValueAtTime(profile.voiceFreq * jitter, now);
    g.gain.setValueAtTime(0.065, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playUiClick(confirm = false): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(confirm ? 640 : 460, now);
    osc.frequency.exponentialRampToValueAtTime(confirm ? 960 : 520, now + 0.07);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public dispose(): void {
    if (this.schedulerId !== null) clearInterval(this.schedulerId);
    this.ctx?.close().catch(() => {});
  }
}
