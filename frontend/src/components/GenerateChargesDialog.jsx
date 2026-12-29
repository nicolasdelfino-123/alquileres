import ChargeServiceInfo from './ChargeServiceInfo';
import { useCallback, useState } from 'react';
import { api, financeApi } from '../lib/api';
import useApiData from '../hooks/useApiData';
import { FormShell, RetryError } from './EntityUI';
import { Loading, inputClasses } from './ui';
import { dateLabel, money, MONTHS } from '../lib/format';

export default function GenerateChargesDialog({ contractIds, year, month, currency, properties, contracts, onClose, onSaved }) {
  const loader = useCallback(signal => api('/charges/generate-preview', {method:'POST', signal, body:{year,month,currency,contract_ids:contractIds}}), [contractIds,year,month,currency]);
  const {data,loading,error,reload} = useApiData(loader);
  const [busy,setBusy] = useState(false), [saveError,setSaveError] = useState(''), [amounts,setAmounts] = useState({});
  const servicesFor = row => row.services.map((service,index) => ({...service, amount: amounts[row.contract_id]?.[index] ?? service.amount}));
  const rowTotal = row => Number(row.rent_amount) + servicesFor(row).reduce((sum, service) => sum + (Number(String(service.amount).replace(',', '.')) || 0), 0);
  const submit = async event => {
    event.preventDefault(); if(busy || loading || error || !data?.rows.length) return;
    const service_overrides = Object.fromEntries(data.rows.filter(row => row.services.length).map(row => [row.contract_id, servicesFor(row)]));
    if (Object.values(service_overrides).flat().some(service => !/^(?:\d+)(?:[.,]\d{1,2})?$/.test(String(service.amount)) || Number(String(service.amount).replace(',', '.')) < 0)) { setSaveError('Ingresá importes válidos para los servicios, con hasta dos decimales.'); return; }
    Object.values(service_overrides).flat().forEach(service => { service.amount = String(service.amount).replace(',', '.'); });
    setBusy(true); setSaveError('');
    try { onSaved(await financeApi.generate({year,month,currency,contract_ids:contractIds,preview_rows:data.rows,service_overrides})); }
    catch(failure) {setSaveError(failure.message); setAmounts({}); reload();}
    finally {setBusy(false);}
  };
  return <FormShell title="Revisar mensualidades antes de generar" size="lg" onSubmit={submit} onClose={onClose} busy={busy} error={saveError} submitDisabled={loading || !!error || !data?.rows.length} submitLabel="Confirmar y generar mensualidades" intro="Revisá qué se le cobrará a cada inquilino. Todavía no se guardó ninguna mensualidad ni se registró un pago.">
    <p className="text-sm font-semibold">{MONTHS[month-1]} {year} · {currency}</p>
    {loading ? <Loading label="Preparando alquileres, servicios y vencimientos…"/> : error ? <RetryError error={error} onRetry={reload}/> : data && <>
      {data.rows.map(row => <section key={row.contract_id} className="space-y-3 rounded-xl border border-slate-200 p-4">
        <div><h3 className="text-sm font-semibold">{row.property}</h3><p className="mt-1 text-xs text-muted">Inquilino: {row.tenant}</p><p className="mt-1 text-xs text-muted">Del {dateLabel(row.billing_start)} al {dateLabel(row.billing_end)} · Vence {dateLabel(row.due_date)}</p></div>
        <dl className="space-y-2 text-sm"><div className="flex justify-between gap-3"><dt>Alquiler</dt><dd>{money(row.rent_amount,currency)}</dd></div>{row.services.map((service,index) => <div key={index} className="flex items-center justify-between gap-3"><dt><label htmlFor={`service-${row.contract_id}-${index}`}>{service.description}</label></dt><dd><input id={`service-${row.contract_id}-${index}`} aria-label={`Importe de ${service.description} para ${row.tenant}`} className={`${inputClasses} w-32 text-right`} inputMode="decimal" disabled={busy} value={amounts[row.contract_id]?.[index] ?? service.amount} onChange={event => setAmounts(current => ({...current, [row.contract_id]: {...current[row.contract_id], [index]: event.target.value}}))}/></dd></div>)}<div className="flex justify-between gap-3 border-t border-slate-100 pt-2 font-semibold"><dt>Total a cobrar</dt><dd>{money(rowTotal(row),currency)}</dd></div></dl>
        <ChargeServiceInfo contract={contracts.find(contract => contract.id === row.contract_id)} property={properties.find(property => property.id === contracts.find(contract => contract.id === row.contract_id)?.property_id)}/>
      </section>)}
      {!!data.existing.length && <p className="text-xs text-muted">{data.existing.length} mensualidades ya registradas: se conservan y no se vuelven a generar.</p>}
      {!data.rows.length ? <p className="text-sm text-muted">No hay mensualidades nuevas para generar en esta selección.</p> : <div className="rounded-xl bg-emerald-50 p-4"><p className="text-sm">{data.rows.length} mensualidades nuevas</p><p className="mt-1 text-lg font-semibold text-brand">Total a cobrar: {money(data.rows.reduce((sum,row) => sum + rowTotal(row), 0),currency)}</p></div>}
    </>}
  </FormShell>;
}
