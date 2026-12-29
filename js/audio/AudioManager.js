import { SOUND_CONFIG } from "./soundConfig.js";

/**
 * Manages audio files in assets/audio/ with automatic Web Audio API
 * fallback tones until real sound files are provided.
 */
export class AudioManager {
  constructor() {
    this.muted = false;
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
      audio.volume = cfg.volume ?? 0.6;
      audio.loop = Boolean(cfg.loop);
      audio.addEventListener("error", () => {
        this.cache.delete(key);
      });
      this.cache.set(key, audio);
    }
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
    this.muted = !this.muted;
    if (this.muted) {
      for (const audio of this.cache.values()) {
        if (audio.loop) audio.pause();
      }
    }
    return this.muted;
  }

  play(key) {
    if (this.muted) return;
    const cfg = SOUND_CONFIG[key];
    if (!cfg) return;

    const audio = this.cache.get(key);
    if (audio && audio.readyState >= 2) {
      audio.currentTime = 0;
      audio.play().catch(() => this.playFallback(cfg.fallback));
      return;
    }

    this.playFallback(cfg.fallback);
  }

  playFallback(fallback) {
    if (!fallback || this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = fallback.type || "sine";
    osc.frequency.setValueAtTime(fallback.freq, now);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + fallback.duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + fallback.duration);
  }
}
