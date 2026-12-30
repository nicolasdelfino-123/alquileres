import { useCallback, useState } from 'react';
import { OwnerSettlementsDialog } from '../pages/RentalWorkspace';
import { api } from '../lib/api';
import { dateLabel, money, MONTHS } from '../lib/format';
import useApiData from '../hooks/useApiData';
import { Loading } from './ui';
import { RetryError } from './EntityUI';
import { propertyLabel } from './RentalDialogs';

export default function OwnerBalanceSummary({ personId, properties }) {
  const [showSettlements, setShowSettlements] = useState(false);
  const loader = useCallback((signal) => api(`/persons/${personId}/settlements`, { signal }), [personId]);
  const { data, loading, error, reload } = useApiData(loader);
  const unsettled = data?.collected_unsettled_by_currency || {};
  const summaries = [...new Set([...Object.keys(data?.summary_by_currency || {}), ...Object.keys(unsettled)])]
    .sort().map(currency => [currency, { net: '0', transferred: '0', pending: '0', ...data?.summary_by_currency?.[currency], unsettled: unsettled[currency] || '0' }]);
  const hasUnsettled = Object.values(unsettled).some(value => Number(value) > 0);
  const pending = (data?.settlements || []).filter((row) => !row.cancelled_at && Number(row.outstanding_balance) > 0)
    .sort((a, b) => a.settlement_date.localeCompare(b.settlement_date) || a.id - b.id);

  return <section className="rounded-xl border border-slate-200 p-5" aria-label="Dinero del propietario">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="text-sm font-semibold">Dinero del propietario</h3>
      {data && !loading && !error && <span className={`rounded-full px-3 py-1 text-xs font-medium ${pending.length ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-muted'}`}>
        {pending.length ? 'Pendiente de entregar' : hasUnsettled ? 'Cobros por liquidar' : summaries.length ? 'Sin saldo pendiente' : 'Sin movimientos registrados'}
      </span>}
    </div>
    {loading ? <Loading label="Consultando liquidaciones…" /> : error ? <div className="mt-4"><RetryError error={error} onRetry={reload} /></div> : data && <>
      <div className="mt-4 space-y-3">
        {summaries.map(([currency, amounts]) => <div key={currency} className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-semibold text-muted">{currency} · Resumen del propietario</p>
          <dl className="mt-3 grid gap-4 sm:grid-cols-2">
            {[['Cobrado pendiente de liquidar (bruto)', 'unsettled'], ['Neto liquidado', 'net'], ['Transferido', 'transferred'], ['Falta entregar de lo liquidado', 'pending']].map(([label, key]) => <div key={key}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className={`mt-1 text-lg font-semibold tabular-nums ${key === 'pending' && Number(amounts.pending) > 0 ? 'text-amber-800' : ''}`}>{money(amounts[key], currency)}</dd>
            </div>)}
          </dl>
        </div>)}
      </div>
      {!!pending.length && <div className="mt-4">
        <h4 className="text-xs font-semibold text-muted">Liquidaciones con saldo pendiente</h4>
        <ul className="mt-2 divide-y divide-slate-100">
          {pending.map((row) => <li key={row.id} className="py-3">
            <div className="flex flex-wrap justify-between gap-2">
              <p className="text-sm font-medium">{propertyLabel(properties.find((property) => property.id === row.property_id))}</p>
              <p className="text-sm font-semibold">{money(row.outstanding_balance, row.currency)} <span className="text-xs font-normal text-muted">{row.currency}</span></p>
            </div>
            <p className="mt-1 text-xs text-muted">{MONTHS[row.period_month - 1]} {row.period_year} · Liquidación #{row.id} · {dateLabel(row.settlement_date)}</p>
            {Number(row.transferred_amount) > 0 && <p className="mt-1 text-xs text-muted">Transferencia parcial: {money(row.transferred_amount, row.currency)}</p>}
          </li>)}
        </ul>
      </div>}
      <p className="mt-4 text-xs leading-5 text-muted">“Cobrado pendiente de liquidar” es su parte de los cobros que todavía no se liquidaron: falta descontar honorarios y gastos. “Falta entregar” es dinero ya liquidado, con esos descuentos hechos, que todavía no se transfirió. Las operaciones anuladas no se suman.</p>
      <button type="button" onClick={()=>setShowSettlements(true)} className="mt-3 inline-block text-xs font-semibold text-brand hover:underline">Ver liquidaciones y transferencias</button>
      {showSettlements&&<OwnerSettlementsDialog ownerId={personId} onClose={()=>{setShowSettlements(false);reload();}}/>}
    </>}
  </section>;
}
