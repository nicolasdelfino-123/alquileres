// Dates for navigation and labels only; monetary calculations always come from the API.
export function rentalPeriod(contract, year, month) {
  const anchor = contract.billing_cycle === 'anniversary' ? Number(contract.start_date.slice(8, 10)) : 1;
  const dateAt = (monthIndex) => new Date(Date.UTC(year, monthIndex, Math.min(anchor, new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()), 12));
  const first = dateAt(month - 1), next = dateAt(month);
  next.setUTCDate(next.getUTCDate() - 1);
  const start = [first.toISOString().slice(0, 10), contract.start_date].sort().at(-1);
  const end = [next.toISOString().slice(0, 10), contract.end_date].sort()[0];
  return start <= end ? { start, end } : null;
}

export function rentalDueDate(contract, year, month) {
  const bounds = rentalPeriod(contract, year, month);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const candidate = `${year}-${String(month).padStart(2,'0')}-${String(Math.min(contract.payment_day||10,last)).padStart(2,'0')}`;
  if(!bounds)return candidate;
  return candidate < bounds.start ? bounds.start : candidate > bounds.end ? bounds.end : candidate;
}
