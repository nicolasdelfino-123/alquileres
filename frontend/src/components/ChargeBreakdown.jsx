import { money } from '../lib/format';

// Display recorded lines separately: other_charges already includes services.
export default function ChargeBreakdown({ charge, currency, rentAmount, services = [], otherCharges = '0', discounts = '0', totalAmount }) {
  const lines = charge?.utility_lines || services;
  const unit = charge?.currency || currency;
  const number = value => value === null || value === undefined || String(value).trim() === '' ? NaN : Number(String(value).replace(',', '.'));
  const serviceTotal = lines.reduce((sum, line) => sum + number(line.amount), 0);
  const rent = number(charge ? charge.rent_amount : rentAmount);
  const extras = number((charge ? charge.other_charges : otherCharges) || '0') - (charge ? serviceTotal : 0);
  const reduction = number((charge ? charge.discounts : discounts) || '0');
  const total = charge ? number(charge.total_amount) : totalAmount !== undefined ? number(totalAmount) : rent + serviceTotal + extras - reduction;
  const amount = value => Number.isFinite(value) ? money(value, unit) : 'Por calcular';
  return <section aria-label="Detalle del importe a cobrar" className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
    <h3 className="mb-3 text-sm font-semibold">Qué se le cobra al inquilino</h3>
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between gap-3"><dt>Alquiler</dt><dd className="shrink-0">{amount(rent)}</dd></div>
      {lines.map((line,index) => <div key={line.id || index} className="flex justify-between gap-3"><dt>{line.description}</dt><dd className="shrink-0">{amount(number(line.amount))}</dd></div>)}
      {extras !== 0 && <div className="flex justify-between gap-3"><dt>Otros cargos adicionales</dt><dd className="shrink-0">{amount(extras)}</dd></div>}
      {reduction !== 0 && <div className="flex justify-between gap-3"><dt>Descuentos</dt><dd className="shrink-0">− {amount(reduction)}</dd></div>}
      <div className="flex justify-between gap-3 border-t border-emerald-200 pt-3 font-semibold text-brand"><dt>Total a cobrar</dt><dd className="shrink-0">{amount(total)}</dd></div>
    </dl>
  </section>;
}
