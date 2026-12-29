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
    this.lapEl = document.getElementById("hudLap");
    this.timeEl = document.getElementById("hudTime");
    this.speedEl = document.getElementById("hudSpeed");
    this.laneEl = document.getElementById("hudLane");
    this.directionEl = document.getElementById("hudDirection");
    this.wrongWayEl = document.getElementById("wrongWayBanner");
    this.muteBtn = document.getElementById("muteBtn");
  }

  setVisible(visible) {
    this.root.classList.toggle("hidden", !visible);
  }

  update({ lap, totalLaps, elapsedMs, speedKmh, lane, wrongWay }) {
    this.lapEl.textContent = `${lap} / ${totalLaps}`;
    this.timeEl.textContent = formatTime(elapsedMs);
    this.speedEl.textContent = `${speedKmh} km/h`;

    if (this.laneEl && lane) {
      this.laneEl.textContent = lane;
      this.laneEl.className = "hud-value";
      if (lane === "INNER") this.laneEl.classList.add("lane-inner");
      else if (lane === "OUTER") this.laneEl.classList.add("lane-outer");
      else this.laneEl.classList.add("lane-off");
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
