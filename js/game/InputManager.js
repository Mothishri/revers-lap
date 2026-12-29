export class InputManager {
  constructor({ onPauseToggle } = {}) {
    this.keys = new Set();
    this.onPauseToggle = onPauseToggle;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
  }

  attach() {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
  }

  detach() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
  }

  handleKeyDown(event) {
    const code = event.code;

    if (
      code === "ArrowUp" ||
      code === "ArrowDown" ||
      code === "ArrowLeft" ||
      code === "ArrowRight" ||
      code === "Space"
    ) {
      event.preventDefault();
    }

    if (code === "KeyP" && !event.repeat && this.onPauseToggle) {
      this.onPauseToggle();
      return;
    }

    this.keys.add(code);
  }

  handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  getState() {
    return {
      accelerate: this.keys.has("KeyW") || this.keys.has("ArrowUp"),
      brake: this.keys.has("KeyS") || this.keys.has("ArrowDown"),
      left: this.keys.has("KeyA") || this.keys.has("ArrowLeft"),
      right: this.keys.has("KeyD") || this.keys.has("ArrowRight"),
      handbrake: this.keys.has("Space"),
    };
  }

  clear() {
    this.keys.clear();
  }
}
