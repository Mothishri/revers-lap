# Reverse Lap

A clean, modular starter project structure for **Reverse Lap** built with vanilla HTML, CSS, and JavaScript (ES modules).

## Project Structure

```text
├── index.html                  # App entry point, canvas, HUD, and menu overlays
├── css/
│   ├── reset.css               # Base CSS reset
│   ├── style.css               # Theme variables, layout, and canvas stage
│   └── ui.css                  # HUD, overlays, buttons, and responsive rules
├── js/
│   ├── main.js                 # Bootstrap: connects GameEngine, UIManager, AudioManager
│   ├── config.js               # Centralized constants (track, physics, race rules)
│   ├── game/                   # Core game logic
│   │   ├── GameEngine.js       # Main loop, update tick, lap & wrong-way checks
│   │   ├── Track.js            # Track geometry, road bounds, CCW direction & sectors
│   │   ├── Player.js           # Vehicle movement, steering, and friction
│   │   ├── InputManager.js     # Keyboard input handling
│   │   ├── Renderer.js         # HTML5 Canvas 2D rendering
│   │   └── StateManager.js     # Game status, lap count, timer, best time storage
│   ├── ui/                     # Presentation / DOM layer
│   │   ├── UIManager.js        # Coordinates screen transitions and HUD updates
│   │   ├── HUD.js              # Live lap, timer, speed, and wrong-way indicator
│   │   └── Menu.js             # Start, pause, and results modal controls
│   └── audio/                  # Audio layer
│       ├── AudioManager.js     # Preloading, playback, mute toggle, Web Audio fallback
│       └── soundConfig.js      # Maps logical sound names to assets/audio/* files
└── assets/
    ├── images/                 # Sprites, textures, and icons
    ├── audio/                  # Sound effects and music files (.mp3/.ogg/.wav)
    └── fonts/                  # Local custom font files (.woff2/.ttf)
```

## Running Locally

Because the project uses native ES modules (`<script type="module">`), open it through a local HTTP server instead of double-clicking `index.html`:

- **VS Code:** Install *Live Server* and click **Go Live** on `index.html`.
- **Node.js:** Run `npx serve .` in the project folder.
- **Python:** Run `python -m http.server 8000` and open `http://localhost:8000`.

## Controls

- `W` / `↑` — Accelerate
- `S` / `↓` — Brake / Reverse
- `A` / `D` or `←` / `→` — Steer
- `P` — Pause / Resume
