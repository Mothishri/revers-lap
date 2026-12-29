import { GAME_CONFIG } from "../config.js";

const MAX_SKID_MARKS = 160;
const MAX_PARTICLES = 60;

export class Player {
  constructor(spawn) {
    this.width = 40;
    this.height = 20;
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

    // Velocity vector in world space for smooth drift/cornering
    this.vx = 0;
    this.vy = 0;
    this.speed = 0;

    // Smooth steering & animation states
    this.steerInput = 0;
    this.wheelAngle = 0; // visual front wheel pivot (radians)
    this.angularVelocity = 0;
    this.driftAmount = 0;
    this.accelerating = false;
    this.braking = false;
    this.isReversing = false;
    this.handbraking = false;
    this.gear = "N";
    this.onRoad = true;
    this.hitFlash = 0;
    this.bumpCooldown = 0;
    this.exhaustTimer = 0;
    this.skidTimer = 0;
    this.prevRearLeft = null;
    this.prevRearRight = null;

    // Visual effects pools
    this.skidMarks = [];
    this.particles = [];
  }

  get velocity() {
    return {
      vx: this.vx,
      vy: this.vy,
    };
  }

  get speedKmh() {
    return Math.round(Math.hypot(this.vx, this.vy) * 0.45);
  }

  getWheelPositions() {
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const rearOffset = -this.width * 0.34;
    const halfTrack = this.height * 0.46;

    return {
      rearLeft: {
        x: this.x + cos * rearOffset - sin * -halfTrack,
        y: this.y + sin * rearOffset + cos * -halfTrack,
      },
      rearRight: {
        x: this.x + cos * rearOffset - sin * halfTrack,
        y: this.y + sin * rearOffset + cos * halfTrack,
      },
    };
  }

  applyBump(otherX, otherY) {
    if (this.bumpCooldown > 0) return false;

    const dx = this.x - otherX;
    const dy = this.y - otherY;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    // Push cleanly apart and absorb momentum with subtle spin
    this.x += nx * 16;
    this.y += ny * 16;
    this.vx = this.vx * -0.22 + nx * 80;
    this.vy = this.vy * -0.22 + ny * 80;
    this.angularVelocity += (Math.random() - 0.5) * 2.2;
    this.hitFlash = 0.45;
    this.bumpCooldown = 0.55;

    // Burst of impact sparks
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      this.spawnParticle(
        (this.x + otherX) / 2,
        (this.y + otherY) / 2,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        0.28 + Math.random() * 0.2,
        3,
        "#fde047"
      );
    }

    return true;
  }

  spawnParticle(x, y, vx, vy, maxLife, size, color) {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push({ x, y, vx, vy, life: maxLife, maxLife, size, color });
  }

  updateEffects(dt, forwardSpeed, lateralSpeed) {
    // Update existing particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.size += dt * 4.5;
    }

    // Fade skid marks slowly
    for (let i = this.skidMarks.length - 1; i >= 0; i--) {
      this.skidMarks[i].alpha -= dt * 0.14;
      if (this.skidMarks[i].alpha <= 0.01) {
        this.skidMarks.splice(i, 1);
      }
    }

    // Rear tire skid marks on hard braking, drift, or off-track driving
    const isDrifting = Math.abs(lateralSpeed) > 36 && Math.abs(forwardSpeed) > 70;
    const isHardBrake = this.braking && forwardSpeed > 95;
    const leaveSkid =
      isDrifting ||
      isHardBrake ||
      (this.handbraking && Math.abs(forwardSpeed) > 35) ||
      (!this.onRoad && Math.abs(forwardSpeed) > 65);

    const { rearLeft, rearRight } = this.getWheelPositions();
    if (leaveSkid) {
      this.skidTimer -= dt;
      if (this.skidTimer <= 0 && this.prevRearLeft && this.prevRearRight) {
        const color = this.onRoad ? "rgba(15, 23, 42, 0.55)" : "rgba(120, 82, 48, 0.4)";
        this.skidMarks.push({
          x1: this.prevRearLeft.x,
          y1: this.prevRearLeft.y,
          x2: rearLeft.x,
          y2: rearLeft.y,
          alpha: 0.55,
          color,
        });
        this.skidMarks.push({
          x1: this.prevRearRight.x,
          y1: this.prevRearRight.y,
          x2: rearRight.x,
          y2: rearRight.y,
          alpha: 0.55,
          color,
        });
        while (this.skidMarks.length > MAX_SKID_MARKS) {
          this.skidMarks.shift();
        }
        this.skidTimer = 0.025;
      }
    }

    this.prevRearLeft = rearLeft;
    this.prevRearRight = rearRight;

    // Exhaust puffs & off-track dust particles
    this.exhaustTimer -= dt;
    if (this.exhaustTimer <= 0 && (this.accelerating || !this.onRoad) && Math.abs(forwardSpeed) > 30) {
      const cos = Math.cos(this.angle);
      const sin = Math.sin(this.angle);
      const tailX = this.x - cos * (this.width * 0.52);
      const tailY = this.y - sin * (this.width * 0.52);
      const jitter = (Math.random() - 0.5) * 18;

      if (!this.onRoad) {
        this.spawnParticle(
          tailX + sin * (Math.random() - 0.5) * 14,
          tailY - cos * (Math.random() - 0.5) * 14,
          -cos * 25 + jitter,
          -sin * 25 + jitter,
          0.42,
          4.2,
          "rgba(180, 145, 95, 0.55)"
        );
      } else if (this.accelerating) {
        this.spawnParticle(
          tailX,
          tailY,
          -cos * 40 + jitter,
          -sin * 40 + jitter,
          0.26,
          2.6,
          "rgba(226, 232, 240, 0.35)"
        );
      }
      this.exhaustTimer = this.onRoad ? 0.055 : 0.035;
    }
  }

  update(dt, input, isOnRoad) {
    const cfg = GAME_CONFIG.player;
    this.onRoad = isOnRoad;

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.bumpCooldown > 0) this.bumpCooldown = Math.max(0, this.bumpCooldown - dt);

    // Smooth steering input interpolation for lifelike wheel feel
    const targetSteer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const steerLerp = 1 - Math.exp(-11 * dt);
    this.steerInput += (targetSteer - this.steerInput) * steerLerp;

    // Front wheels pivot visibly up to ~28 degrees
    this.wheelAngle = this.steerInput * 0.48;

    this.accelerating = Boolean(input.accelerate);
    this.braking = Boolean(input.brake);
    this.handbraking = Boolean(input.handbrake);

    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);

    // Decompose current velocity into forward & lateral components relative to car heading
    let forwardSpeed = this.vx * cos + this.vy * sin;
    let lateralSpeed = -this.vx * sin + this.vy * cos;

    // Longitudinal acceleration / braking / handbrake / smooth drag
    if (this.handbraking) {
      const hbDrag = cfg.brakeForce * 1.45;
      if (Math.abs(forwardSpeed) <= hbDrag * dt) {
        forwardSpeed = 0;
      } else {
        forwardSpeed -= Math.sign(forwardSpeed) * hbDrag * dt;
      }
    } else if (input.accelerate) {
      forwardSpeed += cfg.acceleration * dt;
    } else if (input.brake) {
      if (forwardSpeed > 12) {
        forwardSpeed -= cfg.brakeForce * 1.15 * dt;
      } else {
        forwardSpeed -= cfg.brakeForce * 0.72 * dt;
      }
    } else {
      const drag = isOnRoad ? cfg.friction : cfg.offTrackFriction;
      if (Math.abs(forwardSpeed) <= drag * dt) {
        forwardSpeed = 0;
      } else {
        forwardSpeed -= Math.sign(forwardSpeed) * drag * dt;
      }
    }

    // Clamp forward / reverse top speeds
    const scaledMax = cfg.maxSpeed * this.speedMultiplier;
    const maxForward = isOnRoad ? scaledMax : scaledMax * 0.56;
    forwardSpeed = Math.max(-cfg.reverseMaxSpeed, Math.min(maxForward, forwardSpeed));

    // Explicit transmission gear state for player feedback
    this.isReversing = forwardSpeed < -10 || (this.braking && forwardSpeed <= 12);
    if (this.isReversing) {
      this.gear = "R";
    } else if (forwardSpeed > 10) {
      this.gear = "D";
    } else {
      this.gear = "N";
    }

    // Smooth speed-sensitive steering with consistent direction in forward vs reverse gear
    // (avoids sudden steering flip right at 0 km/h when transitioning brake → reverse)
    const speedFactor = this.handbraking
      ? Math.min(1.2, Math.abs(forwardSpeed) / 85 + 0.4)
      : Math.min(1, Math.abs(forwardSpeed) / 100);
    const steerDirection = this.isReversing ? -1 : 1;
    const targetAngVel = this.steerInput * cfg.turnSpeed * speedFactor * steerDirection;
    const angLerp = 1 - Math.exp(-12 * dt);
    this.angularVelocity += (targetAngVel - this.angularVelocity) * angLerp;
    this.angle += this.angularVelocity * dt;

    // Lateral tire grip (lower grip off-track or during handbrake for snappy U-turns!)
    const grip = this.handbraking ? 2.4 : isOnRoad ? 7.5 : 3.2;
    lateralSpeed *= Math.exp(-grip * dt);
    this.driftAmount = Math.min(1, Math.abs(lateralSpeed) / 80);

    // Recombine velocity along the updated car heading
    const newCos = Math.cos(this.angle);
    const newSin = Math.sin(this.angle);
    this.vx = newCos * forwardSpeed - newSin * lateralSpeed;
    this.vy = newSin * forwardSpeed + newCos * lateralSpeed;
    this.speed = forwardSpeed;

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Keep car cleanly inside the playable canvas perimeter with soft slide
    const pad = 26;
    const maxW = GAME_CONFIG.canvas.width - pad;
    const maxH = GAME_CONFIG.canvas.height - pad;
    if (this.x < pad) {
      this.x = pad;
      this.vx = Math.abs(this.vx) * 0.3;
    } else if (this.x > maxW) {
      this.x = maxW;
      this.vx = -Math.abs(this.vx) * 0.3;
    }
    if (this.y < pad) {
      this.y = pad;
      this.vy = Math.abs(this.vy) * 0.3;
    } else if (this.y > maxH) {
      this.y = maxH;
      this.vy = -Math.abs(this.vy) * 0.3;
    }

    this.updateEffects(dt, forwardSpeed, lateralSpeed);
  }
}
