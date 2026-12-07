import { BroadcastSoundType, SoundboardType } from '../types';

/**
 * Synthesizes audio sound effects using the native Web Audio API.
 * Ensures zero-latency feedback without external asset dependencies.
 * Includes God Broadcast arrival fanfares and Soundboard presets.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  private initContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /**
   * Cheerful rising 3-tone chime for Correct Answer
   */
  public playCorrect() {
    if (!this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99]; // C5, E5, G5

      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + index * 0.08);

        gain.gain.setValueAtTime(0.001, now + index * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.3, now + index * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.08 + 0.25);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + index * 0.08);
        osc.stop(now + index * 0.08 + 0.26);
      });
    } catch {
      // ignore
    }
  }

  /**
   * Low buzz chord for Wrong Answer
   */
  public playWrong() {
    if (!this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';

      osc1.frequency.setValueAtTime(220, now);
      osc1.frequency.linearRampToValueAtTime(146.83, now + 0.3);

      osc2.frequency.setValueAtTime(207.65, now);
      osc2.frequency.linearRampToValueAtTime(138.59, now + 0.3);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.36);
      osc2.stop(now + 0.36);
    } catch {
      // ignore
    }
  }

  /**
   * Timeout alert sound
   */
  public playTimeout() {
    if (!this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(330, now + 0.12);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.3);
    } catch {
      // ignore
    }
  }

  /**
   * Card Flip swoosh effect
   */
  public playFlip() {
    if (!this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      // ignore
    }
  }

  /**
   * Snappy sound when answer options reveal
   */
  public playReveal() {
    if (!this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.1);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.13);
    } catch {
      // ignore
    }
  }

  /**
   * Tick sound for countdown
   */
  public playTick() {
    if (!this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // ignore
    }
  }

  // =========================================================
  // GOD BROADCAST ARRIVAL & SOUNDBOARD SYNTHESIZER (WEB AUDIO)
  // =========================================================

  /**
   * Loud, regal brass fanfare (Trompet Kerajaan Nyaring)
   */
  public playRoyalTrumpet(force = false) {
    if (!force && !this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.38, now);
      master.connect(ctx.destination);

      // Regal trumpet sequence: C5 - G4 - C5 - E5 - G5 (hold)
      const seq: Array<{ freq: number; start: number; dur: number; amp: number }> = [
        { freq: 523.25, start: 0.0, dur: 0.16, amp: 0.7 },
        { freq: 523.25, start: 0.18, dur: 0.14, amp: 0.72 },
        { freq: 523.25, start: 0.34, dur: 0.14, amp: 0.76 },
        { freq: 659.25, start: 0.5, dur: 0.24, amp: 0.85 },
        { freq: 783.99, start: 0.76, dur: 0.75, amp: 1.0 },
      ];

      seq.forEach((n) => {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'square';
        osc1.frequency.setValueAtTime(n.freq, now + n.start);
        osc2.frequency.setValueAtTime(n.freq * 1.004, now + n.start); // subtle brass detune

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, now + n.start);
        filter.frequency.exponentialRampToValueAtTime(3200, now + n.start + 0.06);
        filter.frequency.exponentialRampToValueAtTime(1700, now + n.start + n.dur);
        filter.Q.value = 3.2;

        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.linearRampToValueAtTime(0.32 * n.amp, now + n.start + 0.025);
        gain.gain.setValueAtTime(0.28 * n.amp, now + n.start + Math.max(0.04, n.dur - 0.08));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur + 0.04);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(master);

        osc1.start(now + n.start);
        osc2.start(now + n.start);
        osc1.stop(now + n.start + n.dur + 0.06);
        osc2.stop(now + n.start + n.dur + 0.06);
      });

      // Harmonic fifth harmony on final hold
      const harmOsc = ctx.createOscillator();
      const harmGain = ctx.createGain();
      harmOsc.type = 'sawtooth';
      harmOsc.frequency.setValueAtTime(523.25, now + 0.76);
      const harmFilter = ctx.createBiquadFilter();
      harmFilter.type = 'lowpass';
      harmFilter.frequency.value = 2000;
      harmGain.gain.setValueAtTime(0.001, now + 0.76);
      harmGain.gain.linearRampToValueAtTime(0.18, now + 0.8);
      harmGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
      harmOsc.connect(harmFilter);
      harmFilter.connect(harmGain);
      harmGain.connect(master);
      harmOsc.start(now + 0.76);
      harmOsc.stop(now + 1.58);
    } catch {
      // ignore
    }
  }

  /**
   * Deep resonant Epic Gong / Bell (Gong / Lonceng Epik)
   */
  public playEpicGong(force = false) {
    if (!force && !this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const partials = [
        { freq: 110, amp: 0.42, dur: 2.1 },
        { freq: 164.8, amp: 0.25, dur: 1.8 },
        { freq: 247, amp: 0.2, dur: 1.5 },
        { freq: 349.2, amp: 0.14, dur: 1.2 },
        { freq: 523.25, amp: 0.1, dur: 0.9 },
      ];

      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.freq, now);
        osc.frequency.exponentialRampToValueAtTime(p.freq * 0.985, now + p.dur);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(p.amp, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + p.dur + 0.05);
      });

      // Metallic strike shimmer
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.35);
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1800;
      band.Q.value = 2;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      noise.connect(band);
      band.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  /**
   * Cinematic sub-bass impact (Dramatic Boom)
   */
  public playDramaticBoom(force = false) {
    if (!force && !this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.95);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.65, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);

      // Punch noise layer
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.55);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(700, now);
      lp.frequency.exponentialRampToValueAtTime(110, now + 0.5);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.32, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      noise.connect(lp);
      lp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  /**
   * Crackling lightning bolt & rolling thunder (Petir / Guntur)
   */
  public playThunder(force = false) {
    if (!force && !this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Sharp crack
      const crack = ctx.createBufferSource();
      crack.buffer = this.createNoiseBuffer(ctx, 0.25);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 950;
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.45, now);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      crack.connect(hp);
      hp.connect(cGain);
      cGain.connect(ctx.destination);
      crack.start(now);

      // Rolling thunder rumble
      const rumble = ctx.createBufferSource();
      rumble.buffer = this.createNoiseBuffer(ctx, 1.5);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, now + 0.05);
      lp.frequency.exponentialRampToValueAtTime(85, now + 1.45);
      const rGain = ctx.createGain();
      rGain.gain.setValueAtTime(0.001, now);
      rGain.gain.linearRampToValueAtTime(0.48, now + 0.08);
      rGain.gain.setValueAtTime(0.32, now + 0.4);
      rGain.gain.linearRampToValueAtTime(0.42, now + 0.65);
      rGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.48);
      rumble.connect(lp);
      lp.connect(rGain);
      rGain.connect(ctx.destination);
      rumble.start(now);
    } catch {
      // ignore
    }
  }

  /**
   * Emergency Alert Siren (Siren Darurat)
   */
  public playSiren(force = false) {
    if (!force && !this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 1.6;

      osc.frequency.setValueAtTime(520, now);
      osc.frequency.linearRampToValueAtTime(980, now + 0.35);
      osc.frequency.linearRampToValueAtTime(520, now + 0.7);
      osc.frequency.linearRampToValueAtTime(980, now + 1.05);
      osc.frequency.linearRampToValueAtTime(520, now + 1.35);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.05);
      gain.gain.setValueAtTime(0.22, now + 1.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.38);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.4);
    } catch {
      // ignore
    }
  }

  /**
   * Comedic Sad Trombone (Womp Womp Womp Wooooomp)
   */
  public playSadTrombone(force = false) {
    if (!force && !this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const notes = [
        { freq: 311.13, start: 0.0, dur: 0.28 },
        { freq: 293.66, start: 0.3, dur: 0.28 },
        { freq: 277.18, start: 0.6, dur: 0.28 },
        { freq: 261.63, start: 0.9, dur: 0.72, slideTo: 233.08 },
      ];

      notes.forEach((n) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        if (n.slideTo) {
          osc.frequency.linearRampToValueAtTime(n.slideTo, now + n.start + n.dur);
        }
        filter.type = 'lowpass';
        filter.frequency.value = 1100;

        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.linearRampToValueAtTime(0.24, now + n.start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.04);
      });
    } catch {
      // ignore
    }
  }

  /**
   * Triumphant Victory Fanfare
   */
  public playVictoryFanfare(force = false) {
    if (!force && !this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const notes = [
        { freq: 523.25, start: 0.0, dur: 0.14 },
        { freq: 659.25, start: 0.14, dur: 0.14 },
        { freq: 783.99, start: 0.28, dur: 0.14 },
        { freq: 1046.5, start: 0.44, dur: 0.55 },
      ];
      notes.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.linearRampToValueAtTime(0.32, now + n.start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.04);
      });
    } catch {
      // ignore
    }
  }

  /**
   * Synthetic Crowd Applause burst
   */
  public playApplause(force = false) {
    if (!force && !this.enabled) return;
    try {
      const ctx = this.initContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const burstCount = 14;
      for (let i = 0; i < burstCount; i++) {
        const offset = i * 0.085 + Math.random() * 0.04;
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer(ctx, 0.11);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1100 + Math.random() * 900;
        bp.Q.value = 1.4;
        const g = ctx.createGain();
        const peak = 0.14 + Math.random() * 0.08;
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(peak, now + offset + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.1);
        src.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        src.start(now + offset);
      }
    } catch {
      // ignore
    }
  }

  public playBroadcastSound(sound: BroadcastSoundType, force = false) {
    switch (sound) {
      case 'royal-trumpet':
        this.playRoyalTrumpet(force);
        break;
      case 'epic-gong':
        this.playEpicGong(force);
        break;
      case 'dramatic-boom':
        this.playDramaticBoom(force);
        break;
      case 'thunder':
        this.playThunder(force);
        break;
      case 'siren':
        this.playSiren(force);
        break;
      case 'silent':
      default:
        break;
    }
  }

  public playSoundboard(sound: SoundboardType, force = false) {
    switch (sound) {
      case 'royal-trumpet':
        this.playRoyalTrumpet(force);
        break;
      case 'dramatic-boom':
        this.playDramaticBoom(force);
        break;
      case 'thunder':
        this.playThunder(force);
        break;
      case 'sad-trombone':
        this.playSadTrombone(force);
        break;
      case 'victory-fanfare':
        this.playVictoryFanfare(force);
        break;
      case 'applause':
        this.playApplause(force);
        break;
      default:
        break;
    }
  }
}

export const soundManager = new SoundEngine();
