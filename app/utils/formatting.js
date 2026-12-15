function formatCurrency(ore) {
  if (typeof ore !== 'number' || ore < 0) return '0,00 kr.';
  const kr = Math.floor(ore / 100);
  const øre = ore % 100;
  return `${kr.toLocaleString('da-DK')},${øre.toString().padStart(2, '0')} kr.`;
}

function parseCurrencyInput(str) {
  if (!str) return null;
  const normalized = str.replace(/\./g, '').replace(',', '.');
  const num = parseFloat(normalized);
  if (isNaN(num)) return null;
  return Math.round(num * 100);
}

function toDanishDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleDateString('da-DK');
}

function toDanishDateTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleString('da-DK');
}

function maskIBAN(iban) {
  if (!iban || iban.length < 8) return iban;
  return iban.substring(0, 4) + '*'.repeat(iban.length - 8) + iban.substring(iban.length - 4);
}

module.exports = {
  formatCurrency,
  parseCurrencyInput,
  toDanishDate,
  toDanishDateTime,
  maskIBAN
};
