export function formatMoneyInput(value) {
  const raw = String(value ?? '');
  if (!raw) return '';
  const [integer, fraction] = raw.split('.');
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return fraction === undefined ? grouped : `${grouped},${fraction}`;
}

export function parseMoneyInput(value) {
  const cleaned = value.replace(/[^\d,]/g, '');
  const comma = cleaned.indexOf(',');
  if (comma < 0) return cleaned;
  return `${cleaned.slice(0, comma)}.${cleaned.slice(comma + 1).replace(/,/g, '').slice(0, 2)}`;
}
