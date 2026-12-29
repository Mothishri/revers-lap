/**
 * Precision driving target placed in either the Inner or Outer lane.
 * Level 2 keeps TWO simultaneous targets active on the circuit at once;
 * driving through a target scores points and immediately respawns it ahead.
 */
export class TargetGate {
  constructor({ id, angle, lane }) {
    this.id = id;
    this.angle = angle;
    this.lane = lane; // 0 = Inner, 1 = Outer
    this.radius = 22;
    this.x = 0;
    this.y = 0;
    this.heading = 0;
  }

  syncTransform(track) {
    const pos = track.getPointOnLane(this.angle, this.lane);
    this.x = pos.x;
    this.y = pos.y;
    this.heading = track.getTangentAngle(this.angle, this.lane, -1);
  }

  relocate(track, otherTarget, obstacles = []) {
    // Move ahead counter-clockwise by roughly 1/3 to 1/2 lap, flipping lane
    let nextAngle = this.angle - (1.8 + Math.random() * 1.1);
    while (nextAngle < 0) nextAngle += Math.PI * 2;
    nextAngle %= Math.PI * 2;

    const nextLane = this.lane === 0 ? 1 : 0;
    this.lane = nextLane;
    this.angle = nextAngle;
    this.syncTransform(track);

    // Avoid overlapping static barriers or the other active target
    for (let attempt = 0; attempt < 6; attempt++) {
      const overlapsObs = obstacles.some(
        (obs) => Math.hypot(this.x - obs.x, this.y - obs.y) < 58
      );
      const overlapsOther =
        otherTarget && Math.hypot(this.x - otherTarget.x, this.y - otherTarget.y) < 90;
      if (!overlapsObs && !overlapsOther) break;

      this.angle = (this.angle + 0.35) % (Math.PI * 2);
      this.syncTransform(track);
    }
  }

  static createPair(track) {
    const pair = [
      new TargetGate({ id: "T1", angle: -0.25, lane: 0 }),
      new TargetGate({ id: "T2", angle: Math.PI - 0.55, lane: 1 }),
    ];
    for (const target of pair) {
      target.syncTransform(track);
    }
    return pair;
  }
}
