const PREVENT_DEFAULT_CODES = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);

export class InputManager {
  constructor({ onPauseToggle, onFirstInteraction } = {}) {
    this.keys = new Set();
    this.onPauseToggle = onPauseToggle;
    this.onFirstInteraction = onFirstInteraction;

    // Track most recent throttle/steer press for crisp "last-key-wins" feel
    this.lastThrottle = null; // "accelerate" | "brake" | null
    this.lastSteer = null; // "left" | "right" | null

    // Multi-touch pointer map: pointerId -> { action, button }
    this.activePointers = new Map();
    this.touchRoot = null;
    this.touchButtons = [];

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerEnd = this.handlePointerEnd.bind(this);
    this.handleTouchPrevent = this.handleTouchPrevent.bind(this);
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
    this.unbindTouchControls();
  }

  bindTouchControls(rootElement) {
    if (!rootElement) return;
    this.unbindTouchControls();
    this.touchRoot = rootElement;
    this.touchButtons = Array.from(rootElement.querySelectorAll("[data-control]"));

    for (const btn of this.touchButtons) {
      btn.addEventListener("pointerdown", this.handlePointerDown, { passive: false });
      btn.addEventListener("pointerup", this.handlePointerEnd);
      btn.addEventListener("pointercancel", this.handlePointerEnd);
      btn.addEventListener("lostpointercapture", this.handlePointerEnd);
      // Extra iOS Safari safeguard against long-press callout / double-tap zoom
      btn.addEventListener("touchstart", this.handleTouchPrevent, { passive: false });
      btn.addEventListener("contextmenu", this.handleTouchPrevent);
    }
  }

  unbindTouchControls() {
    for (const btn of this.touchButtons) {
      btn.removeEventListener("pointerdown", this.handlePointerDown);
      btn.removeEventListener("pointerup", this.handlePointerEnd);
      btn.removeEventListener("pointercancel", this.handlePointerEnd);
      btn.removeEventListener("lostpointercapture", this.handlePointerEnd);
      btn.removeEventListener("touchstart", this.handleTouchPrevent);
      btn.removeEventListener("contextmenu", this.handleTouchPrevent);
      btn.classList.remove("is-pressed");
    }
    this.touchButtons = [];
    this.touchRoot = null;
    this.activePointers.clear();
  }

  handleTouchPrevent(event) {
    event.preventDefault();
  }

  handlePointerDown(event) {
    event.preventDefault();
    const button = event.currentTarget;
    const action = button?.dataset?.control;
    if (!action) return;

    if (this.onFirstInteraction) {
      this.onFirstInteraction();
    }

    if (typeof button.setPointerCapture === "function") {
      try {
        button.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if capture is unsupported or rejected
      }
    }

    this.activePointers.set(event.pointerId, { action, button });
    button.classList.add("is-pressed");
  }

  handlePointerEnd(event) {
    const entry = this.activePointers.get(event.pointerId);
    if (!entry) return;

    this.activePointers.delete(event.pointerId);

    // Keep button highlighted if another finger is still holding the same button
    const stillHeld = Array.from(this.activePointers.values()).some(
      (item) => item.button === entry.button
    );
    if (!stillHeld && entry.button) {
      entry.button.classList.remove("is-pressed");
    }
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

  isTouchActionActive(action) {
    for (const entry of this.activePointers.values()) {
      if (entry.action === action) return true;
    }
    return false;
  }

  getState() {
    const accelHeld = this.keys.has("KeyW") || this.keys.has("ArrowUp");
    const brakeHeld = this.keys.has("KeyS") || this.keys.has("ArrowDown");
    const leftHeld = this.keys.has("KeyA") || this.keys.has("ArrowLeft");
    const rightHeld = this.keys.has("KeyD") || this.keys.has("ArrowRight");

    // Keyboard: honor most recently pressed opposite key
    let accelerate = accelHeld;
    let brake = brakeHeld;
    if (accelHeld && brakeHeld) {
      accelerate = this.lastThrottle === "accelerate";
      brake = this.lastThrottle === "brake";
    }

    let left = leftHeld;
    let right = rightHeld;
    if (leftHeld && rightHeld) {
      left = this.lastSteer === "left";
      right = this.lastSteer === "right";
    }

    // Merge multi-touch mobile buttons cleanly
    const touchAccel = this.isTouchActionActive("accelerate");
    const touchBrake = this.isTouchActionActive("brake");
    const touchLeft = this.isTouchActionActive("left");
    const touchRight = this.isTouchActionActive("right");
    const touchHandbrake = this.isTouchActionActive("handbrake");

    return {
      accelerate: accelerate || touchAccel,
      brake: brake || touchBrake,
      left: left || touchLeft,
      right: right || touchRight,
      handbrake: this.keys.has("Space") || touchHandbrake,
    };
  }

  clear() {
    this.keys.clear();
    this.lastThrottle = null;
    this.lastSteer = null;

    for (const entry of this.activePointers.values()) {
      if (entry.button) {
        entry.button.classList.remove("is-pressed");
      }
    }
    this.activePointers.clear();
  }
}
