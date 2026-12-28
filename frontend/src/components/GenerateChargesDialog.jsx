import { useCallback, useState } from 'react';
import { api, financeApi } from '../lib/api';
import useApiData from '../hooks/useApiData';
import { FormShell, RetryError } from './EntityUI';
import { Loading } from './ui';
import { dateLabel, money, MONTHS } from '../lib/format';

export default function GenerateChargesDialog({ contractIds, year, month, currency, onClose, onSaved }) {
  const loader = useCallback(signal => api('/charges/generate-preview', {method:'POST', signal, body:{year,month,currency,contract_ids:contractIds}}), [contractIds,year,month,currency]);
  const {data,loading,error,reload} = useApiData(loader);
  const [busy,setBusy] = useState(false), [saveError,setSaveError] = useState('');
  const submit = async event => {
    event.preventDefault(); if(busy || loading || error || !data?.rows.length) return;
    setBusy(true); setSaveError('');
    try { onSaved(await financeApi.generate({year,month,currency,contract_ids:contractIds,preview_rows:data.rows})); }
    catch(failure) {setSaveError(failure.message); reload();}
    finally {setBusy(false);}
  };
  return <FormShell title="Revisar mensualidades antes de generar" size="lg" onSubmit={submit} onClose={onClose} busy={busy} error={saveError} submitDisabled={loading || !!error || !data?.rows.length} submitLabel="Confirmar y generar mensualidades" intro="Revisá qué se le cobrará a cada inquilino. Todavía no se guardó ninguna mensualidad ni se registró un pago.">
    <p className="text-sm font-semibold">{MONTHS[month-1]} {year} · {currency}</p>
    {loading ? <Loading label="Preparando alquileres, servicios y vencimientos…"/> : error ? <RetryError error={error} onRetry={reload}/> : data && <>
      {data.rows.map(row => <section key={row.contract_id} className="space-y-3 rounded-xl border border-slate-200 p-4">
        <div><h3 className="text-sm font-semibold">{row.property}</h3><p className="mt-1 text-xs text-muted">Inquilino: {row.tenant}</p><p className="mt-1 text-xs text-muted">Del {dateLabel(row.billing_start)} al {dateLabel(row.billing_end)} · Vence {dateLabel(row.due_date)}</p></div>
        <dl className="space-y-2 text-sm"><div className="flex justify-between gap-3"><dt>Alquiler</dt><dd>{money(row.rent_amount,currency)}</dd></div>{row.services.map((service,index) => <div key={index} className="flex justify-between gap-3"><dt>{service.description}</dt><dd>{money(service.amount,currency)}</dd></div>)}<div className="flex justify-between gap-3 border-t border-slate-100 pt-2 font-semibold"><dt>Total a cobrar</dt><dd>{money(row.total_amount,currency)}</dd></div></dl>
      </section>)}
      {!!data.existing.length && <p className="text-xs text-muted">{data.existing.length} mensualidades ya registradas: se conservan y no se vuelven a generar.</p>}
      {!data.rows.length ? <p className="text-sm text-muted">No hay mensualidades nuevas para generar en esta selección.</p> : <div className="rounded-xl bg-emerald-50 p-4"><p className="text-sm">{data.rows.length} mensualidades nuevas</p><p className="mt-1 text-lg font-semibold text-brand">Total a cobrar: {money(data.total_amount,currency)}</p></div>}
    </>}
  </FormShell>;
}
