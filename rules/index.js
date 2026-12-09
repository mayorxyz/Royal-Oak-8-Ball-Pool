/**
 * Pool Game Rules Registry & Selector
 */

import * as eightBall from './eightBall.js';
import * as nineBall from './nineBall.js';
import * as tenBall from './tenBall.js';
import * as straightPool from './straightPool.js';
import * as onePocket from './onePocket.js';
import * as bankPool from './bankPool.js';
import * as blackball from './blackball.js';
import * as rotation from './rotation.js';
import * as cutthroat from './cutthroat.js';

export { DEFAULT_CONFIG, createConfig } from './config.js';
export * from './shared.js';
export {
  eightBall,
  nineBall,
  tenBall,
  straightPool,
  onePocket,
  bankPool,
  blackball,
  rotation,
  cutthroat,
};

export const GAMES = {
  eightBall,
  nineBall,
  tenBall,
  straightPool,
  onePocket,
  bankPool,
  blackball,
  rotation,
  cutthroat,
};

const ALIASES = {
  eightball: 'eightBall',
  '8ball': 'eightBall',
  '8-ball': 'eightBall',
  nineball: 'nineBall',
  '9ball': 'nineBall',
  '9-ball': 'nineBall',
  tenball: 'tenBall',
  '10ball': 'tenBall',
  '10-ball': 'tenBall',
  straightpool: 'straightPool',
  '14.1': 'straightPool',
  '141': 'straightPool',
  onepocket: 'onePocket',
  '1pocket': 'onePocket',
  '1-pocket': 'onePocket',
  bankpool: 'bankPool',
  banks: 'bankPool',
  blackball: 'blackball',
  english8ball: 'blackball',
  rotation: 'rotation',
  cutthroat: 'cutthroat',
};

/**
 * Select a game rules module by canonical name or common alias.
 * @param {string} name
 */
export function selectGame(name) {
  if (!name || typeof name !== 'string') {
    throw new Error(`Invalid game name: ${String(name)}`);
  }
  if (GAMES[name]) return GAMES[name];
  const normalized = name.trim().toLowerCase().replace(/[\s_]+/g, '');
  const canonical = ALIASES[normalized] || ALIASES[name.trim().toLowerCase()];
  if (canonical && GAMES[canonical]) {
    return GAMES[canonical];
  }
  throw new Error(`Unknown pool game ruleset: "${name}"`);
}
