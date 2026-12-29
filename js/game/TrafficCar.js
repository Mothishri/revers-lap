const TRAFFIC_PALETTE = [
  "#f97316", // orange
  "#eab308", // amber
  "#cbd5e1", // silver
  "#a855f7", // violet
];

/**
 * Standard-direction (clockwise) oncoming traffic car occupying one of the
 * two lanes. On Level 2+ select cars telegraph and smoothly switch lanes
 * with blinking amber turn signals for higher reverse-driving challenge.
 */
export class TrafficCar {
  constructor({ lane, angle, speed, colorIndex = 0, canSwitchLanes = false, switchDelay = 5 }) {
    this.lane = lane; // 0 = Inner, 1 = Outer
    this.targetLane = lane;
    this.lanePos = lane; // smoothly blends between 0 and 1 during lane change
    this.angle = angle;
    this.speed = speed; // radians per second (clockwise, +angle in screen space)
    this.width = 32;
    this.height = 17;
    this.color = TRAFFIC_PALETTE[colorIndex % TRAFFIC_PALETTE.length];

    // Optional telegraphed lane-switching (used on Level 2+)
    this.canSwitchLanes = canSwitchLanes;
    this.switchTimer = switchDelay;
    this.signalDir = 0; // -1 = shifting to inner, +1 = shifting to outer, 0 = none
    this.signalTimer = 0;

    this.x = 0;
    this.y = 0;
    this.heading = 0;
  }

  update(dt, track) {
    // Clockwise motion increases angle in canvas screen coordinates
    this.angle = (this.angle + this.speed * dt) % (Math.PI * 2);

    if (this.canSwitchLanes) {
      if (this.signalTimer > 0) {
        // Telegraph turn signal before merging lanes
        this.signalTimer -= dt;
        if (this.signalTimer <= 0) {
          this.targetLane = this.lane === 0 ? 1 : 0;
        }
      } else if (this.lane !== this.targetLane) {
        // Smoothly glide across to target lane
        const step = dt * 1.45;
        if (Math.abs(this.targetLane - this.lanePos) <= step) {
          this.lanePos = this.targetLane;
          this.lane = this.targetLane;
          this.signalDir = 0;
          this.switchTimer = 4.2 + Math.random() * 2.4;
        } else {
          this.lanePos += Math.sign(this.targetLane - this.lanePos) * step;
        }
      } else {
        this.switchTimer -= dt;
        if (this.switchTimer <= 0) {
          this.signalDir = this.lane === 0 ? 1 : -1;
          this.signalTimer = 1.1; // 1.1s amber blinker warning before shifting
        }
      }
    }

    this.syncTransform(track);
  }

  syncTransform(track) {
    const inner = track.getLaneCenterRadii(0);
    const outer = track.getLaneCenterRadii(1);
    const rx = inner.rx + (outer.rx - inner.rx) * this.lanePos;
    const ry = inner.ry + (outer.ry - inner.ry) * this.lanePos;

    this.x = track.cx + Math.cos(this.angle) * rx;
    this.y = track.cy + Math.sin(this.angle) * ry;
    this.heading = Math.atan2(Math.cos(this.angle) * ry, -Math.sin(this.angle) * rx);
  }

  static createWave(count, baseSpeed, track, { laneSwitchers = false } = {}) {
    const cars = [];
    for (let i = 0; i < count; i++) {
      // Spread cars evenly and keep them away from the player's starting bottom straight (π/2)
      const startAngle = -Math.PI * 0.5 + (i / Math.max(1, count)) * Math.PI * 1.5;
      const lane = i % 2 === 0 ? 1 : 0; // First oncoming car in outer lane for safe start
      const speedJitter = 0.92 + (i % 3) * 0.09;

      const car = new TrafficCar({
        lane,
        angle: startAngle,
        speed: baseSpeed * speedJitter,
        colorIndex: i,
        canSwitchLanes: laneSwitchers && i % 2 === 0,
        switchDelay: 3.5 + i * 1.8,
      });
      car.syncTransform(track);
      cars.push(car);
    }
    return cars;
  }
}
