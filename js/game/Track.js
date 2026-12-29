import { GAME_CONFIG } from "../config.js";

/**
 * Elliptical circuit track with counter-clockwise (reverse) direction checks
 * and sequential checkpoint validation.
 */
export class Track {
  constructor(config = GAME_CONFIG.track) {
    this.checkpointCount = GAME_CONFIG.race.checkpoints;
    this.applyConfig(config);
  }

  applyConfig(config, colors = GAME_CONFIG.colors) {
    this.cx = config.centerX;
    this.cy = config.centerY;
    this.outerRx = config.outerRadiusX;
    this.outerRy = config.outerRadiusY;
    this.innerRx = config.innerRadiusX;
    this.innerRy = config.innerRadiusY;

    this.midRx = (this.outerRx + this.innerRx) / 2;
    this.midRy = (this.outerRy + this.innerRy) / 2;
    this.colors = {
      ...GAME_CONFIG.colors,
      ...colors,
    };
  }

  getSpawnPoint() {
    // Bottom straight, facing right (counter-clockwise direction on canvas)
    return {
      x: this.cx,
      y: this.cy + this.midRy,
      angle: 0,
    };
  }

  isOnRoad(x, y) {
    const dx = x - this.cx;
    const dy = y - this.cy;

    const outerNorm =
      (dx * dx) / (this.outerRx * this.outerRx) +
      (dy * dy) / (this.outerRy * this.outerRy);
    const innerNorm =
      (dx * dx) / (this.innerRx * this.innerRx) +
      (dy * dy) / (this.innerRy * this.innerRy);

    return outerNorm <= 1 && innerNorm >= 1;
  }

  /**
   * Returns normalized position angle [0, 2π) around the track center,
   * ordered counter-clockwise starting from the bottom straight (π/2).
   */
  getTrackProgressAngle(x, y) {
    const rawAngle = Math.atan2(y - this.cy, x - this.cx);
    // Shift so bottom straight (π/2) is 0, and moving CCW decreases rawAngle
    let shifted = Math.PI / 2 - rawAngle;
    while (shifted < 0) shifted += Math.PI * 2;
    while (shifted >= Math.PI * 2) shifted -= Math.PI * 2;
    return shifted;
  }

  getSectorIndex(x, y) {
    const progress = this.getTrackProgressAngle(x, y);
    const sectorSize = (Math.PI * 2) / this.checkpointCount;
    return Math.floor(progress / sectorSize) % this.checkpointCount;
  }

  /**
   * Checks whether the vehicle velocity vector aligns with counter-clockwise motion.
   * On screen coordinates (y grows downward), CCW tangent is (sin(θ), -cos(θ))
   * wait: vector from center is (dx, dy); CCW tangent is (dy, -dx).
   */
  isMovingReverseCCW(x, y, vx, vy) {
    const speed = Math.hypot(vx, vy);
    if (speed < 25) return true; // Don't flag stationary/slow car

    const dx = x - this.cx;
    const dy = y - this.cy;
    // Screen-space CCW tangent at (dx, dy) is (dy, -dx)
    const dot = vx * dy + vy * -dx;
    return dot >= -speed * 0.15;
  }
}
