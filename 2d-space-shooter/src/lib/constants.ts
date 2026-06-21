import { PermanentUpgrade, ScoreRecord } from '../types';

export const INITIAL_UPGRADES: PermanentUpgrade[] = [
  {
    id: 'health',
    name: 'Reinforced Hull',
    description: 'Increases maximum life capacity +1 HP per level.',
    cost: 50,
    level: 0,
    maxLevel: 5,
    bonusPerLevel: 1,
  },
  {
    id: 'firerate',
    name: 'Rapid Reloader',
    description: 'Speeds up main laser recharge rate (-10% cooldown).',
    cost: 75,
    level: 0,
    maxLevel: 5,
    bonusPerLevel: 0.1,
  },
  {
    id: 'damage',
    name: 'Supercharged Cores',
    description: 'Boosts weapon output directly (+20% damage).',
    cost: 100,
    level: 0,
    maxLevel: 5,
    bonusPerLevel: 0.20,
  },
  {
    id: 'magnet',
    name: 'Energy Harvester',
    description: 'Attracts dropped materials and power-ups from afar.',
    cost: 60,
    level: 0,
    maxLevel: 5,
    bonusPerLevel: 40, // pixels magnet range increase
  },
];

export const DEFAULT_HIGH_SCORES: ScoreRecord[] = [
  { name: 'X-WING_99', score: 12500, maxMultiplier: 5, bossesKilled: 3, date: '2026-06-19' },
  { name: 'STAR_DUSTER', score: 8200, maxMultiplier: 4, bossesKilled: 2, date: '2026-06-20' },
  { name: 'NEON_RIDER', score: 4500, maxMultiplier: 3, bossesKilled: 1, date: '2026-06-21' },
];

export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 800;
