export type GameState = 'MENU' | 'PLAYING' | 'GAMEOVER' | 'UPGRADES' | 'PAUSED';

export type WeaponType = 'SINGLE' | 'DOUBLE' | 'TRIPLE' | 'BEAM';

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  targetX: number;
  targetY: number;
  health: number;
  maxHealth: number;
  shield: number; // 0 means no active shield, positive acts as remaining shield frame duration / hits
  shieldMax: number;
  score: number;
  credits: number; // collected during play to spend on permanent upgrades
  multiplier: number;
  comboStreak: number;
  shootCooldown: number;
  weaponType: WeaponType;
  weaponCooldown: number; // current timer for special weapons
}

export type EnemyType = 'BASIC' | 'FAST' | 'SHOOTER' | 'KAMIKAZE' | 'BOSS';

export interface Enemy {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  health: number;
  maxHealth: number;
  scoreValue: number;
  shootCooldown: number;
  angle: number; // for pathing or rotation
  shakeAmount?: number; // visual feedback when hit
}

export interface Bullet {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  isPlayerOwned: boolean;
  damage: number;
  color: string;
}

export type PowerUpType = 'SHIELD' | 'TRIPLE' | 'REPAIR' | 'OVERDRIVE';

export interface PowerUp {
  id: string;
  type: PowerUpType;
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  pulseScale: number;
}

export interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
  color: string;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
  gravity?: number;
}

export interface ScoreRecord {
  name: string;
  score: number;
  maxMultiplier: number;
  bossesKilled: number;
  date: string;
}

export interface PermanentUpgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  level: number;
  maxLevel: number;
  bonusPerLevel: number;
}
