// Shared difficulty settings for every game mode.
// No level makes random mistakes. Levels differ only in how many shots they simulate.
export const SKILL = {
  easy: { angle: 0, power: 0, blunder: 0, choices: 1, tries: 2 },
  medium: { angle: 0, power: 0, blunder: 0, choices: 1, tries: 4 },
  hard: { angle: 0, power: 0, blunder: 0, choices: 1, tries: 6 },
  pro: { angle: 0, power: 0, blunder: 0, choices: 1, tries: 10 },
};

/** Bell-curve randomness (has no effect while the values above are 0). */
export function humanNoise(): number {
  const u = 1 - Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}