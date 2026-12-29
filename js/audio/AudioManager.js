import { SOUND_CONFIG } from "./soundConfig.js";

/**
 * Manages audio files in assets/audio/ with rich Web Audio API synthesized
 * fallbacks for background music, continuous engine sound, collision crunch,
 * and level completion fanfare so the game sounds great out of the box.
 */
export class AudioManager {
  constructor() {
    this.muted = false;
    this.sfxVolume = 0.8;
    this.musicVolume = 0.4;
    this.ctx = null;
    this.cache = new Map();

    // Continuous engine sound nodes
    this.engineOsc = null;
    this.engineGain = null;

    // Procedural background music loop
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicPlaying = false;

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
    if (this.engineGain && this.ctx && (this.muted || this.sfxVolume <= 0)) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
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
      this.stopEngine();
      this.stopMusic();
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

  /**
   * Starts the upbeat procedural synthwave background music loop
   * (or plays assets/audio/music-theme.mp3 if provided).
   */
  startMusic() {
    if (this.muted || this.musicPlaying) return;
    this.unlock();

    const fileMusic = this.cache.get("musicTheme");
    if (fileMusic && fileMusic.readyState >= 2) {
      fileMusic.volume = this.computeVolume(SOUND_CONFIG.musicTheme);
      fileMusic.play().catch(() => {});
      this.musicPlaying = true;
      return;
    }

    if (!this.ctx) return;
    this.musicPlaying = true;
    const bassNotes = [110, 110, 146.83, 146.83, 130.81, 130.81, 164.81, 146.83];
    const leadNotes = [440, 523.25, 587.33, 659.25, 587.33, 523.25, 440, 392];

    const tick = () => {
      if (!this.musicPlaying || this.muted || !this.ctx) return;
      const vol = this.musicVolume * 0.045;
      if (vol <= 0.001) return;

      const now = this.ctx.currentTime;
      const idx = this.musicStep % bassNotes.length;

      // Soft pulsing bass note
      const bass = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bass.type = "triangle";
      bass.frequency.setValueAtTime(bassNotes[idx], now);
      bassGain.gain.setValueAtTime(vol, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      bass.connect(bassGain);
      bassGain.connect(this.ctx.destination);
      bass.start(now);
      bass.stop(now + 0.24);

      // Subtle off-beat arpeggio synth
      if (this.musicStep % 2 === 0) {
        const lead = this.ctx.createOscillator();
        const leadGain = this.ctx.createGain();
        lead.type = "sine";
        lead.frequency.setValueAtTime(leadNotes[idx], now + 0.04);
        leadGain.gain.setValueAtTime(vol * 0.45, now + 0.04);
        leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        lead.connect(leadGain);
        leadGain.connect(this.ctx.destination);
        lead.start(now + 0.04);
        lead.stop(now + 0.22);
      }

      this.musicStep += 1;
    };

    tick();
    this.musicTimer = window.setInterval(tick, 240);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    const fileMusic = this.cache.get("musicTheme");
    if (fileMusic) {
      fileMusic.pause();
    }
  }

  /**
   * Smoothly updates the continuous engine hum based on speed and gear.
   */
  updateEngine(speedRatio, isReversing = false) {
    if (this.muted || this.sfxVolume <= 0) {
      this.stopEngine();
      return;
    }
    if (!this.ctx || this.ctx.state !== "running") return;

    if (!this.engineOsc || !this.engineGain) {
      this.engineOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engineOsc.type = "sawtooth";
      this.engineGain.gain.setValueAtTime(0, this.ctx.currentTime);

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(340, this.ctx.currentTime);

      this.engineOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
    }

    const clamped = Math.max(0, Math.min(1.2, speedRatio));
    const baseFreq = isReversing ? 78 : 58;
    const targetFreq = baseFreq + clamped * 125;
    const targetGain = (0.008 + clamped * 0.032) * this.sfxVolume;

    const now = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.06);
  }

  stopEngine() {
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.engineOsc = null;
    }
    if (this.engineGain) {
      try {
        this.engineGain.disconnect();
      } catch {
        // Ignore
      }
      this.engineGain = null;
    }
  }

  play(key) {
    if (this.muted) return;
    const cfg = SOUND_CONFIG[key];
    if (!cfg) return;

    const audio = this.cache.get(key);
    if (audio && audio.readyState >= 2) {
      audio.volume = this.computeVolume(cfg);
      audio.currentTime = 0;
      audio.play().catch(() => this.playSynthSfx(key, cfg.fallback));
      return;
    }

    this.playSynthSfx(key, cfg.fallback);
  }

  playSynthSfx(key, fallback) {
    if (this.muted || this.sfxVolume <= 0) return;
    this.unlock();
    if (!this.ctx) return;

    if (key === "collision") {
      this.playCollisionSfx();
      return;
    }
    if (key === "finish") {
      this.playFanfareSfx();
      return;
    }
    this.playFallback(fallback);
  }

  playCollisionSfx() {
    const now = this.ctx.currentTime;
    const vol = Math.max(0.02, 0.16 * this.sfxVolume);

    // Low impact thud
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);

    // Short metallic noise crunch
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.12);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(vol * 0.55, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    noise.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);
    noise.start(now);
  }

  playFanfareSfx() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = this.ctx.currentTime;
    const vol = Math.max(0.01, 0.12 * this.sfxVolume);

    notes.forEach((freq, i) => {
      const t = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (i === notes.length - 1 ? 0.45 : 0.18));
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.5);
    });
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
