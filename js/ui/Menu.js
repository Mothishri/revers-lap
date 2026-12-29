import { GAME_CONFIG } from "../config.js";
import { formatTime } from "./HUD.js";

export class Menu {
  constructor({ onStart, onResume, onRestart, onQuit, onPause, onToggleMute }) {
    this.menuOverlay = document.getElementById("menuOverlay");
    this.pauseOverlay = document.getElementById("pauseOverlay");
    this.resultsOverlay = document.getElementById("resultsOverlay");

    this.menuTotalLaps = document.getElementById("menuTotalLaps");
    this.resultTime = document.getElementById("resultTime");
    this.resultBest = document.getElementById("resultBest");

    this.menuTotalLaps.textContent = String(GAME_CONFIG.race.totalLaps);

    document.getElementById("startBtn").addEventListener("click", onStart);
    document.getElementById("resumeBtn").addEventListener("click", onResume);
    document.getElementById("restartBtn").addEventListener("click", onRestart);
    document.getElementById("quitBtn").addEventListener("click", onQuit);
    document.getElementById("pauseBtn").addEventListener("click", onPause);
    document.getElementById("playAgainBtn").addEventListener("click", onRestart);
    document.getElementById("resultsMenuBtn").addEventListener("click", onQuit);
    document.getElementById("muteBtn").addEventListener("click", onToggleMute);
  }

  showMenu() {
    this.menuOverlay.classList.remove("hidden");
    this.pauseOverlay.classList.add("hidden");
    this.resultsOverlay.classList.add("hidden");
  }

  showPause() {
    this.menuOverlay.classList.add("hidden");
    this.pauseOverlay.classList.remove("hidden");
    this.resultsOverlay.classList.add("hidden");
  }

  showResults({ elapsedMs, bestTimeMs }) {
    this.resultTime.textContent = formatTime(elapsedMs);
    this.resultBest.textContent = formatTime(bestTimeMs);
    this.menuOverlay.classList.add("hidden");
    this.pauseOverlay.classList.add("hidden");
    this.resultsOverlay.classList.remove("hidden");
  }

  hideAll() {
    this.menuOverlay.classList.add("hidden");
    this.pauseOverlay.classList.add("hidden");
    this.resultsOverlay.classList.add("hidden");
  }
}
