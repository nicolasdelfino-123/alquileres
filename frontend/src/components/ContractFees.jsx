import { useCallback, useState } from 'react';
import { api } from '../lib/api';
import { dateLabel, decimalInput, money } from '../lib/format';
import useApiData from '../hooks/useApiData';
import { Alert, Button, Field, inputClasses, Loading } from './ui';
import { RetryError, TextField } from './EntityUI';
import { today, paymentMethods } from './RentalDialogs';

export default function ContractFees({ contract }) {
  const loader = useCallback(signal => api(`/contracts/${contract.id}/fees`, { signal }), [contract.id]);
  const { data, loading, error, reload } = useApiData(loader);
  const [creating, setCreating] = useState(false), [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false), [failure, setFailure] = useState(''), [notice, setNotice] = useState('');
  const [values, setValues] = useState({ amount: '', currency: contract.currency, payer: 'tenant', agreed_date: today(), notes: '' });
  const props = name => ({ value: values[name], disabled: busy, onChange: event => setValues({ ...values, [name]: event.target.value }) });
  const save = async (path, body) => {
    if (busy) return;
    setBusy(true); setFailure(''); setNotice('');
    try {
      await api(path, { method: 'POST', body });
      setCreating(false); setAction(null); reload(); setNotice('La operación se guardó correctamente.');
    } catch (error) { setFailure(error.message); } finally { setBusy(false); }
  };
  const startAction = (kind, row, fee) => {
    setCreating(false); setFailure(''); setNotice('');
    setAction({ kind, row, fee, amount: fee?.pending_amount || '', payment_date: today(), method: 'transfer', reference: '', reason: '', idempotency_key: crypto.randomUUID() });
  };
  return <section className="space-y-5">
    <div><h3 className="text-base font-semibold">Comisión por cerrar el contrato</h3><p className="mt-2 text-sm leading-6 text-muted">Es el cobro por conseguir al inquilino o cerrar el acuerdo. Se registra aparte del alquiler y de la administración mensual ({contract.administration_percentage || 0}%). Acordar una comisión no significa que ya se cobró.</p></div>
    {failure && <Alert>{failure}</Alert>}{notice && <Alert type="success">{notice}</Alert>}
    {loading ? <Loading /> : error ? <RetryError error={error} onRetry={reload} /> : <>
      {!data?.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-muted">No hay comisiones iniciales registradas para este contrato.</p>}
      {data?.map(fee => <article key={fee.id} className="space-y-4 rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap justify-between gap-2"><h4 className="text-sm font-semibold">A cargo de {fee.payer === 'tenant' ? 'inquilinos' : 'propietarios'} · {fee.currency}</h4><span className="text-xs text-muted">{fee.cancelled_at ? 'ANULADA' : Number(fee.pending_amount) > 0 ? 'Pendiente de cobro' : 'Cobrada'}</span></div>
        <dl className="grid gap-3 sm:grid-cols-3">{[['Acordado', fee.amount], ['Cobrado', fee.paid_amount], ['Falta cobrar', fee.pending_amount]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted">{label}</dt><dd className="mt-1 text-lg font-semibold">{money(value, fee.currency)}</dd></div>)}</dl>
        <p className="text-xs text-muted">Acuerdo: {dateLabel(fee.agreed_date)}{fee.notes ? ` · ${fee.notes}` : ''}</p>
        {fee.cancelled_at && <p className="text-xs text-muted">Motivo: {fee.cancellation_reason}</p>}
        {fee.payments.map(payment => <div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3 text-xs">
          <p>{dateLabel(payment.payment_date)} · {money(payment.amount, fee.currency)} · {paymentMethods[payment.method]}{payment.reference ? ` · ${payment.reference}` : ''}{payment.cancelled_at ? ` · ANULADO: ${payment.cancellation_reason}` : ''}</p>
          {!payment.cancelled_at && <Button variant="ghost" disabled={busy} onClick={() => startAction('cancel-payment', payment, fee)}>Anular cobro</Button>}
        </div>)}
        {!fee.cancelled_at && <div className="flex flex-wrap gap-2">{Number(fee.pending_amount) > 0 && <Button disabled={busy} onClick={() => startAction('pay', fee, fee)}>Registrar cobro de comisión</Button>}{!fee.payments.some(payment => !payment.cancelled_at) && <Button variant="ghost" disabled={busy} onClick={() => startAction('cancel-fee', fee, fee)}>Anular acuerdo</Button>}</div>}
      </article>)}
      {!creating && !action && <Button variant="secondary" onClick={() => { setCreating(true); setFailure(''); setNotice(''); }}>Agregar comisión inicial</Button>}
    </>}
    {creating && <form className="space-y-4 rounded-xl border border-slate-200 p-5" onSubmit={event => {
      event.preventDefault(); const amount = decimalInput(values.amount); if (!amount || Number(amount) <= 0) { setFailure('Ingresá un importe positivo, sin separadores de miles.'); return; }
      save(`/contracts/${contract.id}/fees`, { ...values, amount });
    }}>
      <p className="text-sm font-semibold">Nuevo acuerdo de comisión</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField moneyInput id="fee-amount" label="Importe acordado" required inputMode="decimal" {...props('amount')} />
        <Field id="fee-currency" label="Moneda"><select id="fee-currency" className={inputClasses} {...props('currency')}>{['ARS', 'USD', 'EUR'].map(currency => <option key={currency}>{currency}</option>)}</select></Field>
        <Field id="fee-payer" label="Quién paga"><select id="fee-payer" className={inputClasses} {...props('payer')}><option value="tenant">Inquilinos</option><option value="owner">Propietarios</option></select></Field>
        <TextField id="fee-date" label="Fecha del acuerdo" type="date" max={today()} required {...props('agreed_date')} />
      </div>
      <TextField id="fee-notes" label="Detalle del acuerdo (opcional)" maxLength={2000} {...props('notes')} />
      <p className="text-xs text-muted">Ingresá el monto final pactado. No se presupone una comisión obligatoria ni se descuenta automáticamente al propietario.</p>
      <div className="flex justify-end gap-2"><Button type="button" variant="secondary" disabled={busy} onClick={() => setCreating(false)}>Cancelar</Button><Button disabled={busy}>Guardar acuerdo</Button></div>
    </form>}
    {action && <form className="space-y-4 rounded-xl border border-slate-200 p-5" onSubmit={event => {
      event.preventDefault();
      if (action.kind !== 'pay') { save(`/${action.kind === 'cancel-payment' ? 'contract-fee-payments' : 'contract-fees'}/${action.row.id}/cancel`, { reason: action.reason }); return; }
      const amount = decimalInput(action.amount); if (!amount || Number(amount) <= 0) { setFailure('Ingresá un importe positivo.'); return; }
      save(`/contract-fees/${action.fee.id}/payments`, { amount, payment_date: action.payment_date, method: action.method, reference: action.reference, idempotency_key: action.idempotency_key });
    }}>
      <p className="text-sm font-semibold">{action.kind === 'pay' ? `Cobrar comisión · ${action.fee.currency}` : 'Anular operación'}</p>
      {action.kind === 'pay' ? <div className="grid gap-4 sm:grid-cols-2">
        <TextField moneyInput id="fee-pay-amount" label="Importe recibido" inputMode="decimal" required disabled={busy} value={action.amount} onChange={event => setAction({ ...action, amount: event.target.value })} />
        <TextField id="fee-pay-date" label="Fecha real del cobro" type="date" min={action.fee.agreed_date} max={today()} required disabled={busy} value={action.payment_date} onChange={event => setAction({ ...action, payment_date: event.target.value })} />
        <Field id="fee-pay-method" label="Medio de pago"><select id="fee-pay-method" className={inputClasses} disabled={busy} value={action.method} onChange={event => setAction({ ...action, method: event.target.value })}>{Object.entries(paymentMethods).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
        <TextField id="fee-pay-reference" label="Referencia (opcional)" maxLength={150} disabled={busy} value={action.reference} onChange={event => setAction({ ...action, reference: event.target.value })} />
      </div> : <TextField id="fee-cancel-reason" label="Motivo de la anulación" required maxLength={500} disabled={busy} value={action.reason} onChange={event => setAction({ ...action, reason: event.target.value })} />}
      <div className="flex justify-end gap-2"><Button type="button" variant="secondary" disabled={busy} onClick={() => setAction(null)}>Cancelar</Button><Button disabled={busy}>{busy ? 'Guardando…' : action.kind === 'pay' ? 'Confirmar cobro' : 'Confirmar anulación'}</Button></div>
    </form>}
  </section>;
}
