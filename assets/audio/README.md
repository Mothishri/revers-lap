# Audio Assets

Place sound effects and music files here (`.mp3`, `.ogg`, or `.wav`).
Paths are mapped in `js/audio/soundConfig.js`:

- `start.mp3` — Race start chime
- `lap.mp3` — Valid reverse lap completed
- `wrong-way.mp3` — Wrong-way warning alert
- `finish.mp3` — Race finished fanfare
- `ui-click.mp3` — Menu button click
- `music-theme.mp3` — Optional background music loop

Until these files are added, `js/audio/AudioManager.js` plays lightweight
Web Audio API fallback tones automatically.
