import type { SoundCue } from '../game/sound';

const KEY = 'hollowmere.audio';

export interface AudioSettings {
  muted: boolean;
  effects: number;
  music: number;
  ambience: number;
}

const DEFAULTS: AudioSettings = { muted: false, effects: 0.5, music: 0.5, ambience: 0.5 };

export function readAudioSettings(): AudioSettings {
  const saved = localStorage.getItem(KEY);
  if (!saved) return { ...DEFAULTS };
  try {
    const data: unknown = JSON.parse(saved);
    if (!data || typeof data !== 'object') throw new Error('Audio settings are not an object');
    const settings = data as Partial<AudioSettings>;
    const volume = (v: unknown, fallback: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
    return {
      muted: settings.muted === true,
      effects: volume(settings.effects, DEFAULTS.effects),
      music: volume(settings.music, DEFAULTS.music),
      ambience: volume(settings.ambience, DEFAULTS.ambience),
    };
  } catch (err) {
    console.warn('Could not read audio settings', err);
    return { ...DEFAULTS };
  }
}

export class Sound {
  settings = readAudioSettings();
  private context: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private unlocked = false;
  private voices = 0;

  constructor() {
    const unlock = () => this.unlock();
    document.addEventListener('pointerdown', unlock);
    document.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', () => {
      if (!this.context) return;
      const task = document.hidden ? this.context.suspend() : this.unlocked ? this.context.resume() : null;
      task?.catch((err) => console.warn('Audio state change failed', err));
    });
    document.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('button, canvas')) this.play('ui');
    });
  }

  private unlock() {
    if (document.hidden) return;
    try {
      this.context ??= new AudioContext();
      this.unlocked = true;
      if (this.context.state !== 'running') this.context.resume().catch((err) => console.warn('Audio could not start', err));
    } catch (err) {
      console.warn('Audio is unavailable', err);
    }
  }

  save(settings: AudioSettings) {
    localStorage.setItem(KEY, JSON.stringify(settings));
    this.settings = settings;
  }

  play(cue: SoundCue) {
    const context = this.context;
    if (context?.state !== 'running' || this.settings.muted || this.settings.effects <= 0 || this.voices >= 8) return;
    const notes: Record<SoundCue, [number, number, number]> = {
      ui: [510, 420, 0.045], error: [200, 150, 0.12], gather: [320, 220, 0.075],
      chop: [180, 90, 0.08], mine: [730, 530, 0.09], fish: [390, 240, 0.13], forage: [390, 290, 0.06],
      make: [460, 360, 0.09], swing: [200, 130, 0.075], shot: [480, 210, 0.08],
      magic: [440, 700, 0.14], hit: [180, 90, 0.085], miss: [280, 190, 0.055],
      offer: [540, 700, 0.17], coins: [900, 1200, 0.08], defeat: [290, 150, 0.18], rare: [950, 1500, 0.3],
      xp: [660, 750, 0.035], level: [440, 880, 0.25], quest: [520, 1040, 0.35],
      meadow_chime: [880, 1320, 0.22],
    };
    const [start, end, duration] = notes[cue] ?? notes.ui;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = ['chop', 'mine', 'make', 'hit'].includes(cue) ? 'triangle' : 'sine';
    oscillator.frequency.setValueAtTime(start, now);
    oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime((cue === 'xp' ? 0.008 : 0.035) * this.settings.effects, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    let noise: AudioBufferSourceNode | undefined;
    let filter: BiquadFilterNode | undefined;
    let noiseGain: GainNode | undefined;
    if (['chop', 'mine', 'fish', 'forage', 'make', 'hit'].includes(cue)) {
      if (!this.noise) {
        this.noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.12), context.sampleRate);
        const samples = this.noise.getChannelData(0);
        let state = 1234567;
        for (let i = 0; i < samples.length; i++) {
          state = (Math.imul(state, 1664525) + 1013904223) | 0;
          samples[i] = state / 2147483648;
        }
      }
      noise = context.createBufferSource();
      noise.buffer = this.noise;
      filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cue === 'mine' ? 2400 : 1100;
      noiseGain = context.createGain();
      noiseGain.gain.value = 0.18;
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(gain);
      noise.start(now);
      noise.stop(now + duration);
    }
    this.voices++;
    oscillator.onended = () => { this.voices--; oscillator.disconnect(); noise?.disconnect(); filter?.disconnect(); noiseGain?.disconnect(); gain.disconnect(); };
    oscillator.start(now);
    oscillator.stop(now + duration);
  }
}
