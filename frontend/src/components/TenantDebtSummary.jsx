import { useCallback, useState } from 'react';
import DashboardContractSheet from './DashboardContractSheet';
import { api } from '../lib/api';
import { dateLabel, money, MONTHS } from '../lib/format';
import { deadlineState } from '../lib/deadline';
import useApiData from '../hooks/useApiData';
import { Loading } from './ui';
import { RetryError } from './EntityUI';
import { propertyLabel, today } from './RentalDialogs';

export default function TenantDebtSummary({ personId, contracts, properties }) {
  const [selectedCharge,setSelectedCharge]=useState(null);
  const loader = useCallback((signal) => api(`/persons/${personId}/debts`, { signal }), [personId]);
  const { data, loading, error, reload } = useApiData(loader);
  const currentDay = today();
  const charges = [...(data?.charges || [])].sort((a, b) => a.due_date.localeCompare(b.due_date) || a.id - b.id);
  const overdue = charges.filter((charge) => charge.due_date < currentDay);
  const currencies = Object.keys(data?.balances_by_currency || {}).sort();

  return <section className="rounded-xl border border-slate-200 p-5" aria-label="Saldo del inquilino">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="text-sm font-semibold">Saldo del inquilino</h3>
      {data && !loading && !error && <span className={`rounded-full px-3 py-1 text-xs font-medium ${overdue.length ? 'bg-red-50 text-red-700' : charges.length ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-brand'}`}>
        {overdue.length ? `${overdue.length} ${overdue.length === 1 ? 'cuota vencida' : 'cuotas vencidas'}` : charges.length ? 'Pendiente sin vencer' : 'Sin saldo pendiente registrado'}
      </span>}
    </div>
    {loading ? <Loading label="Consultando saldo…" /> : error ? <div className="mt-4"><RetryError error={error} onRetry={reload} /></div> : data && <>
      {!!currencies.length && <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {currencies.map((currency) => <div key={currency} className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs text-muted">Saldo pendiente · {currency}</p>
          <p className="mt-2 text-xl font-semibold tabular-nums">{money(data.balances_by_currency[currency], currency)}</p>
          <p className={`mt-2 text-xs ${Number(data.overdue_by_currency[currency] || 0) > 0 ? 'text-red-700' : 'text-muted'}`}>
            Vencido: {money(data.overdue_by_currency[currency] || '0', currency)}
          </p>
        </div>)}
      </div>}
      {!!charges.length && <ul className="mt-4 divide-y divide-slate-100">
        {charges.map((charge) => {
          const contract = contracts.find((item) => item.id === charge.contract_id);
          const property = properties.find((item) => item.id === contract?.property_id);
          const deadline = deadlineState({ dueDate: charge.due_date, today: currentDay });
          const late = deadline.days < 0;
          return <li key={charge.id} className="py-4">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <p className="text-sm font-medium">{property ? propertyLabel(property) : `Contrato #${charge.contract_id}`}</p>
                <p className="mt-1 text-xs text-muted">{MONTHS[charge.period_month - 1]} {charge.period_year} · Vencimiento {dateLabel(charge.due_date)}</p>
              </div>
              <p className="text-sm font-semibold tabular-nums">{money(charge.outstanding_balance, charge.currency)} <span className="text-xs font-normal text-muted">{charge.currency}</span></p>
            </div>
            <p className={`mt-2 text-xs ${late ? 'text-red-700' : 'text-muted'}`}>
              {late ? `${Math.abs(deadline.days)} ${deadline.days === -1 ? 'día' : 'días'} de atraso` : deadline.text}
              {Number(charge.paid_amount) > 0 && ` · Pago parcial: ${money(charge.paid_amount, charge.currency)}`}
            </p>
            <button type="button" onClick={()=>setSelectedCharge(charge)} className="mt-2 inline-block text-xs font-semibold text-brand hover:underline">Ver contrato e historial de pagos</button>
          </li>;
        })}
      </ul>}
      <p className="mt-4 text-xs leading-5 text-muted">Incluye mensualidades registradas de todos sus contratos como inquilino. No incluye obligaciones como garante, intereses estimados ni meses sin generar.</p>
    </>}
    {selectedCharge&&<DashboardContractSheet row={{contract_ids:[selectedCharge.contract_id],period_year:selectedCharge.period_year,period_month:selectedCharge.period_month}} field="property" filters={{year:selectedCharge.period_year,month:selectedCharge.period_month,currency:selectedCharge.currency}} initialTab="history" onClose={()=>{setSelectedCharge(null);reload();}} onChanged={reload}/>}
  </section>;
}
