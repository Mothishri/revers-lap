import { SOUND_CONFIG } from "./soundConfig.js";

/**
 * Manages audio files in assets/audio/ with automatic Web Audio API
 * fallback tones until real sound files are provided.
 */
export class AudioManager {
  constructor() {
    this.muted = false;
    this.sfxVolume = 0.8;
    this.musicVolume = 0.4;
    this.ctx = null;
    this.cache = new Map();
    this.preloadSounds();
  }

  preloadSounds() {
    for (const [key, cfg] of Object.entries(SOUND_CONFIG)) {
      if (!cfg.src) continue;
      const audio = new Audio();
      audio.src = cfg.src;
      audio.preload = "auto";
      audio.loop = Boolean(cfg.loop);
      audio.volume = this.computeVolume(cfg);
      audio.addEventListener("error", () => {
        this.cache.delete(key);
      });
      this.cache.set(key, audio);
    }
  }

  computeVolume(cfg) {
    const base = cfg.volume ?? 0.6;
    const channel = cfg.loop ? this.musicVolume : this.sfxVolume;
    return Math.max(0, Math.min(1, base * channel));
  }

  applyVolumes() {
    for (const [key, audio] of this.cache.entries()) {
      const cfg = SOUND_CONFIG[key];
      if (cfg) {
        audio.volume = this.computeVolume(cfg);
      }
    }
  }

  setSfxVolume(value) {
    this.sfxVolume = Math.max(0, Math.min(1, value));
    this.applyVolumes();
  }

  setMusicVolume(value) {
    this.musicVolume = Math.max(0, Math.min(1, value));
    this.applyVolumes();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      for (const audio of this.cache.values()) {
        if (audio.loop) audio.pause();
      }
    }
    return this.muted;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  play(key) {
    if (this.muted) return;
    const cfg = SOUND_CONFIG[key];
    if (!cfg) return;

    const audio = this.cache.get(key);
    if (audio && audio.readyState >= 2) {
      audio.volume = this.computeVolume(cfg);
      audio.currentTime = 0;
      audio.play().catch(() => this.playFallback(cfg.fallback));
      return;
    }

    this.playFallback(cfg.fallback);
  }

  playFallback(fallback) {
    if (!fallback || this.muted || this.sfxVolume <= 0) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const peak = Math.max(0.002, 0.1 * this.sfxVolume);

    osc.type = fallback.type || "sine";
    osc.frequency.setValueAtTime(fallback.freq, now);

    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + fallback.duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + fallback.duration);
  }
}
