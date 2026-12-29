import { Link } from 'react-router-dom';

export function CollectionGuide() {
  return <section aria-label="Cómo trabajar los cobros" className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
    <h2 className="text-sm font-semibold">El recorrido de cada mes</h2>
    <ol className="mt-3 grid gap-4 text-sm sm:grid-cols-3">
      <li><strong>1. Generá el mes</strong><p className="mt-1 text-xs leading-5 text-muted">Registrá cuánto debe pagar el inquilino. Todavía no ingresó dinero.</p></li>
      <li><strong>2. Registrá el cobro</strong><p className="mt-1 text-xs leading-5 text-muted">Anotá el pago recibido, completo o parcial. Después podés abrir su recibo.</p></li>
      <li><strong>3. Liquidá al propietario</strong><p className="mt-1 text-xs leading-5 text-muted">En Liquidaciones, revisá lo cobrado, honorarios y gastos. Luego registrá la transferencia realizada.</p></li>
    </ol>
  </section>;
}

export function CollectionNextStep({ contract, charge, period, currency }) {
  let title, description;
  if (charge?.cancelled_at) {
    title = 'Mensualidad anulada';
    description = 'Revisá el historial en la ficha del contrato antes de continuar.';
  } else if (!charge) {
    const active = contract.status === 'active';
    title = active ? 'Próximo paso: generar el mes' : 'Revisá el contrato';
    description = active ? 'Usá Generar mes para revisar el importe y el vencimiento antes de guardarlos.' : 'El contrato no está activo y no tiene una mensualidad registrada para este período.';
  } else if (Number(charge.outstanding_balance) > 0) {
    title = Number(charge.paid_amount) > 0 ? 'Próximo paso: registrar otro pago' : 'Próximo paso: registrar el cobro';
    description = 'Cuando recibas el dinero, usá Registrar cobro. Si recibiste solo una parte, marcá “Es un pago parcial”.';
  } else {
    title = 'Cobro del período completo';
    description = 'Podés consultar el recibo y revisar en Liquidaciones si queda dinero por liquidar o transferir al propietario.';
  }
  return <div className="mt-5 rounded-xl bg-slate-50 p-4">
    <p className="text-sm font-semibold">{title}</p>
    <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
    {charge && !charge.cancelled_at && Number(charge.paid_amount) > 0 && <Link className="mt-2 inline-block text-sm font-semibold text-brand underline" to={`/liquidaciones?period=${period}&currency=${currency}`}>Revisar liquidaciones del mes</Link>}
  </div>;
}
