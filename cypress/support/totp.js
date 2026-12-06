// Génération de codes TOTP (RFC 6238) côté Node, sans dépendance externe.
// Utilisé par la tâche Cypress "totp" : le secret ne transite jamais dans les logs.
//
// Le paramètre attendu dans cypress.env.json est le SECRET base32 (celui de
// l'application d'authentification), pas un code à 6 chiffres.

const crypto = require("crypto");

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function decodeBase32(input) {
  const clean = String(input)
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/=+$/, "");

  if (!clean) {
    throw new Error("Secret TOTP vide.");
  }

  const bytes = [];
  let value = 0;
  let bits = 0;

  for (const char of clean) {
    const index = BASE32_ALPHABET.indexOf(char);
    if (index === -1) {
      throw new Error(`Secret TOTP invalide : caractère "${char}" hors alphabet base32.`);
    }

    value = (value << 5) | index;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

/**
 * @param {string} secret Secret base32
 * @param {{digits?: number, period?: number, algorithm?: string, timestamp?: number}} [options]
 * @returns {string} code TOTP
 */
function generateTotp(secret, options = {}) {
  const { digits = 6, period = 30, algorithm = "sha1", timestamp = Date.now() } = options;

  if (!Number.isInteger(digits) || digits < 6 || digits > 8) {
    throw new Error(`Nombre de chiffres TOTP invalide : ${digits} (attendu 6 à 8).`);
  }

  const counter = BigInt(Math.floor(timestamp / 1000 / period));
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(counter);

  const hmac = crypto.createHmac(algorithm, decodeBase32(secret)).update(message).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 10 ** digits).padStart(digits, "0");
}

module.exports = { generateTotp, decodeBase32 };
