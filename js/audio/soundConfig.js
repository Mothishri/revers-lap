export const SOUND_CONFIG = {
  start: {
    src: "assets/audio/start.mp3",
    volume: 0.65,
    fallback: { freq: 523.25, duration: 0.18, type: "triangle" },
  },
  lap: {
    src: "assets/audio/lap.mp3",
    volume: 0.7,
    fallback: { freq: 659.25, duration: 0.2, type: "sine" },
  },
  checkpoint: {
    src: "assets/audio/checkpoint.mp3",
    volume: 0.55,
    fallback: { freq: 587.33, duration: 0.12, type: "triangle" },
  },
  target: {
    src: "assets/audio/target.mp3",
    volume: 0.72,
    fallback: { freq: 1046.5, duration: 0.16, type: "sine" },
  },
  wrongWay: {
    src: "assets/audio/wrong-way.mp3",
    volume: 0.55,
    fallback: { freq: 190, duration: 0.22, type: "sawtooth" },
  },
  collision: {
    src: "assets/audio/collision.mp3",
    volume: 0.75,
    fallback: { freq: 110, duration: 0.16, type: "square" },
  },
  nearMiss: {
    src: "assets/audio/near-miss.mp3",
    volume: 0.65,
    fallback: { freq: 880, duration: 0.14, type: "sine" },
  },
  reverseBeep: {
    src: "assets/audio/reverse-beep.mp3",
    volume: 0.35,
    fallback: { freq: 720, duration: 0.08, type: "triangle" },
  },
  finish: {
    src: "assets/audio/finish.mp3",
    volume: 0.8,
    fallback: { freq: 783.99, duration: 0.35, type: "triangle" },
  },
  uiClick: {
    src: "assets/audio/ui-click.mp3",
    volume: 0.4,
    fallback: { freq: 440, duration: 0.06, type: "sine" },
  },
  musicTheme: {
    src: "assets/audio/music-theme.mp3",
    volume: 0.3,
    loop: true,
  },
};
