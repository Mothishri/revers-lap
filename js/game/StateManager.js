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
    this.targetsHit = 0;
    this.bumps = 0;
    this.clearedCheckpoints = 0;
    this.totalCheckpointsPerLap = GAME_CONFIG.race.checkpoints - 1; // 3 gates (sectors 1..3)
    this.lapsCompleted = 0;
    this.usedReverseGear = false;
    this.cleanPasses = 0;
    this.stars = 0;
    this.awardedObjectives = new Set();
    this.completionBonusAwarded = false;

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

  getObjectives(levelConfig = {}) {
    const isTutorial = typeof levelConfig === "boolean" ? levelConfig : Boolean(levelConfig.isTutorial);
    const id = typeof levelConfig === "object" ? levelConfig.id || this.levelId : this.levelId;
    const lapsDone = this.lapsCompleted || 0;
    const cpDone = this.clearedCheckpoints || 0;
    const cpTotal = this.totalCheckpointsPerLap || 3;
    const nearMisses = this.nearMisses || 0;
    const bumps = this.bumps || 0;

    // Level 1: Beginner Reverse-Driving Tutorial
    if (isTutorial || id === "sunset-oval") {
      return [
        {
          label: "Pass Checkpoints",
          progress: `${cpDone}/${cpTotal}`,
          done: cpDone >= cpTotal,
        },
        {
          label: "Reverse Laps",
          progress: `${lapsDone}/${this.totalLaps}`,
          done: lapsDone >= this.totalLaps,
        },
        {
          label: "Use Reverse Gear (S / ↓)",
          progress: this.usedReverseGear ? "✓" : "0/1",
          done: Boolean(this.usedReverseGear),
        },
      ];
    }

    // Level 2: Harbor Speedway — Dual Simultaneous Targets, Moving Hazards & Clean Run
    if (id === "harbor-speedway") {
      const targetGoal = levelConfig.targetGoal || 6;
      const maxBumps = levelConfig.maxBumps ?? 2;
      const targetsHit = this.targetsHit || 0;

      return [
        {
          label: `Hit Targets (T1/T2)`,
          progress: `${targetsHit}/${targetGoal}`,
          done: targetsHit >= targetGoal,
        },
        {
          label: "Near-Miss Weaves",
          progress: `${nearMisses}/3`,
          done: nearMisses >= 3,
        },
        {
          label: `Clean Run (≤${maxBumps} bumps)`,
          progress: `${bumps}/${maxBumps}`,
          done: bumps <= maxBumps,
        },
      ];
    }

    // Level 3: Apex Night Ring — High-Speed Survival & Score
    return [
      {
        label: "Reverse Laps",
        progress: `${lapsDone}/${this.totalLaps}`,
        done: lapsDone >= this.totalLaps,
      },
      {
        label: "Near-Miss Weaves",
        progress: `${nearMisses}/5`,
        done: nearMisses >= 5,
      },
      {
        label: "Score Target (2500)",
        progress: `${Math.round(this.score || 0)}`,
        done: (this.score || 0) >= 2500,
      },
    ];
  }

  computeStars(levelConfig = {}) {
    const objectives = this.getObjectives(levelConfig);
    const completed = objectives.filter((o) => o.done).length;
    if (this.lapsCompleted >= this.totalLaps) {
      return Math.max(1, Math.min(3, completed));
    }
    return 0;
  }

  /**
   * Awards one-time points whenever an objective transitions to completed.
   * Returns an array of newly completed objective labels.
   */
  evaluateObjectiveBonuses(levelConfig = {}) {
    const newlyCompleted = [];
    const objectives = this.getObjectives(levelConfig);
    for (const obj of objectives) {
      if (obj.done && !this.awardedObjectives.has(obj.label)) {
        this.awardedObjectives.add(obj.label);
        this.score += 250;
        newlyCompleted.push(obj.label);
      }
    }
    return newlyCompleted;
  }

  /**
   * Awards final completion bonus based on level finish, star rating, and clean driving.
   */
  awardCompletionBonus(levelConfig = {}) {
    if (this.completionBonusAwarded) return 0;
    this.completionBonusAwarded = true;
    const stars = this.computeStars(levelConfig);
    const baseFinishBonus = 500;
    const starBonus = stars * 200;
    const cleanBonus = this.bumps === 0 ? 300 : 0;
    const total = baseFinishBonus + starBonus + cleanBonus;
    this.score += total;
    return total;
  }

  getSnapshot(levelConfig = {}) {
    const objectives = this.getObjectives(levelConfig);
    return {
      status: this.status,
      levelId: this.levelId,
      levelName: this.levelName,
      lap: this.lap,
      totalLaps: this.totalLaps,
      lapsCompleted: this.lapsCompleted || 0,
      elapsedMs: this.elapsedMs,
      bestTimeMs: this.bestTimeMs,
      wrongWay: this.wrongWay,
      score: Math.round(this.score || 0),
      streak: this.streak || 1,
      nearMisses: this.nearMisses || 0,
      bumps: this.bumps || 0,
      clearedCheckpoints: this.clearedCheckpoints || 0,
      nextCheckpoint: this.nextCheckpoint,
      objectives,
      objectivesDone: objectives.filter((o) => o.done).length,
      objectivesTotal: objectives.length,
      stars: this.computeStars(levelConfig),
      guideTip: this.guideTip || "",
    };
  }
}
