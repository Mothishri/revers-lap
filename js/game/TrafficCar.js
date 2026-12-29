const TRAFFIC_PALETTE = [
  "#f97316", // orange
  "#eab308", // amber
  "#cbd5e1", // silver
  "#a855f7", // violet
];

/**
 * Standard-direction (clockwise) oncoming traffic car occupying one of the
 * two lanes so the reverse-driving concept reads immediately on screen.
 */
export class TrafficCar {
  constructor({ lane, angle, speed, colorIndex = 0 }) {
    this.lane = lane; // 0 = Inner, 1 = Outer
    this.angle = angle;
    this.speed = speed; // radians per second (clockwise, +angle in screen space)
    this.width = 32;
    this.height = 17;
    this.color = TRAFFIC_PALETTE[colorIndex % TRAFFIC_PALETTE.length];
    this.x = 0;
    this.y = 0;
    this.heading = 0;
  }

  update(dt, track) {
    // Clockwise motion increases angle in canvas screen coordinates
    this.angle = (this.angle + this.speed * dt) % (Math.PI * 2);
    this.syncTransform(track);
  }

  syncTransform(track) {
    const pos = track.getPointOnLane(this.angle, this.lane);
    this.x = pos.x;
    this.y = pos.y;
    this.heading = track.getTangentAngle(this.angle, this.lane, 1);
  }

  static createWave(count, baseSpeed, track) {
    const cars = [];
    for (let i = 0; i < count; i++) {
      // Spread cars evenly and keep them away from the player's starting bottom straight (π/2)
      const startAngle = -Math.PI * 0.5 + (i / count) * Math.PI * 1.45;
      const lane = i % 2 === 0 ? 1 : 0; // First oncoming car in outer lane for safe start
      const speedJitter = 0.92 + (i % 3) * 0.08;

      const car = new TrafficCar({
        lane,
        angle: startAngle,
        speed: baseSpeed * speedJitter,
        colorIndex: i,
      });
      car.syncTransform(track);
      cars.push(car);
    }
    return cars;
  }
}
