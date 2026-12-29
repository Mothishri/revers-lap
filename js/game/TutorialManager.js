const TUTORIAL_STEPS = [
  {
    id: "accelerate",
    title: "Step 1 / 5 • Accelerate Counter-Clockwise",
    instruction: "Hold W / ↑ (or GAS) to drive ↺ counter-clockwise.",
    reward: 50,
  },
  {
    id: "steer",
    title: "Step 2 / 5 • Switch Lanes",
    instruction: "Steer with A / D (or ◀ / ▶) into the Outer Lane (L2).",
    reward: 50,
  },
  {
    id: "reverse",
    title: "Step 3 / 5 • Reverse Gear (R)",
    instruction: "Hold S / ↓ (or REV) to back up using the amber guide arcs.",
    reward: 75,
  },
  {
    id: "handbrake",
    title: "Step 4 / 5 • Handbrake Slide",
    instruction: "Press Space (or HB) while moving to test the handbrake.",
    reward: 50,
  },
  {
    id: "checkpoint",
    title: "Step 5 / 5 • Clear Checkpoint 1",
    instruction: "Drive forward through the pulsing cyan CP 1 gate!",
    reward: 100,
  },
];

/**
 * Interactive step-by-step tutorial that listens to live player actions
 * on Level 1 and advances automatically as each skill is demonstrated.
 */
export class TutorialManager {
  constructor() {
    this.active = false;
    this.stepIndex = 0;
    this.completed = false;
    this.holdTimer = 0;
  }

  start(enabled = true) {
    this.active = Boolean(enabled);
    this.stepIndex = 0;
    this.completed = false;
    this.holdTimer = 0;
  }

  getCurrentStep() {
    if (!this.active || this.completed) return null;
    return TUTORIAL_STEPS[this.stepIndex] || null;
  }

  update(dt, { player, input, lane, wrongWay, clearedCheckpoints }) {
    if (!this.active || this.completed) return null;

    const step = TUTORIAL_STEPS[this.stepIndex];
    if (!step) {
      this.completed = true;
      return null;
    }

    let passed = false;
    switch (step.id) {
      case "accelerate":
        if (player.speedKmh > 22 && !wrongWay) {
          this.holdTimer += dt;
          if (this.holdTimer >= 0.45) passed = true;
        }
        break;
      case "steer":
        if (lane === "OUTER" || Math.abs(player.steerInput) > 0.55) {
          this.holdTimer += dt;
          if (this.holdTimer >= 0.3) passed = true;
        }
        break;
      case "reverse":
        if (player.gear === "R" && player.speed < -15) {
          this.holdTimer += dt;
          if (this.holdTimer >= 0.35) passed = true;
        }
        break;
      case "handbrake":
        if (input.handbrake && player.speedKmh > 10) {
          passed = true;
        }
        break;
      case "checkpoint":
        if (clearedCheckpoints >= 1) {
          passed = true;
        }
        break;
      default:
        break;
    }

    if (passed) {
      this.holdTimer = 0;
      this.stepIndex += 1;
      if (this.stepIndex >= TUTORIAL_STEPS.length) {
        this.completed = true;
      }
      return {
        completedStep: step,
        allDone: this.completed,
      };
    }

    return null;
  }

  getSnapshot() {
    if (!this.active) return null;
    const step = this.getCurrentStep();
    return {
      active: this.active,
      completed: this.completed,
      stepNumber: Math.min(this.stepIndex + 1, TUTORIAL_STEPS.length),
      totalSteps: TUTORIAL_STEPS.length,
      title: step ? step.title : "Tutorial Complete!",
      instruction: step
        ? step.instruction
        : "Great driving! Finish all 3 reverse laps to win Level 1.",
    };
  }
}
