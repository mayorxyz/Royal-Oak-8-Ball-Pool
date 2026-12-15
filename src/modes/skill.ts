import { BOT_CONFIG } from '../ai/botEngine';

// Canonical bot difficulty tuning now lives in src/ai/botEngine.ts (BOT_CONFIG.tiers).
export const SKILL = {
  easy: {
    angle: BOT_CONFIG.tiers.easy.aimJitterRad,
    power: BOT_CONFIG.tiers.easy.powerJitter,
    blunder: 0,
    choices: 1,
    tries: BOT_CONFIG.tiers.easy.physicsTries,
  },
  medium: {
    angle: BOT_CONFIG.tiers.medium.aimJitterRad,
    power: BOT_CONFIG.tiers.medium.powerJitter,
    blunder: 0,
    choices: 1,
    tries: BOT_CONFIG.tiers.medium.physicsTries,
  },
  hard: {
    angle: BOT_CONFIG.tiers.hard.aimJitterRad,
    power: BOT_CONFIG.tiers.hard.powerJitter,
    blunder: 0,
    choices: 1,
    tries: BOT_CONFIG.tiers.hard.physicsTries,
  },
  pro: {
    angle: BOT_CONFIG.tiers.pro.aimJitterRad,
    power: BOT_CONFIG.tiers.pro.powerJitter,
    blunder: 0,
    choices: 1,
    tries: BOT_CONFIG.tiers.pro.physicsTries,
  },
};

export function humanNoise(): number {
  const u = 1 - Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}