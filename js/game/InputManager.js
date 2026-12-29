const PREVENT_DEFAULT_CODES = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);

export class InputManager {
  constructor({ onPauseToggle } = {}) {
    this.keys = new Set();
    this.onPauseToggle = onPauseToggle;

    // Track most recent throttle/steer press for crisp "last-key-wins" feel
    this.lastThrottle = null; // "accelerate" | "brake" | null
    this.lastSteer = null; // "left" | "right" | null

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
  }

  attach() {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
  }

  detach() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
  }

  handleKeyDown(event) {
    const code = event.code;

    if (PREVENT_DEFAULT_CODES.has(code)) {
      event.preventDefault();
    }

    if (code === "KeyP" && !event.repeat && this.onPauseToggle) {
      this.onPauseToggle();
      return;
    }

    this.keys.add(code);

    if (code === "KeyW" || code === "ArrowUp") {
      this.lastThrottle = "accelerate";
    } else if (code === "KeyS" || code === "ArrowDown") {
      this.lastThrottle = "brake";
    } else if (code === "KeyA" || code === "ArrowLeft") {
      this.lastSteer = "left";
    } else if (code === "KeyD" || code === "ArrowRight") {
      this.lastSteer = "right";
    }
  }

  handleKeyUp(event) {
    const code = event.code;
    this.keys.delete(code);

    const accelHeld = this.keys.has("KeyW") || this.keys.has("ArrowUp");
    const brakeHeld = this.keys.has("KeyS") || this.keys.has("ArrowDown");
    if (!accelHeld && !brakeHeld) {
      this.lastThrottle = null;
    } else if (accelHeld && !brakeHeld) {
      this.lastThrottle = "accelerate";
    } else if (brakeHeld && !accelHeld) {
      this.lastThrottle = "brake";
    }

    const leftHeld = this.keys.has("KeyA") || this.keys.has("ArrowLeft");
    const rightHeld = this.keys.has("KeyD") || this.keys.has("ArrowRight");
    if (!leftHeld && !rightHeld) {
      this.lastSteer = null;
    } else if (leftHeld && !rightHeld) {
      this.lastSteer = "left";
    } else if (rightHeld && !leftHeld) {
      this.lastSteer = "right";
    }
  }

  handleBlur() {
    this.clear();
  }

  handleVisibilityChange() {
    if (document.hidden) {
      this.clear();
    }
  }

  getState() {
    const accelHeld = this.keys.has("KeyW") || this.keys.has("ArrowUp");
    const brakeHeld = this.keys.has("KeyS") || this.keys.has("ArrowDown");
    const leftHeld = this.keys.has("KeyA") || this.keys.has("ArrowLeft");
    const rightHeld = this.keys.has("KeyD") || this.keys.has("ArrowRight");

    // If both accelerate and brake are held, honor the most recently pressed key
    let accelerate = accelHeld;
    let brake = brakeHeld;
    if (accelHeld && brakeHeld) {
      accelerate = this.lastThrottle === "accelerate";
      brake = this.lastThrottle === "brake";
    }

    // If both left and right are held, honor the most recently pressed key
    let left = leftHeld;
    let right = rightHeld;
    if (leftHeld && rightHeld) {
      left = this.lastSteer === "left";
      right = this.lastSteer === "right";
    }

    return {
      accelerate,
      brake,
      left,
      right,
      handbrake: this.keys.has("Space"),
    };
  }

  clear() {
    this.keys.clear();
    this.lastThrottle = null;
    this.lastSteer = null;
  }
}
