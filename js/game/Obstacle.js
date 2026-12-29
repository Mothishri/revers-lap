/**
 * Static lane obstacle (striped safety barrier + flanking traffic cones)
 * placed strictly inside one lane so the alternate lane always remains open.
 */
export class Obstacle {
  constructor({ lane, angle, type = "barrier" }) {
    this.lane = lane; // 0 = Inner Lane, 1 = Outer Lane
    this.angle = angle; // track angle (radians)
    this.type = type;
    this.radius = 22;
    this.width = 42;
    this.height = 18;
    this.x = 0;
    this.y = 0;
    this.heading = 0;
  }

  syncTransform(track) {
    const pos = track.getPointOnLane(this.angle, this.lane);
    this.x = pos.x;
    this.y = pos.y;
    // Align barrier perpendicularly across the blocked lane
    this.heading = track.getTangentAngle(this.angle, this.lane, -1) + Math.PI / 2;
  }

  static createFromConfig(configs = [], track) {
    return configs.map((cfg) => {
      const obs = new Obstacle(cfg);
      obs.syncTransform(track);
      return obs;
    });
  }
}
