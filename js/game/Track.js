import { GAME_CONFIG } from "../config.js";

/**
 * Two-lane elliptical circuit track with counter-clockwise (reverse) direction
 * checks, explicit inner/outer lane helpers, and sequential checkpoint validation.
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

    // Lane divider sits halfway between inner and outer track edges
    this.midRx = (this.outerRx + this.innerRx) / 2;
    this.midRy = (this.outerRy + this.innerRy) / 2;

    // Lane centerlines: lane 0 = Inner Lane, lane 1 = Outer Lane
    this.laneRadii = [
      {
        rx: (this.innerRx + this.midRx) / 2,
        ry: (this.innerRy + this.midRy) / 2,
      },
      {
        rx: (this.midRx + this.outerRx) / 2,
        ry: (this.midRy + this.outerRy) / 2,
      },
    ];

    this.colors = {
      ...GAME_CONFIG.colors,
      ...colors,
    };
  }

  getLaneCenterRadii(laneIndex = 0) {
    return this.laneRadii[laneIndex === 1 ? 1 : 0];
  }

  getPointOnLane(angle, laneIndex = 0) {
    const { rx, ry } = this.getLaneCenterRadii(laneIndex);
    return {
      x: this.cx + Math.cos(angle) * rx,
      y: this.cy + Math.sin(angle) * ry,
    };
  }

  /**
   * Returns heading angle along the elliptical lane tangent.
   * direction = -1 for CCW (reverse), +1 for CW (standard/oncoming).
   */
  getTangentAngle(angle, laneIndex = 0, direction = -1) {
    const { rx, ry } = this.getLaneCenterRadii(laneIndex);
    const tx = -Math.sin(angle) * rx * direction;
    const ty = Math.cos(angle) * ry * direction;
    return Math.atan2(ty, tx);
  }

  getSpawnPoint() {
    // Position cleanly behind (just left of) the bottom finish line inside Lane 0 (Inner Lane),
    // aligned precisely with the counter-clockwise tangent.
    const spawnAngle = Math.PI / 2 + 0.14;
    const pos = this.getPointOnLane(spawnAngle, 0);
    const angle = this.getTangentAngle(spawnAngle, 0, -1);
    return {
      x: pos.x,
      y: pos.y,
      angle,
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
   * Returns "INNER", "OUTER", or "OFF TRACK".
   */
  getLaneName(x, y) {
    if (!this.isOnRoad(x, y)) return "OFF TRACK";
    const dx = x - this.cx;
    const dy = y - this.cy;
    const midNorm =
      (dx * dx) / (this.midRx * this.midRx) +
      (dy * dy) / (this.midRy * this.midRy);
    return midNorm <= 1 ? "INNER" : "OUTER";
  }

  /**
   * Returns normalized position angle [0, 2π) around the track center,
   * ordered counter-clockwise starting from the bottom straight (π/2).
   */
  getTrackProgressAngle(x, y) {
    const rawAngle = Math.atan2(y - this.cy, x - this.cx);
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
   */
  isMovingReverseCCW(x, y, vx, vy) {
    const speed = Math.hypot(vx, vy);
    if (speed < 25) return true;

    const dx = x - this.cx;
    const dy = y - this.cy;
    // Screen-space CCW tangent at (dx, dy) is (dy, -dx)
    const dot = vx * dy + vy * -dx;
    return dot >= -speed * 0.15;
  }
}
