# Reverse Lap

A responsive single-screen 2D arcade racing game built with vanilla **HTML5 Canvas**, **CSS3**, and **JavaScript (ES Modules)** where players drive **counter-clockwise (reverse direction)** around a two-lane circuit against oncoming traffic, static barriers, and dynamic moving hazards.

---

## Project Details

- **Repository:** `https://github.com/Mothishri/revers-lap.git`
- **Tech Stack:** HTML5, CSS3, Vanilla JavaScript (ES Modules), Canvas 2D API, Web Audio API
- **Dependencies:** None (zero build step required)
- **Responsiveness:** Desktop, tablet, mobile portrait, and short landscape viewports with safe-area inset support (`viewport-fit=cover`, `100dvh`)

---

## Architecture

```text
├── index.html                  # App entry point, Canvas stage, HUD, menus, and overlays
├── css/
│   ├── reset.css               # Base CSS reset
│   ├── style.css               # Theme variables, responsive 16:10 stage, safe-area padding
│   └── ui.css                  # Racing menu, HUD, touch controls, overlays, and breakpoints
├── js/
│   ├── main.js                 # Bootstrap connecting GameEngine, UIManager, and AudioManager
│   ├── config.js               # Centralized config: track radii, player physics, LEVELS, GAME_STATES
│   ├── game/
│   │   ├── GameEngine.js       # Main loop, physics tick, collisions, VFX, and state transitions
│   │   ├── Track.js            # Two-lane ellipse geometry, road bounds, CCW checks, and sectors
│   │   ├── Player.js           # Drift physics, gear (D/N/R), skid marks, dust/spark particles
│   │   ├── InputManager.js     # Keyboard (last-key-wins, blur reset) + multi-touch Pointer Events
│   │   ├── Renderer.js         # Canvas 2D rendering, articulated car, speed lines, shockwaves, confetti
│   │   ├── StateManager.js     # Race state, timer, objectives, scoring, stars, best times (localStorage)
│   │   ├── Obstacle.js         # Static lane barriers and flanking cones
│   │   ├── MovingHazard.js     # Cross-lane sweeping hazards on dashed rails
│   │   ├── TargetGate.js       # Simultaneous T1/T2 precision target gates
│   │   ├── TrafficCar.js       # Clockwise oncoming traffic with blinking turn-signal lane switches
│   │   └── TutorialManager.js  # 5-step interactive onboarding tutorial for Level 1
│   ├── ui/
│   │   ├── UIManager.js        # Coordinates HUD and overlay visibility per game state
│   │   ├── HUD.js              # Level, lap, timer, speed, gear, lane, score, status, objectives
│   │   └── Menu.js             # Main Menu, Level Select, How to Play, Sound, Exit, Pause, Victory, Game Over
│   └── audio/
│       ├── AudioManager.js     # File preloader + Web Audio synth music, engine hum, collision & fanfare SFX
│       └── soundConfig.js      # Logical sound key mapping to assets/audio/*
├── documentation/
│   └── README.md               # Guide for adding real browser screenshots (no fabricated images)
└── assets/
    ├── audio/                  # Optional custom audio files (.mp3/.ogg/.wav)
    ├── images/                 # Optional sprite/background images
    └── fonts/                  # Optional custom local fonts
```

---

## Core Mechanics

- **Reverse-Driving Concept (`↺ CCW`):** The required racing direction is **counter-clockwise** around the two-lane circuit, reinforced by animated chevrons in both lanes and a pulsing wrong-way correction arrow above the car.
- **Reverse Gear (`R`) & Guide Arcs:** Holding `S` / `↓` (or `REV` on mobile) brakes smoothly into Reverse Gear, lighting white reverse tail lamps, playing a reverse beep, and projecting amber backup guide arcs behind the car.
- **Checkpoints & Laps:** Sequential gates **`CP 1` → `CP 2` → `CP 3` → Finish** must be cleared in order each lap.
- **Interactive Tutorial (Level 1):** Live 5-step prompt guiding players through accelerating CCW, switching lanes, using Reverse Gear, handbrake sliding, and clearing `CP 1`.
- **Scoring System:**
  - Continuous points while driving CCW on asphalt (`18 × streak` pts/sec)
  - `+50` per checkpoint gate & clean barrier pass
  - `+100 × streak` per near-miss weave past oncoming traffic
  - `+200 × streak` per `T1` / `T2` precision target hit
  - `+250` one-time bonus per completed objective
  - `+500` base completion + `+200 × stars` + `+300` clean-run bonus (0 bumps)
- **Audio & VFX:** Procedural synthwave background music, continuous speed-modulated engine hum, metallic collision crunch, ascending victory fanfare, speed lines, shockwaves, tire skid marks, and finish confetti.

---

## Controls

| Action | Keyboard | Mobile Touch |
| :--- | :--- | :--- |
| Accelerate | `W` or `↑` | `▲ GAS` |
| Brake / Reverse Gear (`R`) | `S` or `↓` | `▼ REV` |
| Steer Left / Right | `A` / `D` or `←` / `→` | `◀ LEFT` / `▶ RIGHT` |
| Handbrake | `Space` | `HB` |
| Pause / Resume | `P` | `⏸` button |
| Return from Sub-Menu | `Esc` | `← Back` button |

---

## Level Descriptions

| # | Circuit | Difficulty | Laps | Features | Objectives |
| :-: | :--- | :--- | :-: | :--- | :--- |
| `01` | **Sunset Oval** | Easy | 3 | Beginner-friendly, 0 traffic, 3 alternating static barriers, 5-step interactive tutorial | Pass Checkpoints (`0/3`), Reverse Laps (`0/3`), Use Reverse Gear (`S / ↓`) |
| `02` | **Harbor Speedway** | Medium | 4 | 4 oncoming cars (with turn-signal lane switching), 2 static barriers, 2 sweeping cross-lane moving hazards, 2 simultaneous targets (`T1`/`T2`) | Hit Targets (`0/6`), Near-Miss Weaves (`0/3`), Clean Run (`≤2 bumps`) |
| `03` | **Apex Night Ring** | Hard | 5 | Night theme, `1.28x` speed, narrow twin lanes, 4 fast oncoming cars, 2 static barriers | Reverse Laps (`0/5`), Near-Miss Weaves (`0/5`), Score Target (`2500`) |

---

## Running Locally

Because the app uses native ES modules (`<script type="module">`), serve the folder over HTTP:

- **VS Code:** Install *Live Server* and click **Go Live** on `index.html`.
- **Node.js:** `npx serve .`
- **Python:** `python -m http.server 8000` then open `http://localhost:8000`.

---

## Testing Results

Automated verification was run with Node.js `v26.15.0` against the actual repository source:

- **JavaScript Syntax (`node --check`):** All `18` modules under `js/` passed with exit code `0`.
- **DOM ID Integrity:** All `76` element IDs referenced via `getElementById()` across `js/` were confirmed present in `index.html`.
- **Unit & Integration Checks (`verify_game.mjs`):**
  - `Levels 1-3 geometry/entities OK` — spawn points, static obstacles, moving hazards, and oncoming traffic are valid and finite.
  - `TargetGate OK` — simultaneous `T1`/`T2` pair creation and on-road relocation passed.
  - `Controls & Player collisions OK` — keyboard last-key-wins, `blur` reset, `D` gear transition, and collision bump handling passed.
  - `TutorialManager OK` — interactive 5-step onboarding progression passed.
  - `StateManager scoring/timer/pause/victory/game-over OK` — objective bonuses, completion/star bonuses, timer, `PAUSED`, and `GAME_OVER` states passed.
- **Note on Screenshots:** Real browser screenshots were not captured by the CLI environment; no fabricated images are included. See `documentation/README.md` for screenshot capture instructions.

---

## Future Enhancements

- Add real recorded audio assets in `assets/audio/` to replace the built-in Web Audio API synth fallbacks.
- Add more circuit layouts (chicanes, figure-8, hairpin tracks) and unlockable vehicle liveries.
- Add online leaderboard / persistent race replay ghost car.
- Capture and embed real gameplay screenshots in `documentation/`.
