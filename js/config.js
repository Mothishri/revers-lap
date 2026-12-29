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

export const LEVELS = [
  {
    id: "sunset-oval",
    code: "01",
    name: "Sunset Oval",
    difficulty: "Easy",
    laps: 3,
    speedMultiplier: 1.0,
    description: "Wide sweeping corners ideal for mastering reverse-lap lines.",
    track: {
      centerX: 480,
      centerY: 300,
      outerRadiusX: 390,
      outerRadiusY: 225,
      innerRadiusX: 245,
      innerRadiusY: 105,
    },
    colors: {
      grass: "#14532d",
      asphalt: "#1e293b",
      arrow: "rgba(56, 189, 248, 0.6)",
    },
  },
  {
    id: "harbor-speedway",
    code: "02",
    name: "Harbor Speedway",
    difficulty: "Medium",
    laps: 4,
    speedMultiplier: 1.15,
    description: "Tighter racing lane with faster top speed and longer stint.",
    track: {
      centerX: 480,
      centerY: 300,
      outerRadiusX: 410,
      outerRadiusY: 215,
      innerRadiusX: 285,
      innerRadiusY: 112,
    },
    colors: {
      grass: "#0f3d4c",
      asphalt: "#1e2538",
      arrow: "rgba(251, 191, 36, 0.65)",
    },
  },
  {
    id: "apex-night-ring",
    code: "03",
    name: "Apex Night Ring",
    difficulty: "Hard",
    laps: 5,
    speedMultiplier: 1.28,
    description: "Narrow high-speed circuit under lights. Zero margin for error.",
    track: {
      centerX: 480,
      centerY: 300,
      outerRadiusX: 420,
      outerRadiusY: 230,
      innerRadiusX: 315,
      innerRadiusY: 132,
    },
    colors: {
      grass: "#181828",
      asphalt: "#27273a",
      arrow: "rgba(244, 63, 94, 0.7)",
    },
  },
];

export const GAME_STATES = {
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  FINISHED: "finished",
};
