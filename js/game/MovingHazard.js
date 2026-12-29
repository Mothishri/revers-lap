/**
 * Dynamic moving hazard that sweeps smoothly back and forth across both lanes
 * (Inner <-> Outer) along a visible track rail, demanding precise timing and line choice.
 */
export class MovingHazard {
  constructor({ angle, sweepSpeed = 1.6, phase = 0 }) {
    this.angle = angle;
    this.sweepSpeed = sweepSpeed;
    this.phase = phase;
    this.lanePos = 0.5; // 0 = Inner edge, 1 = Outer edge
    this.radius = 18;
    this.width = 28;
    this.height = 20;
    this.x = 0;
    this.y = 0;
    this.railInner = { x: 0, y: 0 };
    this.railOuter = { x: 0, y: 0 };
    this.heading = 0;
  }

  update(dt, track) {
    this.phase += dt * this.sweepSpeed;
    // Smooth oscillation across both lane centers
    this.lanePos = 0.5 + 0.5 * Math.sin(this.phase);
    this.syncTransform(track);
  }

  syncTransform(track) {
    const inner = track.getLaneCenterRadii(0);
    const outer = track.getLaneCenterRadii(1);

    this.railInner = {
      x: track.cx + Math.cos(this.angle) * inner.rx,
      y: track.cy + Math.sin(this.angle) * inner.ry,
    };
    this.railOuter = {
      x: track.cx + Math.cos(this.angle) * outer.rx,
      y: track.cy + Math.sin(this.angle) * outer.ry,
    };

    const rx = inner.rx + (outer.rx - inner.rx) * this.lanePos;
    const ry = inner.ry + (outer.ry - inner.ry) * this.lanePos;
    this.x = track.cx + Math.cos(this.angle) * rx;
    this.y = track.cy + Math.sin(this.angle) * ry;
    this.heading = Math.atan2(
      this.railOuter.y - this.railInner.y,
      this.railOuter.x - this.railInner.x
    );
  }

  static createFromConfig(configs = [], track) {
    return configs.map((cfg) => {
      const hazard = new MovingHazard(cfg);
      hazard.syncTransform(track);
      return hazard;
    });
  }
}
