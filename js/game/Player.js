import { GAME_CONFIG } from "../config.js";

export class Player {
  constructor(spawn) {
    this.width = GAME_CONFIG.player.width;
    this.height = GAME_CONFIG.player.height;
    this.color = GAME_CONFIG.player.color;
    this.speedMultiplier = 1;
    this.reset(spawn);
  }

  setSpeedMultiplier(multiplier = 1) {
    this.speedMultiplier = multiplier;
  }

  reset(spawn) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.angle = spawn.angle;
    this.speed = 0;
    this.braking = false;
    this.hitFlash = 0;
    this.bumpCooldown = 0;
  }

  get velocity() {
    return {
      vx: Math.cos(this.angle) * this.speed,
      vy: Math.sin(this.angle) * this.speed,
    };
  }

  get speedKmh() {
    return Math.round(Math.abs(this.speed) * 0.45);
  }

  applyBump(otherX, otherY) {
    if (this.bumpCooldown > 0) return false;

    const dx = this.x - otherX;
    const dy = this.y - otherY;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    // Gentle push apart + speed loss so collision feels punchy but fair
    this.x += nx * 16;
    this.y += ny * 16;
    this.speed *= -0.28;
    this.hitFlash = 0.45;
    this.bumpCooldown = 0.55;
    return true;
  }

  update(dt, input, isOnRoad) {
    const cfg = GAME_CONFIG.player;

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.bumpCooldown > 0) this.bumpCooldown = Math.max(0, this.bumpCooldown - dt);

    this.braking = Boolean(input.brake);

    // Acceleration / braking
    if (input.accelerate) {
      this.speed += cfg.acceleration * dt;
    } else if (input.brake) {
      this.speed -= cfg.brakeForce * dt;
    } else {
      const drag = isOnRoad ? cfg.friction : cfg.offTrackFriction;
      if (Math.abs(this.speed) <= drag * dt) {
        this.speed = 0;
      } else {
        this.speed -= Math.sign(this.speed) * drag * dt;
      }
    }

    // Extra drag when off track
    const scaledMax = cfg.maxSpeed * this.speedMultiplier;
    const maxForward = isOnRoad ? scaledMax : scaledMax * 0.55;
    this.speed = Math.max(-cfg.reverseMaxSpeed, Math.min(maxForward, this.speed));

    // Steering scales smoothly with speed
    if (Math.abs(this.speed) > 8) {
      const steerFactor = Math.min(1, Math.abs(this.speed) / 140);
      const direction = this.speed >= 0 ? 1 : -1;
      if (input.left) {
        this.angle -= cfg.turnSpeed * steerFactor * direction * dt;
      }
      if (input.right) {
        this.angle += cfg.turnSpeed * steerFactor * direction * dt;
      }
    }

    // Move and clamp within canvas bounds
    this.x += Math.cos(this.angle) * this.speed * dt;
    this.y += Math.sin(this.angle) * this.speed * dt;

    const pad = 22;
    this.x = Math.max(pad, Math.min(GAME_CONFIG.canvas.width - pad, this.x));
    this.y = Math.max(pad, Math.min(GAME_CONFIG.canvas.height - pad, this.y));
  }
}
