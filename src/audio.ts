export type SfxName =
  | 'select'
  | 'sword_clash'
  | 'arrow_shot'
  | 'catapult_explosion'
  | 'heal'
  | 'buff'
  | 'rally_cry'
  | 'boss_horn'
  | 'lightning'
  | 'ice'
  | 'poison'
  | 'hooves'
  | 'knockback'
  | 'summon'
  | 'level_up'
  | 'victory'
  | 'defeat'
  | 'gold_pickup';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgm: HTMLAudioElement | null = null;
  private musicEnabled = true;
  private sfxEnabled = true;
  private unlocked = false;
  private lastPlayed = new Map<string, number>();

  public configure(musicEnabled: boolean, sfxEnabled: boolean): void {
    this.musicEnabled = musicEnabled;
    this.sfxEnabled = sfxEnabled;
    if (this.bgm) {
      if (musicEnabled && this.unlocked) {
        this.bgm.play().catch(() => {});
      } else {
        this.bgm.pause();
      }
    }
  }

  public unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx && !this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore
    }
    if (!this.bgm) {
      this.bgm = new Audio('assets/audio/bgm_tactical.mp3');
      this.bgm.loop = true;
      this.bgm.volume = 0.22;
    }
    if (this.musicEnabled) {
      this.bgm.play().catch(() => {});
    }
  }

  public play(name: SfxName): void {
    if (!this.sfxEnabled) return;
    const now = performance.now();
    const prev = this.lastPlayed.get(name) || 0;
    if (now - prev < 55) return;
    this.lastPlayed.set(name, now);

    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      } catch {
        return;
      }
    }
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const t = this.ctx.currentTime;
    switch (name) {
      case 'select':
        this.tone(520, 680, 0.06, 'triangle', 0.14, t);
        break;
      case 'sword_clash':
        this.tone(360, 140, 0.09, 'sawtooth', 0.16, t);
        this.noise(0.06, 0.12, t);
        break;
      case 'arrow_shot':
        this.tone(920, 320, 0.08, 'sine', 0.12, t);
        break;
      case 'catapult_explosion':
      case 'knockback':
        this.tone(140, 42, 0.28, 'sawtooth', 0.24, t);
        this.noise(0.24, 0.22, t);
        break;
      case 'heal':
        this.tone(440, 660, 0.15, 'sine', 0.16, t);
        this.tone(660, 880, 0.2, 'sine', 0.14, t + 0.08);
        break;
      case 'buff':
      case 'rally_cry':
        this.tone(330, 440, 0.12, 'triangle', 0.18, t);
        this.tone(440, 660, 0.22, 'triangle', 0.18, t + 0.1);
        break;
      case 'boss_horn':
        this.tone(165, 148, 0.42, 'sawtooth', 0.22, t);
        this.tone(247, 220, 0.42, 'triangle', 0.14, t + 0.05);
        break;
      case 'lightning':
        this.noise(0.2, 0.22, t);
        this.tone(1200, 180, 0.18, 'sawtooth', 0.16, t);
        break;
      case 'ice':
        this.tone(1100, 740, 0.18, 'sine', 0.16, t);
        this.tone(1480, 980, 0.16, 'triangle', 0.12, t + 0.05);
        break;
      case 'poison':
        this.tone(280, 180, 0.18, 'sine', 0.14, t);
        this.tone(220, 340, 0.16, 'triangle', 0.1, t + 0.08);
        break;
      case 'hooves':
        this.tone(180, 90, 0.12, 'square', 0.14, t);
        this.tone(160, 80, 0.12, 'square', 0.12, t + 0.09);
        break;
      case 'gold_pickup':
        this.tone(880, 1320, 0.09, 'sine', 0.16, t);
        this.tone(1174, 1760, 0.12, 'sine', 0.14, t + 0.06);
        break;
      case 'level_up':
      case 'summon':
        this.tone(440, 554, 0.1, 'triangle', 0.18, t);
        this.tone(554, 659, 0.1, 'triangle', 0.18, t + 0.08);
        this.tone(659, 880, 0.24, 'triangle', 0.2, t + 0.16);
        break;
      case 'victory':
        this.tone(523, 523, 0.12, 'triangle', 0.2, t);
        this.tone(659, 659, 0.12, 'triangle', 0.2, t + 0.12);
        this.tone(784, 784, 0.14, 'triangle', 0.2, t + 0.24);
        this.tone(1046, 1046, 0.35, 'triangle', 0.22, t + 0.38);
        break;
      case 'defeat':
        this.tone(330, 293, 0.18, 'sawtooth', 0.16, t);
        this.tone(262, 196, 0.38, 'sawtooth', 0.18, t + 0.18);
        break;
    }
  }

  private tone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private noise(duration: number, volume: number, startTime: number): void {
    if (!this.ctx) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }
}

export const soundEngine = new SoundEngine();
