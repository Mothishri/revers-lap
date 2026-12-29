import { GAME_CONFIG, GAME_STATES, LEVELS } from "../config.js";
import { InputManager } from "./InputManager.js";
import { Player } from "./Player.js";
import { Renderer } from "./Renderer.js";
import { StateManager } from "./StateManager.js";
import { Track } from "./Track.js";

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
    this.renderer = new Renderer(canvas);
    this.input = new InputManager({ onPauseToggle });

    this.rafId = null;
    this.lastTimestamp = 0;
    this.lastSector = 0;
    this.wrongWayCooldown = 0;

    this.loop = this.loop.bind(this);
  }

  selectLevel(levelId) {
    const nextLevel = LEVELS.find((lvl) => lvl.id === levelId);
    if (!nextLevel) return;

    this.activeLevel = nextLevel;
    this.state.setLevel(nextLevel);
    this.track.applyConfig(nextLevel.track, nextLevel.colors);
    this.player.setSpeedMultiplier(nextLevel.speedMultiplier);
    this.player.reset(this.track.getSpawnPoint());
    this.emitState();
  }

  init() {
    this.input.attach();
    this.renderer.render(this.track, this.player, this.state);
    this.emitState();
    this.startLoop();
  }

  startRace() {
    this.state.resetRace();
    this.player.reset(this.track.getSpawnPoint());
    this.lastSector = 0;
    this.wrongWayCooldown = 0;
    this.input.clear();
    this.audio.play("start");
    this.emitState();
    this.emitHud();
  }

  pause() {
    if (this.state.status !== GAME_STATES.PLAYING) return;
    this.state.setStatus(GAME_STATES.PAUSED);
    this.emitState();
  }

  resume() {
    if (this.state.status !== GAME_STATES.PAUSED) return;
    this.state.setStatus(GAME_STATES.PLAYING);
    this.lastTimestamp = performance.now();
    this.emitState();
  }

  goToMenu() {
    this.state.setStatus(GAME_STATES.MENU);
    this.player.reset(this.track.getSpawnPoint());
    this.state.wrongWay = false;
    this.input.clear();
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

    if (this.state.status === GAME_STATES.PLAYING) {
      this.update(dt);
    }

    this.renderer.render(this.track, this.player, this.state);
    this.rafId = requestAnimationFrame(this.loop);
  }

  update(dt) {
    this.state.elapsedMs += dt * 1000;
    if (this.wrongWayCooldown > 0) {
      this.wrongWayCooldown -= dt;
    }

    const onRoad = this.track.isOnRoad(this.player.x, this.player.y);
    this.player.update(dt, this.input.getState(), onRoad);

    // Check reverse (counter-clockwise) direction
    const { vx, vy } = this.player.velocity;
    const isCorrectDirection = this.track.isMovingReverseCCW(
      this.player.x,
      this.player.y,
      vx,
      vy
    );
    this.state.wrongWay = !isCorrectDirection;

    if (this.state.wrongWay && this.wrongWayCooldown <= 0) {
      this.audio.play("wrongWay");
      this.wrongWayCooldown = 1.4;
    }

    // Sequential checkpoint & lap detection
    const currentSector = this.track.getSectorIndex(this.player.x, this.player.y);
    if (currentSector === this.state.nextCheckpoint) {
      this.state.nextCheckpoint =
        (this.state.nextCheckpoint + 1) % GAME_CONFIG.race.checkpoints;
    }

    // Crossing finish line into sector 0 after clearing all checkpoints
    if (
      this.lastSector === GAME_CONFIG.race.checkpoints - 1 &&
      currentSector === 0 &&
      this.state.nextCheckpoint === 0
    ) {
      this.state.nextCheckpoint = 1;
      if (this.state.lap >= this.state.totalLaps) {
        this.state.saveBestTime(this.state.elapsedMs);
        this.state.setStatus(GAME_STATES.FINISHED);
        this.audio.play("finish");
        this.emitState();
      } else {
        this.state.lap += 1;
        this.audio.play("lap");
      }
    }

    this.lastSector = currentSector;
    this.emitHud();
  }

  emitState() {
    if (this.onStateChange) {
      this.onStateChange(this.state.getSnapshot());
    }
  }

  emitHud() {
    if (this.onHudUpdate) {
      this.onHudUpdate({
        lap: this.state.lap,
        totalLaps: this.state.totalLaps,
        elapsedMs: this.state.elapsedMs,
        speedKmh: this.player.speedKmh,
        wrongWay: this.state.wrongWay,
      });
    }
  }
}
