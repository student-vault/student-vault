const crypto = require('crypto');

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%^&*-_=+';

/**
 * Generates a random, human-typeable strong password.
 * Avoids ambiguous characters (0/O, 1/l/I) for easier manual entry.
 */
function generatePassword(length = 14) {
  const all = UPPER + LOWER + DIGITS + SYMBOLS;
  const pools = [UPPER, LOWER, DIGITS, SYMBOLS];

  const pick = (pool) => pool[crypto.randomInt(0, pool.length)];

  const chars = pools.map(pick); // guarantee at least one of each category
  for (let i = chars.length; i < length; i++) {
    chars.push(pick(all));
  }

  // Fisher-Yates shuffle using crypto-secure randomness
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

module.exports = { generatePassword };
