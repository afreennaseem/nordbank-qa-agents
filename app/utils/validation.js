const bcryptjs = require('bcryptjs');

function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function validateIBAN(iban) {
  if (!iban) return false;
  const cleaned = iban.toUpperCase().replace(/\s/g, '');

  if (!cleaned.startsWith('DK')) return false;
  if (cleaned.length !== 18) return false;
  if (!cleaned.match(/^DK\d{16}$/)) return false;

  return validateIBANChecksum(cleaned);
}

function validateIBANChecksum(iban) {
  const cleaned = iban.toUpperCase().replace(/\s/g, '');
  if (!cleaned.startsWith('DK')) return false;

  const rearranged = cleaned.substring(4) + cleaned.substring(0, 4);
  let numeric = '';
  for (let i = 0; i < rearranged.length; i++) {
    const char = rearranged[i];
    if (char >= '0' && char <= '9') {
      numeric += char;
    } else {
      numeric += (char.charCodeAt(0) - 55).toString();
    }
  }

  let remainder = 0;
  for (let i = 0; i < numeric.length; i++) {
    remainder = (remainder * 10 + parseInt(numeric[i])) % 97;
  }

  return remainder === 1;
}

function validateAmount(ore, maxOre = null) {
  if (typeof ore !== 'number') return false;
  if (ore <= 0) return false;
  if (ore % 1 !== 0) return false;
  if (ore % 1 !== 0) return false;
  if (maxOre && ore > maxOre) return false;
  return true;
}

function hashPassword(password) {
  return bcryptjs.hashSync(password, 10);
}

function verifyPassword(password, hash) {
  return bcryptjs.compareSync(password, hash);
}

module.exports = {
  validateEmail,
  validateIBAN,
  validateIBANChecksum,
  validateAmount,
  hashPassword,
  verifyPassword
};
