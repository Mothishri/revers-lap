import { GAME_STATES } from "./config.js";
import { AudioManager } from "./audio/AudioManager.js";
import { GameEngine } from "./game/GameEngine.js";
import { UIManager } from "./ui/UIManager.js";

function bootstrap() {
  const canvas = document.getElementById("gameCanvas");
  const audio = new AudioManager();

  let engine;

  const ui = new UIManager({
    onStart: () => {
      audio.unlock();
      audio.play("uiClick");
      engine.startRace();
    },
    onResume: () => {
      audio.play("uiClick");
      engine.resume();
    },
    onRestart: () => {
      audio.play("uiClick");
      engine.startRace();
    },
    onQuit: () => {
      audio.play("uiClick");
      engine.goToMenu();
    },
    onPause: () => {
      audio.play("uiClick");
      engine.pause();
    },
    onToggleMute: () => {
      const muted = audio.toggleMute();
      ui.setMuted(muted);
      if (!muted) {
        audio.play("uiClick");
      }
    },
  });

  engine = new GameEngine({
    canvas,
    audio,
    onStateChange: (snapshot) => ui.renderState(snapshot),
    onHudUpdate: (hudData) => ui.updateHUD(hudData),
    onPauseToggle: () => {
      if (engine.state.status === GAME_STATES.PLAYING) {
        engine.pause();
      } else if (engine.state.status === GAME_STATES.PAUSED) {
        engine.resume();
      }
    },
  });

  ui.setMuted(audio.muted);
  engine.init();
}

window.addEventListener("DOMContentLoaded", bootstrap);
