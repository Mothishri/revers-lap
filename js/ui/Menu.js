import { GAME_CONFIG, LEVELS } from "../config.js";
import { formatTime } from "./HUD.js";

export class Menu {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.selectedLevelId = LEVELS[0].id;

    // Main overlays
    this.menuOverlay = document.getElementById("menuOverlay");
    this.levelOverlay = document.getElementById("levelOverlay");
    this.guidelinesOverlay = document.getElementById("guidelinesOverlay");
    this.soundOverlay = document.getElementById("soundOverlay");
    this.exitOverlay = document.getElementById("exitOverlay");
    this.pauseOverlay = document.getElementById("pauseOverlay");
    this.resultsOverlay = document.getElementById("resultsOverlay");
    this.gameOverOverlay = document.getElementById("gameOverOverlay");

    // Active circuit preview
    this.previewDifficulty = document.getElementById("previewDifficulty");
    this.previewCode = document.getElementById("previewCode");
    this.previewName = document.getElementById("previewName");
    this.previewDesc = document.getElementById("previewDesc");
    this.previewBest = document.getElementById("previewBest");
    this.menuTotalLaps = document.getElementById("menuTotalLaps");
    this.menuSoundStatus = document.getElementById("menuSoundStatus");

    // Level selection
    this.levelGrid = document.getElementById("levelGrid");

    // Sound controls
    this.soundToggleBtn = document.getElementById("soundToggleBtn");
    this.sfxVolumeSlider = document.getElementById("sfxVolumeSlider");
    this.sfxVolumeValue = document.getElementById("sfxVolumeValue");
    this.musicVolumeSlider = document.getElementById("musicVolumeSlider");
    this.musicVolumeValue = document.getElementById("musicVolumeValue");

    // Exit panel
    this.exitTitle = document.getElementById("exitTitle");
    this.exitMessage = document.getElementById("exitMessage");
    this.exitActions = document.getElementById("exitActions");
    this.exitDoneActions = document.getElementById("exitDoneActions");

    // Results
    this.resultLevelName = document.getElementById("resultLevelName");
    this.resultStars = document.getElementById("resultStars");
    this.resultTime = document.getElementById("resultTime");
    this.resultBest = document.getElementById("resultBest");
    this.resultScore = document.getElementById("resultScore");
    this.resultObjectives = document.getElementById("resultObjectives");
    this.nextLevelBtn = document.getElementById("nextLevelBtn");

    // Game Over
    this.gameOverReason = document.getElementById("gameOverReason");
    this.gameOverScore = document.getElementById("gameOverScore");
    this.gameOverTime = document.getElementById("gameOverTime");

    this.bindEvents();
    this.renderLevelCards();
    this.updateCircuitPreview();
  }

  bindEvents() {
    const cb = this.callbacks;

    // Main menu 5 options
    document.getElementById("startBtn").addEventListener("click", cb.onStart);
    document.getElementById("levelSelectBtn").addEventListener("click", () => {
      cb.onUiClick();
      this.renderLevelCards();
      this.showSubOverlay(this.levelOverlay);
    });
    document.getElementById("guidelinesBtn").addEventListener("click", () => {
      cb.onUiClick();
      this.showSubOverlay(this.guidelinesOverlay);
    });
    document.getElementById("soundBtn").addEventListener("click", () => {
      cb.onUiClick();
      this.showSubOverlay(this.soundOverlay);
    });
    document.getElementById("exitBtn").addEventListener("click", () => {
      cb.onUiClick();
      this.resetExitPrompt();
      this.showSubOverlay(this.exitOverlay);
    });

    // Back buttons inside sub-menus
    document.querySelectorAll("[data-back-to-menu]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cb.onUiClick();
        this.showMenu();
      });
    });

    // Level select Play CTA
    document.getElementById("levelPlayBtn").addEventListener("click", () => {
      cb.onStart();
    });

    // Sound controls
    this.soundToggleBtn.addEventListener("click", cb.onToggleMute);
    this.sfxVolumeSlider.addEventListener("input", () => {
      const pct = Number(this.sfxVolumeSlider.value);
      this.sfxVolumeValue.textContent = `${pct}%`;
      cb.onSfxVolumeChange(pct / 100);
    });
    this.musicVolumeSlider.addEventListener("input", () => {
      const pct = Number(this.musicVolumeSlider.value);
      this.musicVolumeValue.textContent = `${pct}%`;
      cb.onMusicVolumeChange(pct / 100);
    });
    document.getElementById("testSoundBtn").addEventListener("click", cb.onTestSound);

    // Exit confirmation
    document.getElementById("confirmExitBtn").addEventListener("click", () => {
      cb.onUiClick();
      this.handleConfirmExit();
    });
    document.getElementById("cancelExitBtn").addEventListener("click", () => {
      cb.onUiClick();
      this.showMenu();
    });
    document.getElementById("returnFromExitBtn").addEventListener("click", () => {
      cb.onUiClick();
      this.resetExitPrompt();
      this.showMenu();
    });

    // Pause, Results, and HUD controls
    document.getElementById("resumeBtn").addEventListener("click", cb.onResume);
    document.getElementById("restartBtn").addEventListener("click", cb.onRestart);
    document.getElementById("quitBtn").addEventListener("click", cb.onQuit);
    document.getElementById("pauseBtn").addEventListener("click", cb.onPause);
    if (this.nextLevelBtn) {
      this.nextLevelBtn.addEventListener("click", () => {
        cb.onNextLevel();
      });
    }
    document.getElementById("playAgainBtn").addEventListener("click", cb.onRestart);
    document.getElementById("resultsMenuBtn").addEventListener("click", cb.onQuit);
    document.getElementById("gameOverRetryBtn").addEventListener("click", cb.onRestart);
    document.getElementById("gameOverMenuBtn").addEventListener("click", cb.onQuit);
    document.getElementById("muteBtn").addEventListener("click", cb.onToggleMute);

    // Escape returns from sub-menu to main menu
    window.addEventListener("keydown", (event) => {
      if (event.code !== "Escape") return;
      const inSubOverlay =
        !this.levelOverlay.classList.contains("hidden") ||
        !this.guidelinesOverlay.classList.contains("hidden") ||
        !this.soundOverlay.classList.contains("hidden") ||
        !this.exitOverlay.classList.contains("hidden");
      if (inSubOverlay) {
        cb.onUiClick();
        this.showMenu();
      }
    });
  }

  readBestTime(levelId) {
    try {
      const raw = localStorage.getItem(
        `${GAME_CONFIG.race.bestTimeStorageKey}_${levelId}`
      );
      if (!raw) return null;
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  renderLevelCards() {
    this.levelGrid.innerHTML = "";

    for (const level of LEVELS) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "level-card";
      card.setAttribute("role", "listitem");
      if (level.id === this.selectedLevelId) {
        card.classList.add("is-selected");
      }

      const diffClass = `diff-${level.difficulty.toLowerCase()}`;
      const bestTime = formatTime(this.readBestTime(level.id));

      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-card-code">${level.code}</span>
          <span class="difficulty-badge ${diffClass}">${level.difficulty}</span>
        </div>
        <h3 class="level-card-name">${level.name}</h3>
        <p class="level-card-desc">${level.description}</p>
        <div class="level-card-meta">
          <span>${level.laps} Laps</span>
          <span>Best: ${bestTime}</span>
        </div>
      `;

      card.addEventListener("click", () => {
        this.selectedLevelId = level.id;
        this.callbacks.onSelectLevel(level.id);
        this.renderLevelCards();
        this.updateCircuitPreview();
      });

      this.levelGrid.appendChild(card);
    }
  }

  updateCircuitPreview() {
    const level = LEVELS.find((lvl) => lvl.id === this.selectedLevelId) || LEVELS[0];
    this.previewCode.textContent = level.code;
    this.previewName.textContent = level.name;
    this.previewDesc.textContent = level.description;
    this.menuTotalLaps.textContent = String(level.laps);
    this.previewBest.textContent = formatTime(this.readBestTime(level.id));

    this.previewDifficulty.textContent = level.difficulty;
    this.previewDifficulty.className = `difficulty-badge diff-${level.difficulty.toLowerCase()}`;
  }

  resetExitPrompt() {
    this.exitTitle.textContent = "EXIT GAME?";
    this.exitMessage.textContent = "Are you sure you want to exit Reverse Lap?";
    this.exitActions.classList.remove("hidden");
    this.exitDoneActions.classList.add("hidden");
  }

  handleConfirmExit() {
    // Browsers only allow window.close() for script-opened tabs; fallback cleanly.
    try {
      window.close();
    } catch {
      // Ignore browser restriction
    }
    this.exitTitle.textContent = "SEE YOU ON TRACK";
    this.exitMessage.textContent =
      "Thanks for playing Reverse Lap! You can safely close this browser tab.";
    this.exitActions.classList.add("hidden");
    this.exitDoneActions.classList.remove("hidden");
  }

  setMuted(muted) {
    this.menuSoundStatus.textContent = muted ? "OFF" : "ON";
    this.menuSoundStatus.classList.toggle("is-off", muted);

    this.soundToggleBtn.textContent = muted ? "OFF" : "ON";
    this.soundToggleBtn.classList.toggle("is-on", !muted);
    this.soundToggleBtn.setAttribute("aria-pressed", String(!muted));
  }

  showSubOverlay(target) {
    this.hideAll();
    target.classList.remove("hidden");
  }

  showMenu() {
    this.hideAll();
    this.updateCircuitPreview();
    this.menuOverlay.classList.remove("hidden");
  }

  showPause() {
    this.hideAll();
    this.pauseOverlay.classList.remove("hidden");
  }

  showResults({
    levelId,
    levelName,
    elapsedMs,
    bestTimeMs,
    score,
    objectivesDone,
    objectivesTotal,
    stars,
    hasNextLevel,
    nextLevelName,
  }) {
    this.hideAll();
    if (levelId) {
      this.selectedLevelId = levelId;
    }
    this.resultLevelName.textContent = levelName || "";
    if (this.resultStars) {
      const filled = Math.max(0, Math.min(3, stars || 0));
      this.resultStars.textContent = "★".repeat(filled) + "☆".repeat(3 - filled);
    }
    this.resultTime.textContent = formatTime(elapsedMs);
    this.resultBest.textContent = formatTime(bestTimeMs);
    if (this.resultScore) this.resultScore.textContent = String(score ?? 0);
    if (this.resultObjectives) {
      this.resultObjectives.textContent = `${objectivesDone ?? 0} / ${objectivesTotal ?? 3}`;
    }
    if (this.nextLevelBtn) {
      this.nextLevelBtn.classList.toggle("hidden", !hasNextLevel);
      if (hasNextLevel) {
        this.nextLevelBtn.textContent = `Next: ${nextLevelName} →`;
      }
    }
    this.resultsOverlay.classList.remove("hidden");
  }

  showGameOver({ reason, score, elapsedMs }) {
    this.hideAll();
    if (this.gameOverReason) {
      this.gameOverReason.textContent = reason || "Too many collisions on the circuit!";
    }
    if (this.gameOverScore) {
      this.gameOverScore.textContent = String(score ?? 0);
    }
    if (this.gameOverTime) {
      this.gameOverTime.textContent = formatTime(elapsedMs);
    }
    this.gameOverOverlay.classList.remove("hidden");
  }

  hideAll() {
    this.menuOverlay.classList.add("hidden");
    this.levelOverlay.classList.add("hidden");
    this.guidelinesOverlay.classList.add("hidden");
    this.soundOverlay.classList.add("hidden");
    this.exitOverlay.classList.add("hidden");
    this.pauseOverlay.classList.add("hidden");
    this.resultsOverlay.classList.add("hidden");
    this.gameOverOverlay.classList.add("hidden");
  }
}
