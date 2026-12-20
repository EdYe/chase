import type { PieceType } from '../types';

const CHORD_PROGRESSION = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0],  // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 392.0],  // G6
];

const MELODY_NOTES = [
  523.25, 659.25, 587.33, 493.88,
  523.25, 392.0, 440.0, 493.88,
  523.25, 659.25, 783.99, 659.25,
  587.33, 493.88, 392.0, 440.0,
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private bgmTimer: number | null = null;
  private step = 0;

  private volume = 0.65;
  private bgmEnabled = true;
  private sfxEnabled = true;
  private unlocked = false;

  unlock(): void {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.ctx.destination);

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = this.bgmEnabled ? 0.42 : 0;
    this.bgmGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxEnabled ? 0.85 : 0;
    this.sfxGain.connect(this.masterGain);

    this.delayNode = this.ctx.createDelay();
    this.delayNode.delayTime.value = 0.36;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.28;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;

    this.delayNode.connect(filter);
    filter.connect(feedback);
    feedback.connect(this.delayNode);
    filter.connect(this.bgmGain);

    this.unlocked = true;
    this.startBgmLoop();
  }

  isUnlocked(): boolean {
    return this.unlocked;
  }

  setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(enabled ? 0.42 : 0, this.ctx.currentTime, 0.08);
    }
  }

  setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.85 : 0, this.ctx.currentTime, 0.04);
    }
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null) return;
    const beatMs = 680;
    const tick = () => {
      if (this.ctx && this.ctx.state === 'running' && this.bgmEnabled) {
        this.playBgmStep(this.step);
      }
      this.step = (this.step + 1) % 32;
    };
    tick();
    this.bgmTimer = window.setInterval(tick, beatMs);
  }

  private playBgmStep(step: number): void {
    if (!this.ctx || !this.bgmGain || !this.delayNode) return;
    const now = this.ctx.currentTime;
    const bar = Math.floor(step / 8) % CHORD_PROGRESSION.length;
    const beatInBar = step % 8;
    const chord = CHORD_PROGRESSION[bar];

    if (beatInBar === 0) {
      this.playPad(chord, now, 5.2);
    }

    const arpFreq = chord[beatInBar % chord.length] * (beatInBar >= 4 ? 2 : 1);
    this.playHarpNote(arpFreq, now, 1.8, 0.12);

    if (beatInBar % 2 === 0) {
      const melodyIdx = Math.floor(step / 2) % MELODY_NOTES.length;
      this.playHarpNote(MELODY_NOTES[melodyIdx], now + 0.02, 2.2, 0.095);
    }
  }

  private playPad(freqs: number[], start: number, duration: number): void {
    if (!this.ctx || !this.bgmGain) return;
    freqs.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const filter = this.ctx!.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.value = f * 0.5;
      filter.type = 'lowpass';
      filter.frequency.value = 600;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.045, start + 1.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain!);
      osc.start(start);
      osc.stop(start + duration + 0.1);
    });
  }

  private playHarpNote(freq: number, start: number, duration: number, peak: number): void {
    if (!this.ctx || !this.bgmGain || !this.delayNode) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.value = freq;
    osc2.type = 'sine';
    osc2.frequency.value = freq * 2;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, start);
    filter.frequency.exponentialRampToValueAtTime(520, start + duration);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.value = 0.22;

    osc.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    gain.connect(this.delayNode);

    osc.start(start);
    osc2.start(start);
    osc.stop(start + duration + 0.05);
    osc2.stop(start + duration + 0.05);
  }

  private createNoiseBurst(duration: number, start: number, filterFreq: number, peak: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 1.5);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, start);
    filter.Q.value = 0.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peak, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(start);
  }

  playMove(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
    this.createNoiseBurst(0.06, now, 1200, 0.12);
  }

  playCapture(attacker: PieceType): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;

    const impactBass = (startFreq: number, endFreq: number, dur: number, vol: number) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, now);
      lp.frequency.exponentialRampToValueAtTime(120, now + dur);

      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    };

    const shimmerChord = (freqs: number[], delay: number, dur: number, vol: number) => {
      freqs.forEach((f, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now + delay);
        gain.gain.setValueAtTime(0.001, now + delay);
        gain.gain.linearRampToValueAtTime(vol, now + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.05);
      });
    };

    switch (attacker) {
      case 'p':
        impactBass(260, 75, 0.24, 0.36);
        this.createNoiseBurst(0.22, now, 1800, 0.32);
        shimmerChord([520, 680], 0.02, 0.3, 0.1);
        break;
      case 'n':
        impactBass(180, 48, 0.42, 0.55);
        this.createNoiseBurst(0.32, now, 620, 0.42);
        shimmerChord([293.66, 440, 587.33], 0.04, 0.48, 0.14);
        break;
      case 'b':
        shimmerChord([659.25, 987.77, 1318.5], 0, 0.55, 0.18);
        this.createNoiseBurst(0.28, now, 2800, 0.26);
        impactBass(320, 110, 0.3, 0.3);
        break;
      case 'r':
        impactBass(130, 38, 0.55, 0.65);
        this.createNoiseBurst(0.45, now, 420, 0.5);
        this.createNoiseBurst(0.3, now + 0.08, 1100, 0.25);
        break;
      case 'q':
        impactBass(200, 42, 0.62, 0.62);
        this.createNoiseBurst(0.4, now, 1400, 0.42);
        shimmerChord([523.25, 659.25, 783.99, 1046.5], 0.02, 0.85, 0.2);
        break;
      case 'k':
        impactBass(160, 45, 0.55, 0.58);
        this.createNoiseBurst(0.35, now, 900, 0.38);
        shimmerChord([261.63, 392.0, 523.25], 0.05, 0.78, 0.2);
        break;
    }

    // Subtle glass/stone shatter tail
    this.createNoiseBurst(0.42, now + 0.06, 2600, 0.2);
  }

  playCheck(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sawtooth';
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1600;
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.001, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.18, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.38);
    });
  }

  playGameOver(playerWon: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const notes = playerWon
      ? [392.0, 493.88, 587.33, 783.99]
      : [392.0, 349.23, 329.63, 261.63];
    notes.forEach((f, i) => {
      this.playHarpNote(f, now + i * 0.16, 1.8, 0.24);
    });
  }
}
