// NEON VOID — the whole game state and its rules: the ship, the bullets, the
// enemy waves, the power-ups, the combo multiplier and the score. Pure logic:
// it knows nothing about the canvas, so the screenshot scenes can drive it
// forward step by step and a real player drives it frame by frame.
import { BULLET, COMBO, ENEMY, ENEMY_BULLET, FIELD, PLAYER, POWERUP, STAR_COUNT, WAVE } from './config.js';
import { makeRandom } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_KILL = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_POWERUP = 16;
export const EVENT_SHOT = 32;

export const KIND_DRIFTER = 'drifter';
export const KIND_WEAVER = 'weaver';
export const KIND_BULWARK = 'bulwark';
export const KIND_STINGER = 'stinger';

const WAVE_TABLE = [
  [KIND_DRIFTER, KIND_DRIFTER, KIND_WEAVER],
  [KIND_DRIFTER, KIND_WEAVER, KIND_WEAVER, KIND_STINGER],
  [KIND_WEAVER, KIND_STINGER, KIND_BULWARK, KIND_DRIFTER],
  [KIND_BULWARK, KIND_STINGER, KIND_WEAVER, KIND_BULWARK],
];

function makeStars(random) {
  const stars = [];
  for (let index = 0; index < STAR_COUNT; index += 1) {
    stars.push({
      x: random.range(0, FIELD.width),
      y: random.range(0, FIELD.height),
      speed: random.range(18, 90),
      size: random.range(1, 2.6),
      twinkle: random.range(0, Math.PI * 2),
    });
  }
  return stars;
}

export function createWorld(seed) {
  const random = makeRandom(seed);
  const world = {
    state: null,
    random,
    reset() {
      world.state = {
        score: 0,
        best: 0,
        lives: PLAYER.startLives,
        wave: 1,
        combo: 0,
        multiplier: 1,
        comboTimer: 0,
        kills: 0,
        time: 0,
        banner: 'WAVE 1',
        bannerTimer: WAVE.bannerSeconds,
        spawnTimer: 0.6,
        spawnQueue: [],
        spawnIndex: 0,
        fireTimer: 0,
        shake: 0,
        flash: 0,
        over: false,
        attract: true,
        player: {
          x: FIELD.width / 2 - PLAYER.width / 2,
          y: FIELD.height - 110,
          width: PLAYER.width,
          height: PLAYER.height,
          radius: PLAYER.radius,
          invulnerable: 0,
          shieldTimer: 0,
          spreadTimer: 0,
          rapidTimer: 0,
          alive: true,
        },
        bullets: [],
        enemyBullets: [],
        enemies: [],
        powerups: [],
        particles: [],
        popups: [],
        stars: makeStars(random),
      };
      world.buildWave(1);
    },
    /** The spawn list for a wave: a shuffled mix that grows and toughens with the wave number. */
    buildWave(wave) {
      const state = world.state;
      const count = WAVE.baseCount + WAVE.perWave * (wave - 1);
      const kinds = [];
      for (let index = 0; index < count; index += 1) {
        const table = WAVE_TABLE[Math.min(wave - 1, WAVE_TABLE.length - 1)];
        kinds.push(table[index % table.length]);
      }
      for (let index = kinds.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(random.next() * (index + 1));
        [kinds[index], kinds[swap]] = [kinds[swap], kinds[index]];
      }
      state.spawnQueue = kinds;
      state.spawnIndex = 0;
      state.banner = `WAVE ${wave}`;
      state.bannerTimer = WAVE.bannerSeconds;
    },
    spawnEnemy(kind) {
      const state = world.state;
      const def = ENEMY[kind];
      const speedBoost = 1 + WAVE.speedGrowth * (state.wave - 1);
      const enemy = {
        kind,
        x: random.range(30, FIELD.width - 60),
        y: -40,
        radius: def.radius,
        speed: def.speed * speedBoost,
        hp: def.hp,
        score: def.score,
        color: def.color,
        phase: random.range(0, Math.PI * 2),
        dive: kind === KIND_STINGER,
        fireTimer: random.range(1.2, 2.6),
        t: 0,
      };
      state.enemies.push(enemy);
    },
    fireBullets() {
      const state = world.state;
      const player = state.player;
      const cx = player.x + player.width / 2;
      const top = player.y - 6;
      const shots = state.spreadTimer > 0 ? [-0.22, 0, 0.22] : [0];
      for (const angle of shots) {
        state.bullets.push({
          x: cx - BULLET.width / 2,
          y: top,
          vx: Math.sin(angle) * BULLET.speed,
          vy: -Math.cos(angle) * BULLET.speed,
          width: BULLET.width,
          height: BULLET.height,
        });
      }
    },
    burst(x, y, color, count, speed) {
      const state = world.state;
      for (let index = 0; index < count; index += 1) {
        const angle = random.range(0, Math.PI * 2);
        const velocity = random.range(speed * 0.3, speed);
        state.particles.push({
          x,
          y,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          life: random.range(0.35, 0.8),
          maxLife: 0.8,
          size: random.range(2, 5),
          color,
        });
      }
    },
    addPopup(x, y, text, color) {
      world.state.popups.push({ x, y, text, color, life: 1 });
    },
    dropPowerup(x, y) {
      const state = world.state;
      const roll = random.next();
      let kind = 'spread';
      if (roll < 0.3) kind = 'spread';
      else if (roll < 0.55) kind = 'rapid';
      else if (roll < 0.85) kind = 'shield';
      else kind = 'life';
      state.powerups.push({ x, y, kind, vy: 70, radius: 14, t: 0 });
    },
    killEnemy(index) {
      const state = world.state;
      const enemy = state.enemies[index];
      state.enemies.splice(index, 1);
      state.kills += 1;
      state.combo += 1;
      state.comboTimer = COMBO.windowSeconds;
      state.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(state.combo / 4));
      const gained = enemy.score * state.multiplier;
      state.score += gained;
      state.best = Math.max(state.best, state.score);
      const cx = enemy.x + enemy.radius;
      const cy = enemy.y + enemy.radius;
      world.burst(cx, cy, enemy.color, 18, 240);
      world.addPopup(cx, cy - 10, `+${gained}`, enemy.color);
      if (state.multiplier > 1) world.addPopup(cx, cy + 12, `x${state.multiplier}`, '#ffe14d');
      if (random.next() < 0.12) world.dropPowerup(cx, cy);
      world.state.shake = Math.max(world.state.shake, 4);
      return EVENT_KILL;
    },
    damagePlayer() {
      const state = world.state;
      const player = state.player;
      if (player.invulnerable > 0 || state.over) return EVENT_NONE;
      if (player.shieldTimer > 0) {
        player.shieldTimer = 0;
        player.invulnerable = 1.2;
        world.burst(player.x + player.width / 2, player.y, '#7dff6a', 22, 260);
        return EVENT_HIT;
      }
      state.lives -= 1;
      state.combo = 0;
      state.multiplier = 1;
      state.comboTimer = 0;
      player.invulnerable = 2;
      player.spreadTimer = 0;
      player.rapidTimer = 0;
      world.burst(player.x + player.width / 2, player.y + player.height / 2, '#ff4d6d', 30, 320);
      world.state.shake = 12;
      world.state.flash = 0.25;
      if (state.lives <= 0) {
        state.over = true;
        player.alive = false;
        return EVENT_OVER;
      }
      return EVENT_HIT;
    },
    applyPowerup(kind) {
      const state = world.state;
      const player = state.player;
      if (kind === 'life') {
        state.lives = Math.min(PLAYER.maxLives, state.lives + 1);
        world.addPopup(player.x + player.width / 2, player.y - 20, '+1 LIFE', POWERUP.life.color);
      } else if (kind === 'spread') {
        player.spreadTimer = POWERUP.spread.seconds;
        world.addPopup(player.x + player.width / 2, player.y - 20, 'SPREAD SHOT', POWERUP.spread.color);
      } else if (kind === 'rapid') {
        player.rapidTimer = POWERUP.rapid.seconds;
        world.addPopup(player.x + player.width / 2, player.y - 20, 'RAPID FIRE', POWERUP.rapid.color);
      } else {
        player.shieldTimer = POWERUP.shield.seconds;
        world.addPopup(player.x + player.width / 2, player.y - 20, 'SHIELD UP', POWERUP.shield.color);
      }
      state.score += 50;
      return EVENT_POWERUP;
    },
    /** Advance the world one fixed step. `move` is -1/0/1 on x, `mouse` a target point or null, `firing` a boolean. Returns an event bitmask. */
    step(dt, move, mouse, firing) {
      const state = world.state;
      let events = EVENT_NONE;
      state.time += dt;
      if (state.bannerTimer > 0) state.bannerTimer -= dt;
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
      if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
      if (state.comboTimer > 0) {
        state.comboTimer -= dt;
        if (state.comboTimer <= 0) {
          state.combo = 0;
          state.multiplier = 1;
        }
      }
      for (const star of state.stars) {
        star.y += star.speed * dt;
        star.twinkle += dt * 3;
        if (star.y > FIELD.height) {
          star.y = -2;
          star.x = random.range(0, FIELD.width);
        }
      }
      for (let index = state.particles.length - 1; index >= 0; index -= 1) {
        const particle = state.particles[index];
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.life -= dt;
        if (particle.life <= 0) state.particles.splice(index, 1);
      }
      for (let index = state.popups.length - 1; index >= 0; index -= 1) {
        const popup = state.popups[index];
        popup.y -= 34 * dt;
        popup.life -= dt * 0.9;
        if (popup.life <= 0) state.popups.splice(index, 1);
      }

      const player = state.player;
      if (player.alive && !state.over) {
        if (mouse) {
          const targetX = mouse.x - player.width / 2;
          const dx = targetX - player.x;
          player.x += Math.max(-PLAYER.speed * dt, Math.min(PLAYER.speed * dt, dx));
          const targetY = Math.min(FIELD.height - 60, Math.max(FIELD.height * 0.45, mouse.y - player.height / 2));
          const dy = targetY - player.y;
          player.y += Math.max(-PLAYER.speed * dt, Math.min(PLAYER.speed * dt, dy));
        } else {
          player.x += move.x * PLAYER.speed * dt;
          player.y += move.y * PLAYER.speed * 0.7 * dt;
        }
        player.x = Math.max(0, Math.min(FIELD.width - player.width, player.x));
        player.y = Math.max(FIELD.height * 0.45, Math.min(FIELD.height - player.height - 8, player.y));
        if (player.invulnerable > 0) player.invulnerable -= dt;
        if (player.shieldTimer > 0) player.shieldTimer -= dt;
        if (player.spreadTimer > 0) player.spreadTimer -= dt;
        if (player.rapidTimer > 0) player.rapidTimer -= dt;
        state.fireTimer -= dt;
        if (firing && state.fireTimer <= 0) {
          world.fireBullets();
          state.fireTimer = player.rapidTimer > 0 ? PLAYER.rapidFireInterval : PLAYER.fireInterval;
          events |= 32; // EVENT_SHOT: the caller plays the sound.
        }
      }

      // Spawn the wave's queue, then start the next wave once the field is clear.
      if (state.spawnIndex < state.spawnQueue.length) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          world.spawnEnemy(state.spawnQueue[state.spawnIndex]);
          state.spawnIndex += 1;
          state.spawnTimer = WAVE.spawnInterval;
        }
      } else if (state.enemies.length === 0 && !state.over) {
        state.wave += 1;
        world.buildWave(state.wave);
        events |= EVENT_WAVE;
      }

      for (let index = state.bullets.length - 1; index >= 0; index -= 1) {
        const bullet = state.bullets[index];
        bullet.x += bullet.vx * dt;
        bullet.y += bullet.vy * dt;
        if (bullet.y < -20 || bullet.x < -20 || bullet.x > FIELD.width + 20) state.bullets.splice(index, 1);
      }
      for (let index = state.enemyBullets.length - 1; index >= 0; index -= 1) {
        const bullet = state.enemyBullets[index];
        bullet.y += ENEMY_BULLET.speed * dt;
        if (bullet.y > FIELD.height + 20) state.enemyBullets.splice(index, 1);
      }

      for (let index = state.enemies.length - 1; index >= 0; index -= 1) {
        const enemy = state.enemies[index];
        enemy.t += dt;
        enemy.y += enemy.speed * dt;
        if (enemy.kind === KIND_WEAVER) enemy.x += Math.sin(enemy.t * 4 + enemy.phase) * 140 * dt;
        if (enemy.kind === KIND_STINGER && enemy.dive && enemy.y > FIELD.height * 0.3) {
          const dx = player.x + player.width / 2 - (enemy.x + enemy.radius);
          enemy.x += Math.max(-260 * dt, Math.min(260 * dt, dx));
        }
        if (enemy.kind === KIND_BULWARK) {
          enemy.fireTimer -= dt;
          if (enemy.fireTimer <= 0 && enemy.y > 0 && enemy.y < FIELD.height * 0.6) {
            enemy.fireTimer = random.range(1.6, 2.4);
            state.enemyBullets.push({
              x: enemy.x + enemy.radius - ENEMY_BULLET.width / 2,
              y: enemy.y + enemy.radius * 2,
              width: ENEMY_BULLET.width,
              height: ENEMY_BULLET.height,
            });
          }
        }
        if (enemy.y > FIELD.height + 60) state.enemies.splice(index, 1);
      }
      for (let index = state.powerups.length - 1; index >= 0; index -= 1) {
        const powerup = state.powerups[index];
        powerup.y += powerup.vy * dt;
        powerup.t += dt;
        if (powerup.y > FIELD.height + 20) state.powerups.splice(index, 1);
      }

      // Bullets vs enemies.
      for (let b = state.bullets.length - 1; b >= 0; b -= 1) {
        const bullet = state.bullets[b];
        let consumed = false;
        for (let e = state.enemies.length - 1; e >= 0; e -= 1) {
          const enemy = state.enemies[e];
          const dx = bullet.x + bullet.width / 2 - (enemy.x + enemy.radius);
          const dy = bullet.y + bullet.height / 2 - (enemy.y + enemy.radius);
          if (dx * dx + dy * dy < (enemy.radius + 6) * (enemy.radius + 6)) {
            state.bullets.splice(b, 1);
            consumed = true;
            enemy.hp -= 1;
            world.burst(bullet.x, bullet.y, '#ffffff', 4, 120);
            if (enemy.hp <= 0) events |= world.killEnemy(e);
            break;
          }
        }
        if (consumed) continue;
      }

      // Enemies and their bullets vs the player (never in attract mode).
      if (player.alive && !state.over && !state.attract) {
        const pcx = player.x + player.width / 2;
        const pcy = player.y + player.height / 2;
        for (let e = state.enemies.length - 1; e >= 0; e -= 1) {
          const enemy = state.enemies[e];
          const dx = pcx - (enemy.x + enemy.radius);
          const dy = pcy - (enemy.y + enemy.radius);
          if (dx * dx + dy * dy < (enemy.radius + player.radius - 4) * (enemy.radius + player.radius - 4)) {
            events |= world.killEnemy(e);
            events |= world.damagePlayer();
          }
        }
        for (let b = state.enemyBullets.length - 1; b >= 0; b -= 1) {
          const bullet = state.enemyBullets[b];
          const dx = bullet.x + bullet.width / 2 - pcx;
          const dy = bullet.y + bullet.height / 2 - pcy;
          if (dx * dx + dy * dy < (player.radius + 4) * (player.radius + 4)) {
            state.enemyBullets.splice(b, 1);
            events |= world.damagePlayer();
          }
        }
        for (let p = state.powerups.length - 1; p >= 0; p -= 1) {
          const powerup = state.powerups[p];
          const dx = powerup.x - pcx;
          const dy = powerup.y - pcy;
          if (dx * dx + dy * dy < (powerup.radius + player.radius) * (powerup.radius + player.radius)) {
            state.powerups.splice(p, 1);
            events |= world.applyPowerup(powerup.kind);
          }
        }
      }
      return events;
    },
  };
  world.reset();
  return world;
}
