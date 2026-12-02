// NEON VOID — tuning constants for the arcade space shooter.
// Every number lives here so the whole game's feel can be retuned in one place.
export const FIELD = { width: 960, height: 720 };
export const STEP = 1 / 60;
export const PLAYER = {
  width: 34,
  height: 30,
  speed: 420,
  fireInterval: 0.16,
  rapidFireInterval: 0.08,
  radius: 14,
  startLives: 3,
  maxLives: 5,
};
export const BULLET = { width: 4, height: 14, speed: 640 };
export const ENEMY_BULLET = { width: 6, height: 12, speed: 300 };
// Enemy kinds: shape, speed, health, score value and behaviour.
export const ENEMY = {
  drifter: { radius: 18, speed: 90, hp: 1, score: 100, color: '#ff5fa2' },
  weaver: { radius: 15, speed: 170, hp: 1, score: 150, color: '#ffb02e' },
  bulwark: { radius: 30, speed: 48, hp: 3, score: 300, color: '#b06bff' },
  stinger: { radius: 13, speed: 230, hp: 1, score: 200, color: '#3ef2c8' },
};
export const POWERUP = {
  spread: { color: '#3ec5ff', label: 'S', seconds: 12 },
  rapid: { color: '#ffe14d', label: 'R', seconds: 10 },
  shield: { color: '#7dff6a', label: 'H', seconds: 14 },
  life: { color: '#ff6b81', label: '+', seconds: 0 },
};
export const WAVE = {
  baseCount: 6,
  perWave: 3,
  spawnInterval: 0.9,
  speedGrowth: 0.07,
  bannerSeconds: 1.8,
};
export const COMBO = { windowSeconds: 3, maxMultiplier: 8 };
export const STAR_COUNT = 110;
export const COLORS = {
  background: '#05060f',
  grid: '#12162e',
  hud: '#e8f4ff',
  accent: '#3ec5ff',
  danger: '#ff4d6d',
};
