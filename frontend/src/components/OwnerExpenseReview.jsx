import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { dateLabel, money } from '../lib/format';
import { SERVICES } from '../lib/utilityServices';
import useApiData from '../hooks/useApiData';
import { Loading } from './ui';
import { RetryError } from './EntityUI';

export default function OwnerExpenseReview({ properties, contracts, period, currency }) {
  const loader = useCallback(async signal => { const [expenses, loadedContracts] = await Promise.all([api('/expenses', { signal }), contracts ? Promise.resolve(contracts) : api('/contracts', { signal })]); return { expenses, contracts: loadedContracts }; }, [contracts]);
  const { data, loading, error, reload } = useApiData(loader);
  const ids = new Set(properties.map(property => property.id));
  const rules = properties.flatMap(property => (property.utility_rules || []).filter(rule => rule.payer === 'owner' && rule.management === 'pay_deduct').map(rule => ({ rule, property, source: 'Propiedad' })));
  for (const contract of contracts || data?.contracts || []) {
    const property = properties.find(item => item.id === contract.property_id);
    if (property) for (const rule of contract.utility_rules || []) if (rule.payer === 'owner' && rule.management === 'pay_deduct') rules.push({ rule, property, source: 'Contrato' });
  }
  const expenses = (data?.expenses || []).filter(expense => expense.responsible_party === 'owner' && ids.has(expense.property_id) && (!period || expense.expense_date?.startsWith(period)) && (!currency || expense.currency === currency)).sort((a,b) => b.expense_date.localeCompare(a.expense_date));
  const label = property => `${property.address}${property.unit ? ` · ${property.unit}` : ''}`;
  return <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/40 p-4" aria-label="Gastos del propietario para revisar">
    <h3 className="text-sm font-semibold">Gastos del propietario para revisar</h3>
    <p className="text-xs leading-5 text-muted">Las indicaciones son importes de referencia, no pagos. Los gastos registrados no se vinculan a una liquidación: revisá si ya se descontaron antes de volver a hacerlo.</p>
    {!!rules.length && <div><h4 className="text-xs font-semibold">Servicios configurados para descontar</h4><ul className="mt-2 space-y-2">{rules.map(({rule,property,source}, index) => <li key={`${source}-${property.id}-${rule.service}-${index}`} className="rounded-lg bg-white p-3 text-xs"><p className="font-semibold">{rule.name || SERVICES[rule.service] || 'Servicio'} · {label(property)}</p><p className="mt-1 text-muted">{source} · {rule.reference_amount != null && rule.reference_amount !== '' ? `Referencia: ${money(rule.reference_amount, 'ARS')}` : 'Importe sin definir'}{rule.notes ? ` · ${rule.notes}` : ''}</p></li>)}</ul></div>}
    <div><h4 className="text-xs font-semibold">Gastos registrados a cargo del propietario{period ? ' · período seleccionado' : ''}</h4>{loading ? <Loading label="Consultando gastos…"/> : error ? <RetryError error={error} onRetry={reload}/> : expenses.length ? <ul className="mt-2 space-y-2">{expenses.map(expense => <li key={expense.id} className="rounded-lg bg-white p-3 text-xs"><div className="flex flex-wrap justify-between gap-2"><span className="font-semibold">{expense.description || expense.category} · {label(properties.find(property => property.id === expense.property_id))}</span><span className="font-semibold">{money(expense.amount, expense.currency)} {expense.currency}</span></div><p className="mt-1 text-muted">{dateLabel(expense.expense_date)} · Estado de descuento sin seguimiento</p></li>)}</ul> : <p className="mt-2 text-xs text-muted">No hay gastos registrados para esta selección.</p>}</div>
    <Link to={period ? `/gastos?period=${period}${currency ? `&currency=${currency}` : ''}` : '/gastos'} className="inline-block text-xs font-semibold text-brand underline underline-offset-2">Ir a gastos</Link>
  </section>;
}
