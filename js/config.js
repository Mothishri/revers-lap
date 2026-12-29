export const GAME_CONFIG = {
  canvas: {
    width: 960,
    height: 600,
  },
  race: {
    totalLaps: 3,
    // Reverse Lap expects counter-clockwise travel around the track
    requiredDirection: "ccw",
    checkpoints: 4,
    bestTimeStorageKey: "reverse_lap_best_time_ms",
  },
  track: {
    centerX: 480,
    centerY: 300,
    outerRadiusX: 390,
    outerRadiusY: 225,
    innerRadiusX: 250,
    innerRadiusY: 110,
  },
  player: {
    width: 34,
    height: 18,
    maxSpeed: 310,
    reverseMaxSpeed: 130,
    acceleration: 340,
    brakeForce: 420,
    friction: 170,
    offTrackFriction: 380,
    turnSpeed: 2.8, // radians per second
    color: "#38bdf8",
  },
  colors: {
    grass: "#14532d",
    asphalt: "#1e293b",
    curb: "#f8fafc",
    centerLine: "rgba(248, 250, 252, 0.32)",
    arrow: "rgba(56, 189, 248, 0.55)",
    finishLine: "#f8fafc",
  },
};

export const GAME_STATES = {
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  FINISHED: "finished",
};
