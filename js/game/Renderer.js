import { GAME_CONFIG } from "../config.js";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  render(
    track,
    player,
    state,
    trafficCars = [],
    timeSec = 0,
    shake = 0,
    callouts = [],
    obstacles = [],
    movingHazards = [],
    targets = [],
    shockwaves = [],
    confetti = []
  ) {
    const { ctx } = this;
    const { width, height } = GAME_CONFIG.canvas;

    ctx.save();
    ctx.clearRect(0, 0, width, height);

    if (shake > 0.2) {
      const ox = (Math.random() - 0.5) * shake * 2;
      const oy = (Math.random() - 0.5) * shake * 2;
      ctx.translate(ox, oy);
    }

    this.drawEnvironment(width, height, track);
    this.drawTrack(track);
    this.drawSectorMarkers(track, state, timeSec);
    this.drawLaneArrows(track, timeSec, state.wrongWay);
    this.drawFinishLine(track);
    this.drawInfieldBranding(track);
    this.drawSkidMarks(player.skidMarks);
    this.drawParticles(player.particles);

    // Draw dual simultaneous active targets (Level 2)
    for (const target of targets) {
      this.drawTargetGate(target, timeSec);
    }

    // Draw static lane obstacles + safe-lane approach chevrons
    for (const obs of obstacles) {
      this.drawObstacle(track, obs, timeSec);
    }

    // Draw dynamic sweeping cross-lane moving hazards (Level 2)
    for (const hazard of movingHazards) {
      this.drawMovingHazard(hazard, timeSec);
    }

    // Draw oncoming clockwise traffic cars
    for (const car of trafficCars) {
      this.drawTrafficCar(car, timeSec);
    }

    // Draw reverse steering guide arcs behind the player when reversing
    if (player.isReversing) {
      this.drawReverseGuideArcs(player);
    }

    // Draw player car on top
    this.drawPlayer(player, state.wrongWay, timeSec);

    // Impact shockwave rings
    this.drawShockwaves(shockwaves);

    // Diegetic wrong-way correction arrow above the car
    if (state.wrongWay) {
      this.drawCorrectionArrow(track, player, timeSec);
    }

    // Subtle high-speed vignette lines around viewport edges
    if (player.speedKmh > 95) {
      this.drawSpeedLines(width, height, player.speedKmh, timeSec);
    }

    // Floating gameplay callouts (+NEAR MISS, +SECTOR, etc.)
    this.drawCallouts(callouts);

    // Finish confetti celebration burst
    this.drawConfetti(confetti);

    ctx.restore();
  }

  drawEnvironment(width, height, track) {
    const { ctx } = this;
    const colors = track.colors;

    // Base grass
    ctx.fillStyle = colors.grass;
    ctx.fillRect(0, 0, width, height);

    // Mowed vertical turf stripes
    ctx.fillStyle = "rgba(255, 255, 255, 0.032)";
    const stripeW = 48;
    for (let x = 0; x < width; x += stripeW * 2) {
      ctx.fillRect(x, 0, stripeW, height);
    }

    // Grandstand along top edge outside the track
    const gsX = track.cx - 170;
    const gsY = 12;
    const gsW = 340;
    const gsH = 38;
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.fillRect(gsX + 4, gsY + 5, gsW, gsH);
    ctx.fillStyle = colors.grandstand;
    ctx.fillRect(gsX, gsY, gsW, gsH);
    ctx.fillStyle = "rgba(248, 250, 252, 0.16)";
    ctx.fillRect(gsX, gsY + 8, gsW, 4);
    ctx.fillRect(gsX, gsY + 20, gsW, 4);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(gsX, gsY + gsH - 3, gsW, 3);

    // Small pit apron below bottom straight
    const pitX = track.cx - 95;
    const pitY = track.cy + track.outerRy + 16;
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    ctx.fillRect(pitX, pitY, 190, 24);
    ctx.strokeStyle = "rgba(248, 250, 252, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pitX, pitY, 190, 24);

    // Decorative corner trees (kept cleanly outside track curbs)
    const trees = [
      [56, 62, 22],
      [96, 40, 16],
      [42, 118, 15],
      [902, 60, 22],
      [856, 38, 16],
      [918, 122, 15],
      [52, 534, 22],
      [98, 560, 16],
      [42, 476, 15],
      [904, 534, 22],
      [858, 560, 17],
      [918, 476, 15],
    ];
    for (const [tx, ty, r] of trees) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
      ctx.beginPath();
      ctx.arc(tx + 3, ty + 4, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = colors.tree;
      ctx.beginPath();
      ctx.arc(tx, ty, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = colors.treeLight;
      ctx.beginPath();
      ctx.arc(tx - r * 0.22, ty - r * 0.22, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCurbRing(track, rx, ry, segments, lineWidth) {
    const { ctx } = this;
    const step = (Math.PI * 2) / segments;
    ctx.save();
    ctx.lineWidth = lineWidth;
    for (let i = 0; i < segments; i++) {
      ctx.strokeStyle = i % 2 === 0 ? track.colors.curb : track.colors.curbAlt;
      ctx.beginPath();
      ctx.ellipse(track.cx, track.cy, rx, ry, 0, i * step, (i + 1) * step);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTrack(track) {
    const { ctx } = this;

    // Outer shoulder shadow
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy + 4, track.outerRx + 14, track.outerRy + 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer lane asphalt (Lane 1)
    ctx.fillStyle = track.colors.asphaltOuter;
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.outerRx, track.outerRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner lane asphalt (Lane 0) - slightly lighter tone for crystal-clear two-lane separation
    ctx.fillStyle = track.colors.asphaltInner;
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.midRx, track.midRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Alternating red/white racing curbs
    this.drawCurbRing(track, track.outerRx + 5, track.outerRy + 5, 56, 10);
    this.drawCurbRing(track, track.innerRx - 5, track.innerRy - 5, 44, 9);

    // Crisp white track edge boundary lines
    ctx.strokeStyle = track.colors.boundary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.outerRx - 2, track.outerRy - 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.innerRx + 2, track.innerRy + 2, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Bold amber dashed divider between Inner Lane and Outer Lane
    ctx.setLineDash([20, 14]);
    ctx.strokeStyle = track.colors.laneDivider;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.midRx, track.midRy, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Infield grass cutout
    ctx.fillStyle = track.colors.grass;
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.innerRx - 10, track.innerRy - 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle infield grass mowing oval
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.innerRx - 34, track.innerRy - 26, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Renders the 3 numbered checkpoint gates (CP 1, CP 2, CP 3) around the circuit:
   *  - Active/Next checkpoint pulses bright cyan
   *  - Cleared checkpoints turn emerald green with a checkmark
   *  - Upcoming checkpoints appear muted dashed white
   */
  drawSectorMarkers(track, state = {}, timeSec = 0) {
    const { ctx } = this;
    const checkpoints = [
      { sector: 1, angle: 0, label: "CP 1" },
      { sector: 2, angle: -Math.PI / 2, label: "CP 2" },
      { sector: 3, angle: Math.PI, label: "CP 3" },
    ];

    const clearedCount = state.clearedCheckpoints || 0;
    const nextCp = state.nextCheckpoint || 1;
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 6);

    ctx.save();
    for (const cp of checkpoints) {
      const isCleared = cp.sector <= clearedCount;
      const isActive = cp.sector === nextCp && !isCleared;

      const ix = track.cx + Math.cos(cp.angle) * (track.innerRx + 2);
      const iy = track.cy + Math.sin(cp.angle) * (track.innerRy + 2);
      const ox = track.cx + Math.cos(cp.angle) * (track.outerRx - 2);
      const oy = track.cy + Math.sin(cp.angle) * (track.outerRy - 2);

      // Gate line across both lanes
      if (isActive) {
        ctx.strokeStyle = `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 4.5;
        ctx.setLineDash([10, 6]);
      } else if (isCleared) {
        ctx.strokeStyle = "rgba(74, 222, 128, 0.7)";
        ctx.lineWidth = 3;
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = "rgba(248, 250, 252, 0.24)";
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
      }

      ctx.beginPath();
      ctx.moveTo(ix, iy);
      ctx.lineTo(ox, oy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small checkpoint label pill outside the outer curb
      const lx = track.cx + Math.cos(cp.angle) * (track.outerRx + 28);
      const ly = track.cy + Math.sin(cp.angle) * (track.outerRy + 22);
      ctx.fillStyle = isCleared
        ? "rgba(20, 83, 45, 0.9)"
        : isActive
          ? "rgba(12, 74, 110, 0.92)"
          : "rgba(15, 23, 42, 0.75)";
      ctx.strokeStyle = isCleared
        ? "#4ade80"
        : isActive
          ? "#38bdf8"
          : "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, lx - 21, ly - 9, 42, 18, 9);
      ctx.fill();
      ctx.stroke();

      ctx.font = "800 9px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isCleared ? "#86efac" : isActive ? "#7dd3fc" : "#94a3b8";
      ctx.fillText(isCleared ? `${cp.label} ✓` : cp.label, lx, ly + 0.5);
    }
    ctx.restore();
  }

  /**
   * Animated directional chevrons flowing counter-clockwise (reverse) in BOTH lanes.
   */
  drawLaneArrows(track, timeSec, wrongWay) {
    const { ctx } = this;
    const arrowsPerLane = 8;
    const phase = (timeSec * 0.25) % 1;

    ctx.save();
    for (let lane = 0; lane < 2; lane++) {
      const { rx, ry } = track.getLaneCenterRadii(lane);
      for (let i = 0; i < arrowsPerLane; i++) {
        // Negative angle progression animates counter-clockwise along the ellipse
        const baseAngle = ((i - phase) / arrowsPerLane) * Math.PI * 2;
        const x = track.cx + Math.cos(baseAngle) * rx;
        const y = track.cy + Math.sin(baseAngle) * ry;
        const heading = track.getTangentAngle(baseAngle, lane, -1);

        const pulse = 0.45 + 0.35 * Math.sin(timeSec * 4 - i * 0.9 - lane);
        ctx.fillStyle = wrongWay
          ? `rgba(239, 68, 68, ${pulse.toFixed(2)})`
          : lane === 0
            ? `rgba(56, 189, 248, ${(pulse * 0.72).toFixed(2)})`
            : `rgba(251, 191, 36, ${(pulse * 0.62).toFixed(2)})`;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(heading);
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-7, -7);
        ctx.lineTo(-3.5, 0);
        ctx.lineTo(-7, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  drawFinishLine(track) {
    const { ctx } = this;
    const x = track.cx;
    const startY = track.cy + track.innerRy + 2;
    const endY = track.cy + track.outerRy - 2;
    const rows = 10;
    const cols = 2;
    const cellH = (endY - startY) / rows;
    const cellW = 10;

    ctx.save();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#f8fafc" : "#0f172a";
        ctx.fillRect(x - cellW + c * cellW, startY + r * cellH, cellW, cellH);
      }
    }

    // Painted lane start labels just left of the finish line
    ctx.font = "700 9px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(248, 250, 252, 0.55)";

    const innerPos = track.getPointOnLane(Math.PI / 2, 0);
    const outerPos = track.getPointOnLane(Math.PI / 2, 1);
    ctx.fillText("L1 REV", x - 18, innerPos.y);
    ctx.fillText("L2 REV", x - 18, outerPos.y);

    ctx.restore();
  }

  drawInfieldBranding(track) {
    const { ctx } = this;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Subtle badge ring
    ctx.fillStyle = "rgba(2, 6, 23, 0.24)";
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, 128, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Title inside infield
    ctx.font = "900 22px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "rgba(248, 250, 252, 0.72)";
    ctx.fillText("↺ REVERSE LAP", track.cx, track.cy - 8);

    ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
    ctx.fillText("2-LANE CIRCUIT  •  COUNTER-CLOCKWISE", track.cx, track.cy + 14);

    ctx.restore();
  }

  drawCone(ctx, x, y) {
    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.arc(x + 1.5, y + 2, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Base pad
    ctx.fillStyle = "#1f2937";
    ctx.fillRect(x - 5, y - 5, 10, 10);

    // Orange cone body
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.arc(x, y, 4.6, 0, Math.PI * 2);
    ctx.fill();

    // White reflective ring & tip
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Renders a high-contrast static lane barrier, flanking safety cones,
   * and a subtle green safe-lane chevron in the open lane beside it.
   */
  drawObstacle(track, obs, timeSec) {
    const { ctx } = this;

    // 1. Safe-lane guide chevron painted ahead of the obstacle in the OPEN lane
    const openLane = obs.lane === 0 ? 1 : 0;
    const approachAngle = obs.angle + 0.24; // slightly before obstacle in CCW travel
    const openPos = track.getPointOnLane(approachAngle, openLane);
    const openHeading = track.getTangentAngle(approachAngle, openLane, -1);
    const pulse = 0.55 + 0.35 * Math.sin(timeSec * 5);

    ctx.save();
    ctx.translate(openPos.x, openPos.y);
    ctx.rotate(openHeading);
    ctx.strokeStyle = `rgba(74, 222, 128, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(4, 0);
    ctx.lineTo(-6, 8);
    ctx.moveTo(2, -8);
    ctx.lineTo(12, 0);
    ctx.lineTo(2, 8);
    ctx.stroke();
    ctx.restore();

    // 2. Main striped safety barrier across the blocked lane
    ctx.save();
    ctx.translate(obs.x, obs.y);
    ctx.rotate(obs.heading);

    const hw = obs.width / 2;
    const hh = obs.height / 2;

    // Drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    this.roundRect(ctx, -hw + 2, -hh + 3, obs.width, obs.height, 4);
    ctx.fill();

    // Barrier frame
    ctx.fillStyle = "#f97316";
    this.roundRect(ctx, -hw, -hh, obs.width, obs.height, 4);
    ctx.fill();

    // White caution stripes
    ctx.save();
    this.roundRect(ctx, -hw, -hh, obs.width, obs.height, 4);
    ctx.clip();
    ctx.fillStyle = "#f8fafc";
    for (let sx = -hw - 8; sx < hw + 12; sx += 14) {
      ctx.beginPath();
      ctx.moveTo(sx, -hh);
      ctx.lineTo(sx + 6, -hh);
      ctx.lineTo(sx + 2, hh);
      ctx.lineTo(sx - 4, hh);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Crisp outline + flashing amber beacons on ends
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, -hw, -hh, obs.width, obs.height, 4);
    ctx.stroke();

    const beaconAlpha = 0.5 + 0.5 * Math.sin(timeSec * 8);
    ctx.fillStyle = `rgba(253, 224, 71, ${beaconAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(-hw + 3, 0, 3.2, 0, Math.PI * 2);
    ctx.arc(hw - 3, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Flanking safety cones
    this.drawCone(ctx, -hw - 8, 0);
    this.drawCone(ctx, hw + 8, 0);

    ctx.restore();
  }

  drawTargetGate(target, timeSec) {
    const { ctx } = this;
    const pulse = 0.72 + 0.28 * Math.sin(timeSec * 6.5 + (target.id === "T2" ? 1.5 : 0));
    const ringRadius = target.radius + Math.sin(timeSec * 5) * 3;
    const isT1 = target.id === "T1";
    const primary = isT1 ? "#22d3ee" : "#fbbf24";
    const fillSoft = isT1
      ? `rgba(34, 211, 238, ${(0.18 * pulse).toFixed(2)})`
      : `rgba(251, 191, 36, ${(0.18 * pulse).toFixed(2)})`;

    ctx.save();
    ctx.translate(target.x, target.y);

    // Pulsing outer ring
    ctx.fillStyle = fillSoft;
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner rotating diamond reticle
    ctx.save();
    ctx.rotate(timeSec * (isT1 ? 1.8 : -1.8));
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();

    // Crisp target label (T1 / T2)
    ctx.font = "900 10px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(target.id, 0, 0.5);

    ctx.restore();
  }

  drawMovingHazard(hazard, timeSec) {
    const { ctx } = this;

    // 1. Cross-lane sweeping rail guide so players can read its exact path
    ctx.save();
    ctx.strokeStyle = "rgba(244, 63, 94, 0.42)";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(hazard.railInner.x, hazard.railInner.y);
    ctx.lineTo(hazard.railOuter.x, hazard.railOuter.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // End rail anchor caps
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(hazard.railInner.x, hazard.railInner.y, 4.5, 0, Math.PI * 2);
    ctx.arc(hazard.railOuter.x, hazard.railOuter.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Sweeping hazard drone barricade
    ctx.save();
    ctx.translate(hazard.x, hazard.y);
    ctx.rotate(hazard.heading);

    const hw = hazard.width / 2;
    const hh = hazard.height / 2;

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    this.roundRect(ctx, -hw + 2, -hh + 3, hazard.width, hazard.height, 5);
    ctx.fill();

    // Red/dark metallic hazard body
    ctx.fillStyle = "#9f1239";
    this.roundRect(ctx, -hw, -hh, hazard.width, hazard.height, 5);
    ctx.fill();

    // Caution diagonal stripes
    ctx.save();
    this.roundRect(ctx, -hw, -hh, hazard.width, hazard.height, 5);
    ctx.clip();
    ctx.fillStyle = "#fbbf24";
    for (let sx = -hw - 6; sx < hw + 10; sx += 11) {
      ctx.beginPath();
      ctx.moveTo(sx, -hh);
      ctx.lineTo(sx + 5, -hh);
      ctx.lineTo(sx + 1, hh);
      ctx.lineTo(sx - 4, hh);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.4;
    this.roundRect(ctx, -hw, -hh, hazard.width, hazard.height, 5);
    ctx.stroke();

    // Pulsing central warning beacon
    const glow = 0.55 + 0.45 * Math.sin(timeSec * 12);
    ctx.fillStyle = `rgba(244, 63, 94, ${(0.45 * glow).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 255, 255, ${glow.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawHeadlightBeam(x, y, angle, length, spread, color) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(0, 0, length, 0);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(10, -6);
    ctx.lineTo(length, -spread);
    ctx.lineTo(length, spread);
    ctx.lineTo(10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawTrafficCar(car, timeSec = 0) {
    const { ctx } = this;

    // Warm oncoming headlight cone so player reads traffic direction instantly
    this.drawHeadlightBeam(
      car.x,
      car.y,
      car.heading,
      62,
      18,
      "rgba(253, 224, 71, 0.28)"
    );

    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.heading);

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(-car.width / 2 + 2, -car.height / 2 + 3, car.width, car.height);

    // Body
    ctx.fillStyle = car.color;
    this.roundRect(ctx, -car.width / 2, -car.height / 2, car.width, car.height, 4);
    ctx.fill();

    // Dark windshield
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(1, -car.height / 2 + 3, 7, car.height - 6);

    // Headlights
    ctx.fillStyle = "#fef9c3";
    ctx.fillRect(car.width / 2 - 3, -car.height / 2 + 2, 3, 4);
    ctx.fillRect(car.width / 2 - 3, car.height / 2 - 6, 3, 4);

    // Rear lights
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-car.width / 2, -car.height / 2 + 2, 2.5, 4);
    ctx.fillRect(-car.width / 2, car.height / 2 - 6, 2.5, 4);

    // Blinking amber turn signal when preparing/executing a lane change
    if (car.signalDir !== 0 && Math.floor(timeSec * 8) % 2 === 0) {
      const sigY = car.signalDir > 0 ? -car.height / 2 - 2 : car.height / 2 - 2;
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(car.width / 2 - 5, sigY + 2, 3.6, 0, Math.PI * 2);
      ctx.arc(-car.width / 2 + 5, sigY + 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawSkidMarks(skidMarks = []) {
    if (!skidMarks.length) return;
    const { ctx } = this;
    ctx.save();
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    for (const mark of skidMarks) {
      ctx.globalAlpha = Math.max(0, mark.alpha);
      ctx.strokeStyle = mark.color;
      ctx.beginPath();
      ctx.moveTo(mark.x1, mark.y1);
      ctx.lineTo(mark.x2, mark.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawParticles(particles = []) {
    if (!particles.length) return;
    const { ctx } = this;
    ctx.save();
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawWheel(ctx, x, y, width, height, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = "#0b0f19";
    this.roundRect(ctx, -width / 2, -height / 2, width, height, 1.5);
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }

  drawPlayer(player, wrongWay, timeSec = 0) {
    const { ctx } = this;
    const hw = player.width / 2;
    const hh = player.height / 2;

    // Player headlight beam
    this.drawHeadlightBeam(
      player.x,
      player.y,
      player.angle,
      78,
      22,
      wrongWay ? "rgba(239, 68, 68, 0.3)" : "rgba(56, 189, 248, 0.28)"
    );

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Subtle acceleration squat / braking dive offset
    const pitchOffset = player.accelerating ? -1 : player.braking ? 1 : 0;

    // Grounded soft drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    this.roundRect(ctx, -hw + 2, -hh + 4, player.width, player.height, 6);
    ctx.fill();

    // Articulated 4 rubber tires (front wheels pivot with steering!)
    const frontX = hw - 9;
    const rearX = -hw + 9;
    const wheelY = hh - 0.5;
    this.drawWheel(ctx, frontX, -wheelY, 9, 4.2, player.wheelAngle);
    this.drawWheel(ctx, frontX, wheelY, 9, 4.2, player.wheelAngle);
    this.drawWheel(ctx, rearX, -wheelY, 10, 4.8, 0);
    this.drawWheel(ctx, rearX, wheelY, 10, 4.8, 0);

    // Throttle exhaust flicker
    if (player.accelerating && player.speed > 40 && !wrongWay) {
      const flicker = 5 + Math.sin(timeSec * 45) * 3.5;
      ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
      ctx.beginPath();
      ctx.moveTo(-hw - 1, -3);
      ctx.lineTo(-hw - flicker - 4, 0);
      ctx.lineTo(-hw - 1, 3);
      ctx.closePath();
      ctx.fill();
    }

    // Body color gradient (metallic finish or hit flash)
    const isFlashing = player.hitFlash > 0 && Math.floor(player.hitFlash * 20) % 2 === 0;
    let bodyFill;
    if (isFlashing) {
      bodyFill = "#f8fafc";
    } else if (wrongWay) {
      bodyFill = "#ef4444";
    } else {
      const grad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      grad.addColorStop(0, "#0284c7");
      grad.addColorStop(0.5, player.color);
      grad.addColorStop(1, "#7dd3fc");
      bodyFill = grad;
    }

    // Main sculpted chassis with tapered front nose
    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.moveTo(hw + pitchOffset, -4.5);
    ctx.quadraticCurveTo(hw + 3 + pitchOffset, 0, hw + pitchOffset, 4.5);
    ctx.lineTo(hw - 10, hh - 1);
    ctx.lineTo(-hw + 3, hh - 1.5);
    ctx.lineTo(-hw, hh - 4.5);
    ctx.lineTo(-hw, -hh + 4.5);
    ctx.lineTo(-hw + 3, -hh + 1.5);
    ctx.lineTo(hw - 10, -hh + 1);
    ctx.closePath();
    ctx.fill();

    // Subtle chassis highlight rim
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Center racing stripe
    ctx.fillStyle = "rgba(248, 250, 252, 0.88)";
    ctx.fillRect(-hw + 5, -1.6, player.width - 7, 3.2);

    // Front splitter accent
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(hw - 2 + pitchOffset, -6.5, 2.6, 13);

    // Dark recessed cockpit canopy
    ctx.fillStyle = "#0f172a";
    this.roundRect(ctx, -6, -5.2, 13, 10.4, 4);
    ctx.fill();

    // Driver helmet inside cockpit
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(-0.5, 0, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(0.8, 0, 2.1, -Math.PI / 3, Math.PI / 3);
    ctx.fill();

    // Rear GT wing spoiler
    ctx.fillStyle = "#0f172a";
    this.roundRect(ctx, -hw - 1.5, -hh + 0.5, 5, player.height - 1, 1.5);
    ctx.fill();
    ctx.fillStyle = wrongWay ? "#fca5a5" : "#e0f2fe";
    ctx.fillRect(-hw + 0.5, -hh + 1, 1.4, player.height - 2);

    // Headlight lenses
    ctx.fillStyle = "#fef9c3";
    ctx.fillRect(hw - 3 + pitchOffset, -5.5, 2.5, 3);
    ctx.fillRect(hw - 3 + pitchOffset, 2.5, 2.5, 3);

    // Reactive brake / tail lights + white reverse lamps
    if (player.isReversing) {
      // Bright white reversing lights so player immediately sees Reverse Gear engaged
      ctx.fillStyle = "rgba(248, 250, 252, 0.55)";
      ctx.fillRect(-hw - 4, -7, 5, 4.5);
      ctx.fillRect(-hw - 4, 2.5, 5, 4.5);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-hw, -6.5, 2.5, 3.5);
      ctx.fillRect(-hw, 3, 2.5, 3.5);
    } else {
      if (player.braking || player.handbraking) {
        ctx.fillStyle = "rgba(255, 42, 42, 0.55)";
        ctx.fillRect(-hw - 3, -7, 4, 4.5);
        ctx.fillRect(-hw - 3, 2.5, 4, 4.5);
      }
      ctx.fillStyle = player.braking || player.handbraking ? "#ff2a2a" : "#991b1b";
      ctx.fillRect(-hw, -6.5, 2.2, 3.5);
      ctx.fillRect(-hw, 3, 2.2, 3.5);
    }

    ctx.restore();
  }

  /**
   * Projects soft camera-style backup guide arcs behind the car when in Reverse Gear (R),
   * helping players visually understand reverse steering curvature.
   */
  drawReverseGuideArcs(player) {
    const { ctx } = this;
    const hw = player.width / 2;
    const curve = -player.steerInput * 26;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;

    const lanes = [-8.5, 8.5];
    for (const ly of lanes) {
      ctx.strokeStyle = "rgba(251, 191, 36, 0.72)";
      ctx.beginPath();
      ctx.moveTo(-hw - 4, ly);
      ctx.quadraticCurveTo(-hw - 30, ly + curve * 0.4, -hw - 56, ly + curve);
      ctx.stroke();
    }

    ctx.setLineDash([]);
    // Cross-distance markers
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.beginPath();
    ctx.moveTo(-hw - 26, -8.5 + curve * 0.35);
    ctx.lineTo(-hw - 26, 8.5 + curve * 0.35);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Shows a diegetic rotating indicator arrow pointing toward the correct CCW direction
   * whenever the player drives wrong-way.
   */
  drawCorrectionArrow(track, player, timeSec) {
    const { ctx } = this;
    const angleAround = Math.atan2(player.y - track.cy, player.x - track.cx);
    const correctHeading = track.getTangentAngle(angleAround, 0, -1);
    const bounce = Math.sin(timeSec * 8) * 3;

    ctx.save();
    ctx.translate(player.x, player.y - 30 + bounce);
    ctx.rotate(correctHeading);

    ctx.fillStyle = "rgba(239, 68, 68, 0.92)";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawShockwaves(shockwaves = []) {
    if (!shockwaves.length) return;
    const { ctx } = this;
    ctx.save();
    for (const s of shockwaves) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSpeedLines(width, height, speedKmh, timeSec) {
    const { ctx } = this;
    const intensity = Math.min(1, (speedKmh - 95) / 60);
    ctx.save();
    ctx.strokeStyle = `rgba(224, 242, 254, ${(0.18 * intensity).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    const count = 14;
    for (let i = 0; i < count; i++) {
      const y = ((i * 53 + timeSec * 180) % height);
      const len = 34 + (i % 3) * 18;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(len, y);
      ctx.moveTo(width - len, (height - y));
      ctx.lineTo(width, (height - y));
      ctx.stroke();
    }
    ctx.restore();
  }

  drawConfetti(confetti = []) {
    if (!confetti.length) return;
    const { ctx } = this;
    ctx.save();
    for (const c of confetti) {
      const alpha = Math.max(0, c.life / c.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 3, c.size, c.size * 0.65);
      ctx.restore();
    }
    ctx.restore();
  }

  drawCallouts(callouts = []) {
    if (!callouts.length) return;
    const { ctx } = this;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 13px 'Segoe UI', system-ui, sans-serif";

    for (const c of callouts) {
      const alpha = Math.max(0, c.life / c.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(2, 6, 23, 0.78)";
      ctx.fillText(c.text, c.x + 1, c.y + 1);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.restore();
  }

  roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
}
