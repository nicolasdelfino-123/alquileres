import { useEffect, useState } from 'react';
import IndexDetails from './IndexDetails';
import { api } from '../lib/api';
import { decimalInput, money } from '../lib/format';
import { Alert, Button } from './ui';
import { TextField } from './EntityUI';

export default function IndexEstimate({ kind, amount, currency, startDate, onPercentage }) {
  const [start, setStart] = useState(kind === 'IPC' ? startDate.slice(0, 7) : startDate);
  const [end, setEnd] = useState('');
  const [result, setResult] = useState(null);
  const [details, setDetails] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const today = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Argentina/Cordoba', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
  const futureStart = kind === 'ICL' && start && start > today;
  useEffect(() => { setResult(null); onPercentage(''); }, [amount, currency, onPercentage]);
  const consult = async () => {
    const initial = decimalInput(amount);
    if (!initial || Number(initial) <= 0 || !start || !end) { setError('Completá el alquiler inicial y las fechas para consultar.'); return; }
    if (futureStart) { setError('La fecha inicial todavía no llegó. Podés guardar el contrato y calcular el aumento más adelante.'); return; }
    setBusy(true); setError(''); setResult(null);
    try {
      const data = await api('/indices/estimate', {method:'POST', body:{kind, amount:initial, start:kind==='IPC'?`${start}-01`:start, end:kind==='IPC'?`${end}-01`:end}});
      setResult(data); onPercentage(Number(data.percentage).toLocaleString('es-AR',{maximumFractionDigits:4}));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  return <section className="space-y-3 rounded-xl border border-slate-200 p-4 sm:col-span-2"><p className="text-sm font-semibold">Consultar {kind} para un período</p><div className="grid gap-3 sm:grid-cols-2"><TextField id="estimate-start" label={kind==='IPC'?'Primer mes de inflación':'Fecha inicial del índice'} type={kind==='IPC'?'month':'date'} value={start} onChange={event=>{setStart(event.target.value);setResult(null);setError('');onPercentage('');}}/><TextField id="estimate-end" label={kind==='IPC'?'Último mes de inflación':'Fecha final del índice'} type={kind==='IPC'?'month':'date'} value={end} onChange={event=>{setEnd(event.target.value);setResult(null);setError('');onPercentage('');}}/></div>{futureStart&&<p className="text-xs text-amber-700">Esa fecha todavía no llegó. Podés guardar el contrato sin calcular el índice y consultarlo más adelante.</p>}<Button type="button" disabled={busy} onClick={consult}>{busy?'Consultando…':'Consultar y calcular'}</Button>{error&&<Alert>{error}</Alert>}{result&&<div className="space-y-2"><p className="text-sm">Alquiler calculado: <strong>{money(result.new_amount,currency)}</strong></p><p className="text-xs text-muted">Resultado para este período. No modifica el contrato ni fija aumentos futuros.</p><div className="flex flex-wrap gap-3 text-xs"><a className="text-brand underline" href={kind==='ICL'?'https://www.bcra.gob.ar/tasas-de-interes/':'https://www.indec.gob.ar/indec/web/Nivel4-Tema-3-5-31-0'} target="_blank" rel="noreferrer">Ver página oficial</a><button type="button" className="text-brand underline" onClick={()=>setDetails(true)}>Ver detalle del cálculo</button></div></div>}{details&&result&&<IndexDetails kind={kind} result={result} currency={currency} onClose={()=>setDetails(false)}/>}</section>;
}
