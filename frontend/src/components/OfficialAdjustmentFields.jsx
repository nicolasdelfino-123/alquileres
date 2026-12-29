import { useEffect, useRef, useState } from 'react';
import IndexDetails from './IndexDetails';
import { api } from '../lib/api';
import { dateLabel, money } from '../lib/format';
import { Alert, Button } from './ui';
import { TextField } from './EntityUI';

export default function OfficialAdjustmentFields({ contract, mode, effectiveDate, billingTreatment, quote, onQuote, busy, optionsPreview = false }) {
  const initial = contract.next_adjustment_date && contract.adjustment_frequency_months
    ? previousMonths(contract.next_adjustment_date, contract.adjustment_frequency_months)
    : contract.start_date;
  const [start, setStart] = useState(mode === 'IPC' ? initial.slice(0, 7) : initial);
  const [end, setEnd] = useState(mode === 'IPC' ? previousMonths(effectiveDate, 1).slice(0, 7) : effectiveDate);
  const [loading, setLoading] = useState(false), [error, setError] = useState(''), [details, setDetails] = useState(false);
  const requestRef = useRef(null);
  const [settingsLoading, setSettingsLoading] = useState(true), [settingsError, setSettingsError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setSettingsLoading(true); setSettingsError('');
    api(`/contracts/${contract.id}/adjustment-settings?${new URLSearchParams({effective_date:effectiveDate})}`, { signal:controller.signal }).then(settings => {
      setStart(mode==='IPC'?settings.ipc_from:settings.initial_date);
      setEnd(mode==='IPC'?settings.ipc_to:effectiveDate);
    }).catch(failure => {if(!controller.signal.aborted)setSettingsError(failure.message);}).finally(()=>{if(!controller.signal.aborted)setSettingsLoading(false);});
    return ()=>controller.abort();
  }, [contract.id, effectiveDate, mode]);
  useEffect(() => () => requestRef.current?.abort(), []);
  const consult = async () => {
    if (loading) return;
    setLoading(true); setError(''); onQuote(null);
    const controller = new AbortController();
    requestRef.current = controller;
    try {
      const result = await api(`/contracts/${contract.id}/${optionsPreview ? 'adjustment-options' : 'adjustment-preview'}`, { method: 'POST', signal: controller.signal, body: {
        kind: mode, start: mode === 'IPC' ? `${start}-01` : start, end: mode === 'IPC' ? `${end}-01` : end, effective_date: effectiveDate, ...(billingTreatment?{billing_treatment:billingTreatment}:{}),
      }});
      if (!controller.signal.aborted) onQuote(result);
    } catch (failure) { if (!controller.signal.aborted) setError(failure.message); } finally { if (!controller.signal.aborted) setLoading(false); }
  };
  return <section className="space-y-4 rounded-xl border border-slate-200 p-4">
    <p className="text-sm font-semibold">Consultar {mode} oficial</p>
    <p className="text-xs leading-5 text-muted">{mode === 'IPC'
      ? 'IPC nacional de INDEC, distribuido por Datos Argentina. Revisá el primer y último mes de inflación que indica el contrato. No se reemplazan meses todavía no publicados.'
      : 'ICL diario del Banco Central. Compará la fecha de inicio o último aumento con la fecha en que se aplica el nuevo alquiler.'}</p>
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField id="official-start" label={mode === 'IPC' ? 'Primer mes incluido' : 'Inicio / último aumento'} type={mode === 'IPC' ? 'month' : 'date'} value={start} readOnly={mode==='ICL'} disabled={loading || busy || settingsLoading} required onChange={event => { setStart(event.target.value); onQuote(null); }} />
      <TextField id="official-end" label={mode === 'IPC' ? 'Último mes incluido' : 'Fecha final del índice'} type={mode === 'IPC' ? 'month' : 'date'} value={end} readOnly={mode==='ICL'} disabled={loading || busy || settingsLoading} required onChange={event => { setEnd(event.target.value); onQuote(null); }} />
    </div>
    {settingsError&&<Alert>{settingsError}</Alert>}
    <Button type="button" variant="secondary" disabled={busy || loading || settingsLoading || !!settingsError || !start || !end || !effectiveDate} onClick={consult}>{loading ? 'Consultando fuente oficial…' : settingsLoading?'Preparando fechas del contrato…':'Consultar y calcular'}</Button>
    {error && <Alert>{error}</Alert>}
    {quote && <div className="space-y-3 rounded-xl bg-emerald-50 p-4">
      <p className="text-xs text-brand">Aplicación: {dateLabel(quote.effective_date)} · Aumento {Number(quote.percentage).toLocaleString('es-AR')}%</p>
      <p className="text-lg font-semibold text-brand">{money(quote.base, quote.currency)} → {money(quote.new_amount, quote.currency)}</p>
      <BillingPreview billing={quote.billing} currency={quote.currency}/>
      <details><summary className="cursor-pointer text-xs font-semibold text-brand">Ver índices usados y fuente</summary>
        <ul className="mt-2 space-y-1 text-xs text-muted">{quote.observations.map(row => <li key={row.date}>{dateLabel(row.date)}: {Number(row.value).toLocaleString('es-AR', { maximumFractionDigits: 10 })}</li>)}</ul>
        <div className="mt-3 flex flex-wrap gap-3 text-xs"><a href={mode==='ICL'?'https://www.bcra.gob.ar/tasas-de-interes/':'https://www.indec.gob.ar/indec/web/Nivel4-Tema-3-5-31-0'} target="_blank" rel="noreferrer" className="text-brand underline">Ver página oficial</a><button type="button" onClick={()=>setDetails(true)} className="text-brand underline">Ver detalle del cálculo</button></div>
      </details>
      <p className="text-xs text-muted">Revisá el período antes de confirmar. Esta consulta vence a los 30 minutos; consultar no cambia el alquiler.</p>
    </div>}
    {details&&quote&&<IndexDetails kind={mode} result={quote} currency={quote.currency} onClose={()=>setDetails(false)}/>}
  </section>;
}

export function BillingPreview({ billing, currency }) {
  if(!billing)return null;
  return <div className="mt-4 space-y-2 border-t border-emerald-200 pt-3">
    <p className="text-xs font-semibold text-brand">Cálculo del alquiler del {dateLabel(billing.start)} al {dateLabel(billing.end)}</p>
    <ul className="space-y-2 text-xs text-muted">{billing.segments?.map(row=><li key={row.start}>{dateLabel(row.start)} al {dateLabel(row.end)} · {row.days} días a {money(row.monthly_rent,currency)} por período: <strong>{money(row.amount,currency)}</strong></li>)}</ul>
    <p className="text-sm font-semibold text-brand">Alquiler de este período: {money(billing.amount,currency)}</p>
    <p className="text-xs text-muted">División por los {billing.period_days} días reales del período. El total del cobro, incluidos servicios y otros ajustes, se muestra por separado.</p>
  </div>;
}

function previousMonths(value, months) {
  const day = new Date(`${value.slice(0, 7)}-01T12:00:00Z`);
  if (!Number.isFinite(day.getTime())) return '';
  day.setUTCMonth(day.getUTCMonth() - months);
  return day.toISOString().slice(0, 10);
}
