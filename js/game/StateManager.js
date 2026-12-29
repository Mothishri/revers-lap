import { GAME_CONFIG, GAME_STATES, LEVELS } from "../config.js";

export class StateManager {
  constructor() {
    const initialLevel = LEVELS[0];
    this.status = GAME_STATES.MENU;
    this.levelId = initialLevel.id;
    this.levelName = initialLevel.name;
    this.lap = 1;
    this.totalLaps = initialLevel.laps;
    this.elapsedMs = 0;
    this.bestTimeMs = this.loadBestTime(this.levelId);
    this.wrongWay = false;
    this.nextCheckpoint = 1;
  }

  setLevel(level) {
    this.levelId = level.id;
    this.levelName = level.name;
    this.totalLaps = level.laps;
    this.bestTimeMs = this.loadBestTime(this.levelId);
  }

  resetRace() {
    this.status = GAME_STATES.PLAYING;
    this.lap = 1;
    this.elapsedMs = 0;
    this.wrongWay = false;
    this.nextCheckpoint = 1;

    // Reverse-driving gameplay feedback & scoring
    this.score = 0;
    this.streak = 1;
    this.streakTimer = 0;
    this.nearMisses = 0;

    // Progressive in-game onboarding tips (cleared by playing!)
    this.hasMovedCCW = false;
    this.hasWeavedTraffic = false;
    this.hasCompletedSector = false;
    this.guideTip = "DRIVE ↺ COUNTER-CLOCKWISE (W / ↑)";
  }

  setStatus(nextStatus) {
    this.status = nextStatus;
  }

  getStorageKey(levelId = this.levelId) {
    return `${GAME_CONFIG.race.bestTimeStorageKey}_${levelId}`;
  }

  saveBestTime(timeMs) {
    if (this.bestTimeMs === null || timeMs < this.bestTimeMs) {
      this.bestTimeMs = timeMs;
      try {
        localStorage.setItem(this.getStorageKey(), String(Math.round(timeMs)));
      } catch {
        // Ignore storage errors (e.g., restricted context)
      }
    }
  }

  loadBestTime(levelId = this.levelId) {
    try {
      const raw = localStorage.getItem(this.getStorageKey(levelId));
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
      levelId: this.levelId,
      levelName: this.levelName,
      lap: this.lap,
      totalLaps: this.totalLaps,
      elapsedMs: this.elapsedMs,
      bestTimeMs: this.bestTimeMs,
      wrongWay: this.wrongWay,
      score: Math.round(this.score || 0),
      streak: this.streak || 1,
      nearMisses: this.nearMisses || 0,
      guideTip: this.guideTip || "",
    };
  }
}
