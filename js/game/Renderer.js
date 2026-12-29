import { GAME_CONFIG } from "../config.js";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  render(track, player, state) {
    const { ctx } = this;
    const { width, height } = GAME_CONFIG.canvas;

    ctx.clearRect(0, 0, width, height);
    this.drawBackground(width, height, track.colors);
    this.drawTrack(track);
    this.drawDirectionArrows(track);
    this.drawFinishLine(track);
    this.drawPlayer(player, state.wrongWay);
  }

  drawBackground(width, height, colors = GAME_CONFIG.colors) {
    const { ctx } = this;
    ctx.fillStyle = colors.grass;
    ctx.fillRect(0, 0, width, height);

    // Subtle infield grass rings for visual depth
    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 18;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(
        GAME_CONFIG.track.centerX,
        GAME_CONFIG.track.centerY,
        60 + i * 75,
        40 + i * 48,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
  }

  drawTrack(track) {
    const { ctx } = this;

    // Outer curb border
    ctx.save();
    ctx.fillStyle = GAME_CONFIG.colors.curb;
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.outerRx + 6, track.outerRy + 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Asphalt road
    ctx.fillStyle = track.colors.asphalt;
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.outerRx, track.outerRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner curb
    ctx.fillStyle = track.colors.curb;
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.innerRx + 6, track.innerRy + 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Infield grass cutout
    ctx.fillStyle = track.colors.grass;
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.innerRx, track.innerRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dashed centerline
    ctx.setLineDash([18, 16]);
    ctx.strokeStyle = track.colors.centerLine;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(track.cx, track.cy, track.midRx, track.midRy, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawDirectionArrows(track) {
    const { ctx } = this;
    const arrowCount = 8;

    ctx.save();
    ctx.fillStyle = track.colors.arrow;

    for (let i = 0; i < arrowCount; i++) {
      // Negative step gives counter-clockwise spacing on screen
      const angle = (i / arrowCount) * Math.PI * 2;
      const x = track.cx + Math.cos(angle) * track.midRx;
      const y = track.cy + Math.sin(angle) * track.midRy;

      // Tangent pointing CCW along the ellipse
      const tx = Math.sin(angle) * track.midRx;
      const ty = -Math.cos(angle) * track.midRy;
      const tangentAngle = Math.atan2(ty, tx);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tangentAngle);
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  drawFinishLine(track) {
    const { ctx } = this;
    const x = track.cx;
    const startY = track.cy + track.innerRy;
    const endY = track.cy + track.outerRy;
    const rows = 8;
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
    ctx.restore();
  }

  drawPlayer(player, wrongWay) {
    const { ctx } = this;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(-player.width / 2 + 2, -player.height / 2 + 4, player.width, player.height);

    // Car body
    ctx.fillStyle = wrongWay ? "#ef4444" : player.color;
    this.roundRect(ctx, -player.width / 2, -player.height / 2, player.width, player.height, 5);
    ctx.fill();

    // Windshield
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(2, -player.height / 2 + 3, 8, player.height - 6);

    // Headlights
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(player.width / 2 - 3, -player.height / 2 + 2, 3, 4);
    ctx.fillRect(player.width / 2 - 3, player.height / 2 - 6, 3, 4);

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
