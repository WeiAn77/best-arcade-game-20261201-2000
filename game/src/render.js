// NEON VOID — every pixel the player sees: the starfield, the neon ships and
// bullets, the particles, and the arcade HUD (score at the top, lives in the
// top-left corner, wave in the top-right, game over with the final score).
import { COLORS, FIELD, POWERUP } from './config.js';
import { KIND_BULWARK, KIND_DRIFTER, KIND_STINGER, KIND_WEAVER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSED = 'paused';

const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const MONO = "'Consolas', 'SF Mono', Menlo, monospace";

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function drawShip(ctx, x, y, size, color, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  glow(ctx, color, 14);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.85, size * 0.8);
  ctx.lineTo(size * 0.35, size * 0.45);
  ctx.lineTo(-size * 0.35, size * 0.45);
  ctx.lineTo(-size * 0.85, size * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.45);
  ctx.lineTo(size * 0.3, size * 0.35);
  ctx.lineTo(-size * 0.3, size * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, enemy) {
  const cx = enemy.x + enemy.radius;
  const cy = enemy.y + enemy.radius;
  const r = enemy.radius;
  ctx.save();
  glow(ctx, enemy.color, 16);
  ctx.fillStyle = enemy.color;
  ctx.strokeStyle = enemy.color;
  ctx.lineWidth = 2;
  if (enemy.kind === KIND_DRIFTER) {
    // A spinning diamond.
    ctx.translate(cx, cy);
    ctx.rotate(enemy.t * 1.4);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.8, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#05060f';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === KIND_WEAVER) {
    // A darting chevron.
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(enemy.t * 4 + enemy.phase) * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.lineTo(r, -r * 0.7);
    ctx.lineTo(0, -r * 0.25);
    ctx.lineTo(-r, -r * 0.7);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === KIND_BULWARK) {
    // A heavy hexagon with an armoured core; flashes as it takes damage.
    ctx.translate(cx, cy);
    ctx.rotate(enemy.t * 0.35);
    ctx.beginPath();
    for (let side = 0; side < 6; side += 1) {
      const angle = (side / 6) * Math.PI * 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (side === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = enemy.hp === 1 ? '#ffffff' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#05060f';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === KIND_STINGER) {
    // A needle that dives at the player.
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.3);
    ctx.lineTo(r * 0.7, r * 0.8);
    ctx.lineTo(0, r * 0.3);
    ctx.lineTo(-r * 0.7, r * 0.8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawStarfield(ctx, stars) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const star of stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  // A faint grid horizon, pure decoration.
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= FIELD.width; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.height);
  }
  for (let y = 0; y <= FIELD.height; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
  }
  ctx.stroke();
}

function drawHud(ctx, state) {
  // Score, dead centre at the top.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = `700 15px ${MONO}`;
  ctx.fillText('SCORE', FIELD.width / 2, 26);
  glow(ctx, COLORS.accent, 12);
  ctx.font = `800 34px ${MONO}`;
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 60);
  ctx.shadowBlur = 0;
  // Combo bar under the score.
  if (state.multiplier > 1) {
    ctx.font = `700 16px ${MONO}`;
    ctx.fillStyle = '#ffe14d';
    ctx.fillText(`COMBO x${state.multiplier}`, FIELD.width / 2, 86);
    const width = 120 * (state.comboTimer / 3);
    ctx.fillStyle = 'rgba(255,225,77,0.35)';
    ctx.fillRect(FIELD.width / 2 - 60, 94, 120, 4);
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(FIELD.width / 2 - 60, 94, width, 4);
  }
  // Lives, top-left corner, as little ships.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hud;
  ctx.font = `700 15px ${MONO}`;
  ctx.fillText('LIVES', 20, 26);
  for (let index = 0; index < state.lives; index += 1) {
    drawShip(ctx, 34 + index * 30, 52, 9, '#3ec5ff', 0);
  }
  ctx.font = `700 13px ${MONO}`;
  ctx.fillStyle = 'rgba(232,244,255,0.65)';
  ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, 20, 78);
  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hud;
  ctx.font = `700 15px ${MONO}`;
  ctx.fillText('WAVE', FIELD.width - 20, 26);
  glow(ctx, '#b06bff', 12);
  ctx.font = `800 34px ${MONO}`;
  ctx.fillText(String(state.wave), FIELD.width - 20, 60);
  ctx.shadowBlur = 0;
  ctx.font = `700 13px ${MONO}`;
  ctx.fillStyle = 'rgba(232,244,255,0.65)';
  ctx.fillText(`KILLS ${state.kills}`, FIELD.width - 20, 78);
  // Active power-up timers, bottom-left.
  ctx.textAlign = 'left';
  let line = FIELD.height - 20;
  const timers = [];
  if (state.player.spreadTimer > 0) timers.push(['SPREAD', state.player.spreadTimer, POWERUP.spread.color]);
  if (state.player.rapidTimer > 0) timers.push(['RAPID', state.player.rapidTimer, POWERUP.rapid.color]);
  if (state.player.shieldTimer > 0) timers.push(['SHIELD', state.player.shieldTimer, POWERUP.shield.color]);
  for (const [label, seconds, color] of timers) {
    ctx.font = `700 13px ${MONO}`;
    ctx.fillStyle = color;
    ctx.fillText(`${label} ${Math.ceil(seconds)}s`, 20, line);
    line -= 20;
  }
  ctx.textAlign = 'center';
}

function drawWorld(ctx, state, showBanner = true) {
  // Bullets.
  for (const bullet of state.bullets) {
    glow(ctx, '#7fe7ff', 10);
    ctx.fillStyle = '#aef3ff';
    ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
  }
  ctx.shadowBlur = 0;
  for (const bullet of state.enemyBullets) {
    glow(ctx, '#ff4d6d', 10);
    ctx.fillStyle = '#ff8fa3';
    ctx.beginPath();
    ctx.arc(bullet.x + bullet.width / 2, bullet.y + bullet.height / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  // Power-ups: glowing rings with a letter.
  for (const powerup of state.powerups) {
    const def = POWERUP[powerup.kind];
    const bob = Math.sin(powerup.t * 5) * 2;
    glow(ctx, def.color, 14);
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(powerup.x, powerup.y + bob, powerup.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = def.color;
    ctx.font = `800 16px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(def.label, powerup.x, powerup.y + bob + 6);
  }
  // Enemies.
  for (const enemy of state.enemies) drawEnemy(ctx, enemy);
  // Particles.
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
  // The player ship, blinking while invulnerable, ringed while shielded.
  const player = state.player;
  if (player.alive && (player.invulnerable <= 0 || Math.floor(player.invulnerable * 12) % 2 === 0)) {
    drawShip(ctx, player.x + player.width / 2, player.y + player.height / 2, 17, '#3ec5ff', 0);
    // Engine flame.
    const flame = 10 + Math.sin(state.time * 30) * 4;
    glow(ctx, '#ff9a3d', 12);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(player.x + player.width / 2 - 5, player.y + player.height - 2);
    ctx.lineTo(player.x + player.width / 2 + 5, player.y + player.height - 2);
    ctx.lineTo(player.x + player.width / 2, player.y + player.height + flame);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  if (player.shieldTimer > 0 && player.alive) {
    ctx.strokeStyle = 'rgba(125,255,106,0.8)';
    ctx.lineWidth = 2;
    glow(ctx, '#7dff6a', 10);
    ctx.beginPath();
    ctx.arc(player.x + player.width / 2, player.y + player.height / 2, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // Floating score popups.
  ctx.textAlign = 'center';
  for (const popup of state.popups) {
    ctx.globalAlpha = Math.max(0, popup.life);
    ctx.font = `800 16px ${MONO}`;
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;
  // Wave banner (hidden on the title screen, where it would sit behind the panel).
  if (showBanner && state.bannerTimer > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    ctx.font = `800 52px ${FONT}`;
    glow(ctx, '#b06bff', 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(state.banner, FIELD.width / 2, FIELD.height / 2 - 40);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
  // Damage flash.
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,77,109,${state.flash * 0.8})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
}

function panel(ctx, x, y, width, height) {
  ctx.fillStyle = 'rgba(5,6,15,0.82)';
  ctx.strokeStyle = 'rgba(62,197,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 14);
  ctx.fill();
  ctx.stroke();
}

export function render(ctx, state, screen, muted) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawStarfield(ctx, state.stars);
  if (screen === SCREEN_TITLE) {
    drawWorld(ctx, state, false);
    panel(ctx, FIELD.width / 2 - 330, 130, 660, 430);
    ctx.textAlign = 'center';
    glow(ctx, '#3ec5ff', 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('NEON VOID', FIELD.width / 2, 215);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#3ec5ff';
    ctx.font = `700 20px ${MONO}`;
    ctx.fillText('AN ARCADE SPACE SHOOTER', FIELD.width / 2, 250);
    ctx.fillStyle = COLORS.hud;
    ctx.font = `400 17px ${FONT}`;
    ctx.fillText('Blast the swarm. Chain kills for combos.', FIELD.width / 2, 300);
    ctx.fillText('Grab power-ups: Spread, Rapid, Shield, +1 Life.', FIELD.width / 2, 328);
    ctx.fillStyle = '#ffb02e';
    ctx.font = `700 17px ${MONO}`;
    ctx.fillText('ARROWS / WASD or MOUSE — move', FIELD.width / 2, 380);
    ctx.fillText('SPACE or CLICK — fire', FIELD.width / 2, 406);
    ctx.fillText('P — pause      M — mute', FIELD.width / 2, 432);
    glow(ctx, '#ffffff', 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(state.best > 0 ? `BEST ${String(state.best).padStart(6, '0')}  —  PRESS ENTER TO PLAY` : 'PRESS ENTER TO PLAY', FIELD.width / 2, 500);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(232,244,255,0.6)';
    ctx.font = `400 14px ${FONT}`;
    ctx.fillText('3 lives. Survive the waves. No quarter given.', FIELD.width / 2, 535);
  } else if (screen === SCREEN_OVER) {
    drawWorld(ctx, state);
    panel(ctx, FIELD.width / 2 - 300, 170, 600, 380);
    ctx.textAlign = 'center';
    glow(ctx, '#ff4d6d', 26);
    ctx.fillStyle = '#ff4d6d';
    ctx.font = `800 58px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, 255);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.hud;
    ctx.font = `700 16px ${MONO}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 305);
    glow(ctx, '#ffffff', 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 56px ${MONO}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 370);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe14d';
    ctx.font = `700 18px ${MONO}`;
    ctx.fillText(`WAVE ${state.wave}  ·  ${state.kills} KILLS  ·  BEST ${String(state.best).padStart(6, '0')}`, FIELD.width / 2, 415);
    ctx.fillStyle = COLORS.hud;
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText('PRESS ENTER TO FLY AGAIN', FIELD.width / 2, 490);
  } else {
    drawWorld(ctx, state);
    drawHud(ctx, state);
    if (screen === SCREEN_PAUSED) {
      panel(ctx, FIELD.width / 2 - 220, FIELD.height / 2 - 90, 440, 180);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 40px ${FONT}`;
      ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
      ctx.fillStyle = COLORS.hud;
      ctx.font = `400 16px ${FONT}`;
      ctx.fillText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 30);
    }
  }
  if (muted) {
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(232,244,255,0.6)';
    ctx.font = `700 12px ${MONO}`;
    ctx.fillText('MUTED', FIELD.width - 12, FIELD.height - 12);
  }
  ctx.restore();
}
