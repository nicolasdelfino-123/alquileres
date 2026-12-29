import { Pencil } from 'lucide-react';
import { SERVICES } from '../lib/utilityServices';
import { money } from '../lib/format';

const payers = { tenant: 'Inquilino', owner: 'Propietario', agency: 'Inmobiliaria', shared: 'Compartido', undefined: 'Por definir' };
const methods = { direct: 'Paga directamente', collect_pay: 'La inmobiliaria paga y cobra al inquilino', pay_deduct: 'La inmobiliaria paga y descuenta al propietario', undefined: 'Por definir' };

export default function ChargeServiceInfo({ property, contract, onEdit }) {
  const groups = [['Propiedad', property?.utility_rules || []], ['Contrato', contract?.utility_rules || []]];
  return <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
    <h3 className="text-sm font-semibold">Servicios y responsabilidades cargadas</h3>
    <p className="text-xs leading-5 text-muted">Estas son las indicaciones guardadas. Solo los servicios detallados en el total se cobran junto con el alquiler; el importe de referencia no acredita un pago.</p>
    {groups.every(([, rules]) => !rules.length) ? <p className="text-xs text-muted">No hay servicios configurados.</p> : groups.map(([label, rules]) => rules.length > 0 && <div key={label} className="space-y-2"><p className="text-xs font-semibold">{label}</p>{rules.map((rule, index) => <div key={`${rule.service}-${index}`} className="rounded-lg bg-white p-3 text-xs leading-5"><div className="flex items-start justify-between gap-3"><p className="font-semibold">{rule.name || SERVICES[rule.service] || 'Otro servicio'}</p>{onEdit && <button type="button" className="inline-flex items-center gap-1 font-semibold text-brand" onClick={() => onEdit(label)}><Pencil size={14}/>Editar</button>}</div><p>A cargo de: {payers[rule.payer] || 'Por definir'} · Factura: {methods[rule.management] || 'Por definir'}</p>{rule.reference_amount != null && rule.reference_amount !== '' && <p>Importe de referencia: {money(rule.reference_amount, 'ARS')}</p>}{rule.reference && <p>Cuenta / referencia: {rule.reference}</p>}{rule.notes && <p>Indicaciones: {rule.notes}</p>}</div>)}</div>)}
  </section>;
}
