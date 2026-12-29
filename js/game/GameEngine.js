import { GAME_CONFIG, GAME_STATES, LEVELS } from "../config.js";
import { InputManager } from "./InputManager.js";
import { MovingHazard } from "./MovingHazard.js";
import { Obstacle } from "./Obstacle.js";
import { Player } from "./Player.js";
import { Renderer } from "./Renderer.js";
import { StateManager } from "./StateManager.js";
import { TargetGate } from "./TargetGate.js";
import { Track } from "./Track.js";
import { TrafficCar } from "./TrafficCar.js";
import { TutorialManager } from "./TutorialManager.js";

export class GameEngine {
  constructor({ canvas, audio, onStateChange, onHudUpdate, onPauseToggle }) {
    this.audio = audio;
    this.onStateChange = onStateChange;
    this.onHudUpdate = onHudUpdate;

    this.state = new StateManager();
    this.activeLevel = LEVELS[0];
    this.track = new Track(this.activeLevel.track);
    this.track.applyConfig(this.activeLevel.track, this.activeLevel.colors);
    this.player = new Player(this.track.getSpawnPoint());
    this.player.setSpeedMultiplier(this.activeLevel.speedMultiplier);
    this.trafficCars = TrafficCar.createWave(
      this.activeLevel.trafficCount,
      this.activeLevel.trafficSpeed,
      this.track,
      { laneSwitchers: Boolean(this.activeLevel.laneSwitchers) }
    );
    this.obstacles = Obstacle.createFromConfig(
      this.activeLevel.staticObstacles || [],
      this.track
    );
    this.movingHazards = MovingHazard.createFromConfig(
      this.activeLevel.movingHazards || [],
      this.track
    );
    this.targets = this.activeLevel.simultaneousTargets
      ? TargetGate.createPair(this.track)
      : [];
    this.renderer = new Renderer(canvas);
    this.tutorial = new TutorialManager();
    this.input = new InputManager({
      onPauseToggle,
      onFirstInteraction: () => this.audio.unlock(),
    });

    this.rafId = null;
    this.lastTimestamp = 0;
    this.animTime = 0;
    this.shake = 0;
    this.lastSector = 0;
    this.wrongWayCooldown = 0;
    this.reverseBeepCooldown = 0;
    this.callouts = [];
    this.shockwaves = [];
    this.confetti = [];
    this.nearMissCooldowns = new WeakMap();

    this.loop = this.loop.bind(this);
  }

  addShockwave(x, y, color = "#fbbf24") {
    this.shockwaves.push({ x, y, radius: 10, maxRadius: 56, life: 0.36, maxLife: 0.36, color });
  }

  spawnConfetti(x, y, count = 42) {
    const palette = ["#38bdf8", "#4ade80", "#fbbf24", "#f43f5e", "#f8fafc"];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      this.confetti.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        size: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 10,
        color: palette[i % palette.length],
        life: 1.4 + Math.random() * 0.7,
        maxLife: 2.1,
      });
    }
  }

  spawnTraffic() {
    this.trafficCars = TrafficCar.createWave(
      this.activeLevel.trafficCount,
      this.activeLevel.trafficSpeed,
      this.track,
      { laneSwitchers: Boolean(this.activeLevel.laneSwitchers) }
    );
    this.obstacles = Obstacle.createFromConfig(
      this.activeLevel.staticObstacles || [],
      this.track
    );
    this.movingHazards = MovingHazard.createFromConfig(
      this.activeLevel.movingHazards || [],
      this.track
    );
    this.targets = this.activeLevel.simultaneousTargets
      ? TargetGate.createPair(this.track)
      : [];
    this.nearMissCooldowns = new WeakMap();
  }

  addCallout(text, x, y, color = "#38bdf8") {
    this.callouts.push({
      text,
      x,
      y,
      color,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  selectLevel(levelId) {
    const nextLevel = LEVELS.find((lvl) => lvl.id === levelId);
    if (!nextLevel) return;

    this.activeLevel = nextLevel;
    this.state.setLevel(nextLevel);
    this.track.applyConfig(nextLevel.track, nextLevel.colors);
    this.player.setSpeedMultiplier(nextLevel.speedMultiplier);
    this.player.reset(this.track.getSpawnPoint());
    this.spawnTraffic();
    this.emitState();
  }

  getNextLevel() {
    const idx = LEVELS.findIndex((lvl) => lvl.id === this.activeLevel.id);
    if (idx === -1 || idx >= LEVELS.length - 1) return null;
    return LEVELS[idx + 1];
  }

  startNextLevel() {
    const next = this.getNextLevel();
    if (!next) return;
    this.selectLevel(next.id);
    this.startRace();
  }

  init() {
    this.input.attach();
    this.input.bindTouchControls(document.getElementById("touchControls"));
    this.renderer.render(
      this.track,
      this.player,
      this.state,
      this.trafficCars,
      this.animTime,
      this.shake,
      this.callouts,
      this.obstacles,
      this.movingHazards,
      this.targets
    );
    this.emitState();
    this.startLoop();
  }

  startRace() {
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    this.state.resetRace();
    this.tutorial.start(Boolean(this.activeLevel.isTutorial));
    this.player.reset(this.track.getSpawnPoint());
    this.spawnTraffic();
    this.callouts = [];
    this.shockwaves = [];
    this.confetti = [];
    this.lastSector = 0;
    this.wrongWayCooldown = 0;
    this.reverseBeepCooldown = 0;
    this.shake = 0;
    this.input.clear();
    this.audio.play("start");
    this.audio.startMusic();
    this.emitState();
    this.emitHud();
  }

  pause() {
    if (this.state.status !== GAME_STATES.PLAYING) return;
    this.state.setStatus(GAME_STATES.PAUSED);
    this.audio.stopEngine();
    this.audio.stopMusic();
    this.emitState();
  }

  resume() {
    if (this.state.status !== GAME_STATES.PAUSED) return;
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }
    this.state.setStatus(GAME_STATES.PLAYING);
    this.audio.startMusic();
    this.lastTimestamp = performance.now();
    this.emitState();
  }

  goToMenu() {
    this.state.setStatus(GAME_STATES.MENU);
    this.audio.stopEngine();
    this.audio.stopMusic();
    this.player.reset(this.track.getSpawnPoint());
    this.spawnTraffic();
    this.callouts = [];
    this.shockwaves = [];
    this.confetti = [];
    this.state.wrongWay = false;
    this.shake = 0;
    this.input.clear();
    this.emitState();
  }

  triggerGameOver(reason = "Too many collisions on the circuit!") {
    if (this.state.status !== GAME_STATES.PLAYING) return;
    this.state.gameOverReason = reason;
    this.state.setStatus(GAME_STATES.GAME_OVER);
    this.audio.stopEngine();
    this.audio.stopMusic();
    this.audio.play("wrongWay");
    this.emitState();
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  loop(timestamp) {
    const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = timestamp;
    this.animTime += dt;

    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 28);
    }

    if (this.state.status === GAME_STATES.PLAYING) {
      this.update(dt);
    } else if (this.state.status === GAME_STATES.MENU) {
      for (const car of this.trafficCars) {
        car.update(dt * 0.45, this.track);
      }
      for (const hazard of this.movingHazards) {
        hazard.update(dt * 0.65, this.track);
      }
    }

    // Keep shockwaves & finish confetti animating smoothly even after finishing
    this.updateVfx(dt);

    this.renderer.render(
      this.track,
      this.player,
      this.state,
      this.trafficCars,
      this.animTime,
      this.shake,
      this.callouts,
      this.obstacles,
      this.movingHazards,
      this.targets,
      this.shockwaves,
      this.confetti
    );
    this.rafId = requestAnimationFrame(this.loop);
  }

  updateVfx(dt) {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
      } else {
        const progress = 1 - s.life / s.maxLife;
        s.radius = 10 + progress * (s.maxRadius - 10);
      }
    }
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.confetti.splice(i, 1);
      } else {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += 120 * dt;
        c.vx *= 0.98;
        c.rot += c.rotSpeed * dt;
      }
    }
  }

  updateCallouts(dt) {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      c.y -= dt * 32;
      if (c.life <= 0) {
        this.callouts.splice(i, 1);
      }
    }
  }

  updateGuideTip() {
    if (this.state.wrongWay) {
      this.state.guideTip = "WRONG WAY — TURN AROUND (SPACE / S) TO GO ↺ CCW";
      return;
    }
    if (this.player.isReversing) {
      this.state.guideTip = "REVERSE GEAR — FOLLOW AMBER GUIDE ARCS";
      return;
    }
    if (!this.state.hasMovedCCW) {
      this.state.guideTip = "DRIVE ↺ COUNTER-CLOCKWISE (W / ↑)";
      return;
    }
    if (!this.state.hasWeavedTraffic) {
      this.state.guideTip = this.activeLevel.isTutorial
        ? "LEVEL 1: FOLLOW GREEN ARROWS AROUND BARRIERS"
        : this.activeLevel.simultaneousTargets
          ? "HIT T1 & T2 TARGETS  •  AVOID SWEEPING HAZARDS!"
          : "DODGE ONCOMING CARS BETWEEN L1 & L2";
      return;
    }
    if (!this.state.hasCompletedSector) {
      this.state.guideTip = "HOLD SPACE TO HANDBRAKE  •  S / ↓ TO REVERSE";
      return;
    }
    this.state.guideTip = "";
  }

  update(dt) {
    this.state.elapsedMs += dt * 1000;
    if (this.wrongWayCooldown > 0) this.wrongWayCooldown -= dt;
    if (this.reverseBeepCooldown > 0) this.reverseBeepCooldown -= dt;

    this.updateCallouts(dt);

    const inputState = this.input.getState();
    const onRoad = this.track.isOnRoad(this.player.x, this.player.y);
    this.player.update(dt, inputState, onRoad);

    // Update continuous engine/movement sound pitch & volume
    const speedRatio = Math.min(1.2, Math.abs(this.player.speed) / (GAME_CONFIG.player.maxSpeed * this.activeLevel.speedMultiplier));
    this.audio.updateEngine(speedRatio, this.player.isReversing);

    // Update dynamic sweeping moving hazards across both lanes (Level 2)
    for (const hazard of this.movingHazards) {
      hazard.update(dt, this.track);
      const dist = Math.hypot(this.player.x - hazard.x, this.player.y - hazard.y);
      if (dist < hazard.radius + 14) {
        if (this.player.applyBump(hazard.x, hazard.y)) {
          this.shake = 10;
          this.state.bumps = (this.state.bumps || 0) + 1;
          this.state.streak = 1;
          this.state.streakTimer = 0;
          this.audio.play("collision");
          this.addShockwave((this.player.x + hazard.x) / 2, (this.player.y + hazard.y) / 2, "#f43f5e");
          this.addCallout("HAZARD HIT!", this.player.x, this.player.y - 26, "#f43f5e");
        }
      }
    }

    // Check simultaneous active targets (Level 2 precision driving!)
    for (let i = 0; i < this.targets.length; i++) {
      const target = this.targets[i];
      const dist = Math.hypot(this.player.x - target.x, this.player.y - target.y);
      if (dist < target.radius + 14) {
        const other = this.targets[i === 0 ? 1 : 0];
        this.state.targetsHit = (this.state.targetsHit || 0) + 1;
        this.state.score += 200 * this.state.streak;
        this.audio.play("target");
        this.addCallout(
          `TARGET ${target.id} HIT! +${200 * this.state.streak}`,
          target.x,
          target.y - 24,
          target.id === "T1" ? "#22d3ee" : "#fbbf24"
        );
        target.relocate(this.track, other, this.obstacles);
      }
    }

    // Check collisions with static lane obstacles (beginner-friendly soft bounce + tip)
    for (const obs of this.obstacles) {
      const dist = Math.hypot(this.player.x - obs.x, this.player.y - obs.y);
      if (dist < obs.radius + 12) {
        if (this.player.applyBump(obs.x, obs.y)) {
          this.shake = 7;
          this.state.bumps = (this.state.bumps || 0) + 1;
          this.state.streak = 1;
          this.state.streakTimer = 0;
          this.audio.play("collision");
          this.addCallout(
            "HOLD S / ↓ TO REVERSE",
            this.player.x,
            this.player.y - 26,
            "#fbbf24"
          );
        }
      } else if (dist < obs.radius + 44 && this.player.speedKmh > 20) {
        const lastTime = this.nearMissCooldowns.get(obs) ?? -99;
        if (this.animTime - lastTime > 2.4 && this.activeLevel.isTutorial) {
          this.nearMissCooldowns.set(obs, this.animTime);
          this.state.hasWeavedTraffic = true;
          this.state.score += 50;
          this.audio.play("nearMiss");
          this.addCallout("CLEAN PASS +50", this.player.x, this.player.y - 26, "#4ade80");
        }
      }
    }

    // Track Reverse Gear objective completion & play subtle reverse beep
    if (this.player.gear === "R" && this.player.speed < -18) {
      if (!this.state.usedReverseGear) {
        this.state.usedReverseGear = true;
        this.state.score += 50;
        this.addCallout("REVERSE GEAR ✓ +50", this.player.x, this.player.y - 30, "#4ade80");
      }
      if (this.reverseBeepCooldown <= 0) {
        this.audio.play("reverseBeep");
        this.reverseBeepCooldown = 0.55;
      }
    }

    // Update oncoming clockwise traffic & check collisions + near misses
    for (const car of this.trafficCars) {
      car.update(dt, this.track);
      const dist = Math.hypot(this.player.x - car.x, this.player.y - car.y);
      if (dist < 24) {
        if (this.player.applyBump(car.x, car.y)) {
          this.shake = 9;
          this.state.bumps = (this.state.bumps || 0) + 1;
          this.state.streak = 1;
          this.state.streakTimer = 0;
          this.audio.play("collision");
          this.addCallout("BUMP!", this.player.x, this.player.y - 24, "#f87171");
        }
      } else if (dist < 56 && this.player.speedKmh > 28) {
        const lastTime = this.nearMissCooldowns.get(car) ?? -99;
        if (this.animTime - lastTime > 1.8) {
          this.nearMissCooldowns.set(car, this.animTime);
          this.state.hasWeavedTraffic = true;
          this.state.nearMisses += 1;
          this.state.streak = Math.min(5, this.state.streak + 1);
          this.state.streakTimer = 4.0;
          const bonus = 100 * this.state.streak;
          this.state.score += bonus;
          this.audio.play("nearMiss");
          this.addCallout(
            `NEAR MISS +${bonus}`,
            this.player.x,
            this.player.y - 26,
            "#fbbf24"
          );
        }
      }
    }

    // Check reverse (counter-clockwise) direction
    const { vx, vy } = this.player.velocity;
    const isCorrectDirection = this.track.isMovingReverseCCW(
      this.player.x,
      this.player.y,
      vx,
      vy
    );
    this.state.wrongWay = !isCorrectDirection;

    if (this.state.wrongWay) {
      this.state.streak = 1;
      this.state.streakTimer = 0;
      if (this.wrongWayCooldown <= 0) {
        this.audio.play("wrongWay");
        this.wrongWayCooldown = 1.4;
      }
    } else if (this.player.speedKmh > 20) {
      this.state.hasMovedCCW = true;
      if (onRoad) {
        this.state.score += dt * 18 * this.state.streak;
      }
      if (this.state.streakTimer > 0) {
        this.state.streakTimer -= dt;
        if (this.state.streakTimer <= 0 && this.state.streak > 1) {
          this.state.streak = 1;
        }
      }
    }

    // Sequential checkpoint & lap detection
    const currentSector = this.track.getSectorIndex(this.player.x, this.player.y);
    if (currentSector === this.state.nextCheckpoint && currentSector !== 0) {
      this.state.hasCompletedSector = true;
      this.state.clearedCheckpoints = currentSector;
      this.state.score += 50;
      this.audio.play("checkpoint");
      this.addCallout(
        `CHECKPOINT ${currentSector}/3 ✓`,
        this.player.x,
        this.player.y - 26,
        "#38bdf8"
      );
      this.state.nextCheckpoint =
        (this.state.nextCheckpoint + 1) % GAME_CONFIG.race.checkpoints;
    }

    // Crossing finish line into sector 0 after clearing all 3 checkpoints
    if (
      this.lastSector === GAME_CONFIG.race.checkpoints - 1 &&
      currentSector === 0 &&
      this.state.nextCheckpoint === 0
    ) {
      this.state.lapsCompleted = Math.min(
        this.state.totalLaps,
        (this.state.lapsCompleted || 0) + 1
      );
      this.state.nextCheckpoint = 1;
      const lapBonus = 250 * this.state.streak;
      this.state.score += lapBonus;

      if (this.state.lapsCompleted >= this.state.totalLaps) {
        this.state.evaluateObjectiveBonuses(this.activeLevel);
        this.state.awardCompletionBonus(this.activeLevel);
        this.state.saveBestTime(this.state.elapsedMs);
        this.state.setStatus(GAME_STATES.FINISHED);
        this.audio.stopEngine();
        this.audio.stopMusic();
        this.audio.play("finish");
        this.spawnConfetti(this.player.x, this.player.y, 48);
        this.emitState();
      } else {
        this.state.clearedCheckpoints = 0;
        this.state.lap += 1;
        this.audio.play("lap");
        this.addCallout(
          `LAP ${this.state.lap}! +${lapBonus}`,
          this.player.x,
          this.player.y - 28,
          "#4ade80"
        );
      }
    }

    const newlyCompleted = this.state.evaluateObjectiveBonuses(this.activeLevel);
    for (const label of newlyCompleted) {
      this.addCallout(`OBJECTIVE: ${label} +250`, this.player.x, this.player.y - 34, "#4ade80");
    }

    // Update interactive step-by-step tutorial (Level 1)
    const tutResult = this.tutorial.update(dt, {
      player: this.player,
      input: inputState,
      lane: this.track.getLaneName(this.player.x, this.player.y),
      wrongWay: this.state.wrongWay,
      clearedCheckpoints: this.state.clearedCheckpoints,
    });
    if (tutResult) {
      this.state.score += tutResult.completedStep.reward;
      this.audio.play(tutResult.allDone ? "lap" : "checkpoint");
      this.addCallout(
        tutResult.allDone
          ? "TUTORIAL COMPLETE! +100"
          : `STEP DONE! +${tutResult.completedStep.reward}`,
        this.player.x,
        this.player.y - 36,
        "#38bdf8"
      );
    }

    this.updateGuideTip();
    this.lastSector = currentSector;
    this.emitHud();
  }

  emitState() {
    if (this.onStateChange) {
      const snapshot = this.state.getSnapshot(this.activeLevel);
      snapshot.hasNextLevel = Boolean(this.getNextLevel());
      snapshot.nextLevelName = this.getNextLevel()?.name || "";
      snapshot.reason = this.state.gameOverReason || "";
      this.onStateChange(snapshot);
    }
  }

  emitHud() {
    if (this.onHudUpdate) {
      this.onHudUpdate({
        levelCode: this.activeLevel.code,
        levelName: this.activeLevel.name,
        gameStatus: this.state.status,
        lap: this.state.lap,
        totalLaps: this.state.totalLaps,
        elapsedMs: this.state.elapsedMs,
        speedKmh: this.player.speedKmh,
        gear: this.player.gear,
        lane: this.track.getLaneName(this.player.x, this.player.y),
        score: Math.round(this.state.score || 0),
        streak: this.state.streak || 1,
        objectives: this.state.getObjectives(this.activeLevel),
        tutorial: this.tutorial.getSnapshot(),
        wrongWay: this.state.wrongWay,
        guideTip: this.state.guideTip || "",
      });
    }
  }
}
