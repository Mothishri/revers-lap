export function formatTime(ms) {
  if (ms === null || !Number.isFinite(ms)) return "--:--.-";
  const totalTenths = Math.floor(ms / 100);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenths}`;
}

export class HUD {
  constructor() {
    this.root = document.getElementById("hud");
    this.levelEl = document.getElementById("hudLevel");
    this.lapEl = document.getElementById("hudLap");
    this.timeEl = document.getElementById("hudTime");
    this.speedEl = document.getElementById("hudSpeed");
    this.gearEl = document.getElementById("hudGear");
    this.laneEl = document.getElementById("hudLane");
    this.scoreEl = document.getElementById("hudScore");
    this.statusEl = document.getElementById("hudStatus");
    this.statusTextEl = document.getElementById("hudStatusText");
    this.objectivesListEl = document.getElementById("objectivesList");
    this.tutorialCardEl = document.getElementById("tutorialCard");
    this.tutorialTitleEl = document.getElementById("tutorialTitle");
    this.tutorialTextEl = document.getElementById("tutorialText");
    this.directionEl = document.getElementById("hudDirection");
    this.wrongWayEl = document.getElementById("wrongWayBanner");
    this.guideTipEl = document.getElementById("guideTipBanner");
    this.muteBtn = document.getElementById("muteBtn");
  }

  setVisible(visible) {
    this.root.classList.toggle("hidden", !visible);
  }

  update({
    levelCode,
    levelName,
    gameStatus,
    lap,
    totalLaps,
    elapsedMs,
    speedKmh,
    gear,
    lane,
    score,
    streak,
    objectives,
    tutorial,
    wrongWay,
    guideTip,
  }) {
    if (this.levelEl && levelName) {
      this.levelEl.textContent = levelCode ? `${levelCode} • ${levelName}` : levelName;
    }

    this.lapEl.textContent = `${lap} / ${totalLaps}`;
    this.timeEl.textContent = formatTime(elapsedMs);
    this.speedEl.textContent = `${speedKmh} km/h`;

    if (this.statusEl && this.statusTextEl) {
      let label = "RACING";
      let cls = "status-racing";
      if (gameStatus === "paused") {
        label = "PAUSED";
        cls = "status-paused";
      } else if (wrongWay) {
        label = "WRONG WAY";
        cls = "status-danger";
      } else if (gear === "R") {
        label = "REVERSING";
        cls = "status-reverse";
      }
      this.statusTextEl.textContent = label;
      this.statusEl.className = `status-badge ${cls}`;
    }

    if (this.gearEl && gear) {
      this.gearEl.textContent = gear;
      this.gearEl.className = `hud-value gear-${gear.toLowerCase()}`;
    }

    if (this.laneEl && lane) {
      this.laneEl.textContent = lane;
      this.laneEl.className = "hud-value";
      if (lane === "INNER") this.laneEl.classList.add("lane-inner");
      else if (lane === "OUTER") this.laneEl.classList.add("lane-outer");
      else this.laneEl.classList.add("lane-off");
    }

    if (this.scoreEl && typeof score === "number") {
      const formatted = streak > 1 ? `${score.toLocaleString()} ×${streak}` : score.toLocaleString();
      this.scoreEl.textContent = formatted;
      this.scoreEl.classList.toggle("has-streak", streak > 1);
    }

    if (this.objectivesListEl && Array.isArray(objectives)) {
      this.objectivesListEl.innerHTML = objectives
        .map(
          (obj) =>
            `<li class="objective-item ${obj.done ? "is-done" : ""}">
              <span class="obj-check">${obj.done ? "☑" : "☐"}</span>
              <span class="obj-label">${obj.label}</span>
              <span class="obj-progress">${obj.progress}</span>
            </li>`
        )
        .join("");
    }

    if (this.tutorialCardEl) {
      const showTutorial = Boolean(tutorial && tutorial.active) && !wrongWay;
      this.tutorialCardEl.classList.toggle("hidden", !showTutorial);
      if (showTutorial) {
        this.tutorialTitleEl.textContent = tutorial.title;
        this.tutorialTextEl.textContent = tutorial.instruction;
        this.tutorialCardEl.classList.toggle("is-complete", Boolean(tutorial.completed));
      }
    }

    if (this.guideTipEl) {
      const showTip = Boolean(guideTip) && !wrongWay && !(tutorial && tutorial.active);
      this.guideTipEl.classList.toggle("hidden", !showTip);
      if (showTip) {
        this.guideTipEl.textContent = guideTip;
      }
    }

    this.wrongWayEl.classList.toggle("hidden", !wrongWay);
    this.directionEl.classList.toggle("warning", wrongWay);
    this.directionEl.textContent = wrongWay ? "⚠ WRONG WAY" : "↺ REVERSE";
  }

  setMuted(muted) {
    this.muteBtn.textContent = muted ? "🔇" : "🔊";
    this.muteBtn.setAttribute("aria-label", muted ? "Unmute Audio" : "Mute Audio");
  }
}
