import { rentalPeriod } from './rentalPeriod.js';
import { dateLabel } from './format.js';

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function shiftDay(value, days) {
  const date = new Date(`${value}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function adjustmentRuleHelp(values) {
  const options = [
    { value: '', label: 'Decidir cómo cobrarlo al registrar cada aumento', detail: 'La app pedirá elegir cómo cobrar el período antes de confirmar cada aumento.' },
    { value: 'prorate', label: 'Precio anterior hasta el aumento; precio nuevo desde ese día', detail: 'Hasta el día anterior al aumento, precio anterior; desde el aumento, precio nuevo. Se calcula por días reales.' },
    { value: 'whole_period', label: 'Precio nuevo desde el primer día de ese mes de alquiler', detail: 'Se cobra el precio nuevo por todo el período, incluidos los días anteriores al aumento.' },
    { value: 'next_period', label: 'Precio anterior todo ese mes; precio nuevo desde el siguiente', detail: 'El período en curso conserva el precio anterior.' },
  ];
  let missing;
  if (!validDate(values.start_date) || !validDate(values.end_date) || values.end_date <= values.start_date) missing = 'Completá las fechas de inicio y fin para ver las fechas de este contrato.';
  else if (!validDate(values.next_adjustment_date)) missing = 'Completá Próximo aumento para ver las fechas de este contrato.';
  else if (values.next_adjustment_date <= values.start_date || values.next_adjustment_date > values.end_date) missing = 'El próximo aumento debe ser posterior al inicio y estar dentro del contrato.';
  if (missing) return options.map(option => ({ ...option, help: missing }));
  const increase = values.next_adjustment_date;
  const previous = new Date(`${increase.slice(0, 7)}-01T12:00:00Z`);
  previous.setUTCMonth(previous.getUTCMonth() - 1);
  const period = [rentalPeriod(values, Number(increase.slice(0, 4)), Number(increase.slice(5, 7))), rentalPeriod(values, previous.getUTCFullYear(), previous.getUTCMonth() + 1)]
    .find(period => period && period.start <= increase && increase <= period.end);
  if (!period) return options;
  const bounds = `${dateLabel(period.start)} al ${dateLabel(period.end)}`;
  const next = shiftDay(period.end, 1);
  const explanations = {
    '': `Al preparar el aumento del ${dateLabel(increase)}, elegirás cómo cobrar el período del ${bounds}.`,
    prorate: increase === period.start ? `Del ${bounds}, todo al precio nuevo: el aumento coincide con el inicio del período.` : `Del ${dateLabel(period.start)} al ${dateLabel(shiftDay(increase, -1))}, precio anterior. Del ${dateLabel(increase)} al ${dateLabel(period.end)}, precio nuevo.`,
    whole_period: `Del ${bounds}, todo al precio nuevo.`,
    next_period: `Del ${bounds}, precio anterior. ${next <= values.end_date ? `El precio nuevo empieza el ${dateLabel(next)}.` : 'No queda otro período dentro de este contrato.'}`,
  };
  return options.map(option => ({ ...option, help: explanations[option.value] }));
}
