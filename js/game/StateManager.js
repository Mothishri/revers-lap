import { GAME_CONFIG, GAME_STATES } from "../config.js";

export class StateManager {
  constructor() {
    this.status = GAME_STATES.MENU;
    this.lap = 1;
    this.totalLaps = GAME_CONFIG.race.totalLaps;
    this.elapsedMs = 0;
    this.bestTimeMs = this.loadBestTime();
    this.wrongWay = false;
    this.nextCheckpoint = 1;
  }

  resetRace() {
    this.status = GAME_STATES.PLAYING;
    this.lap = 1;
    this.elapsedMs = 0;
    this.wrongWay = false;
    this.nextCheckpoint = 1;
  }

  setStatus(nextStatus) {
    this.status = nextStatus;
  }

  saveBestTime(timeMs) {
    if (this.bestTimeMs === null || timeMs < this.bestTimeMs) {
      this.bestTimeMs = timeMs;
      try {
        localStorage.setItem(
          GAME_CONFIG.race.bestTimeStorageKey,
          String(Math.round(timeMs))
        );
      } catch {
        // Ignore storage errors (e.g., restricted context)
      }
    }
  }

  loadBestTime() {
    try {
      const raw = localStorage.getItem(GAME_CONFIG.race.bestTimeStorageKey);
      if (!raw) return null;
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  getSnapshot() {
    return {
      status: this.status,
      lap: this.lap,
      totalLaps: this.totalLaps,
      elapsedMs: this.elapsedMs,
      bestTimeMs: this.bestTimeMs,
      wrongWay: this.wrongWay,
    };
  }
}
