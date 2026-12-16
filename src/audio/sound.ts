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
      if (event.target instanceof Element && event.target.closest('button')) this.play('ui');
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
      make: [460, 360, 0.09], swing: [200, 130, 0.075], shot: [480, 210, 0.08],
      magic: [440, 700, 0.14], hit: [180, 90, 0.085], miss: [280, 190, 0.055],
      xp: [660, 750, 0.035], level: [440, 880, 0.25], quest: [520, 1040, 0.35],
    };
    const [start, end, duration] = notes[cue];
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(start, now);
    oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime((cue === 'xp' ? 0.008 : 0.035) * this.settings.effects, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    this.voices++;
    oscillator.onended = () => { this.voices--; oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(now);
    oscillator.stop(now + duration);
  }
}
