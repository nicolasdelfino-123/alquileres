import { useCallback, useState } from 'react';
import { workspaceApi } from '../lib/api';
import { dateLabel, money, MONTHS, personName } from '../lib/format';
import useApiData from '../hooks/useApiData';
import Dialog from './Dialog';
import { Button, Loading } from './ui';
import { RetryError } from './EntityUI';
import { EditSettlementDialog, MoneyOperation, ReceiptDialog, propertyLabel } from './RentalDialogs';

export default function DashboardSettlementDetail({ row, currency, onClose, onChanged }) {
  const [action,setAction]=useState(null);
  const loader=useCallback(signal=>workspaceApi({year:row.period_year,month:row.period_month,currency},signal),[row.period_year,row.period_month,currency]);
  const {data,loading,error,reload}=useApiData(loader);
  const settlement=data?.settlements.find(item=>item.id===row.id);
  const property=data?.properties.find(item=>item.id===settlement?.property_id);
  const owner=data?.people.find(item=>item.id===settlement?.owner_id);
  const transfers=data?.transfers.filter(item=>item.settlement_id===settlement?.id)||[];
  const charges=data?.charges.filter(charge=>!charge.cancelled_at&&data.contracts.some(contract=>contract.id===charge.contract_id&&contract.property_id===settlement?.property_id))||[];
  const saved=()=>{setAction(null);reload();onChanged?.();};
  return <><Dialog title="Detalle de la liquidación" size="lg" onClose={onClose}><div className="space-y-4 p-6">{loading?<Loading label="Consultando liquidación…"/>:error?<RetryError error={error} onRetry={reload}/>:!settlement?<p className="text-sm text-muted">No se encontró la liquidación en este período.</p>:<><div><p className="font-semibold">{propertyLabel(property)}</p><p className="mt-1 text-sm text-muted">{personName(owner)} · {MONTHS[settlement.period_month-1]} {settlement.period_year}</p><p className="mt-1 text-xs text-muted">Liquidación #{settlement.id} · {dateLabel(settlement.settlement_date)}</p></div><dl className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">{[['Bruto liquidado','gross_amount'],['Honorarios registrados','administration_fee'],['Gastos / deducciones','deductions'],['Neto liquidado','net_amount'],['Transferido','transferred_amount'],['Pendiente de transferir','outstanding_balance']].map(([label,key])=><div key={key} className="flex justify-between gap-3"><dt>{label}</dt><dd className="font-semibold">{money(settlement[key],currency)}</dd></div>)}</dl><p className="text-xs leading-5 text-muted">Los honorarios pueden calcularse sobre distintos cobros o ajustarse manualmente. El porcentaje aplicado no se conserva en la liquidación.</p>{settlement.notes&&<p className="whitespace-pre-wrap text-sm text-muted">{settlement.notes}</p>}<div className="flex flex-wrap justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cerrar</Button>{!transfers.length&&<Button variant="secondary" onClick={()=>setAction('edit')}>Editar liquidación</Button>}<Button variant="secondary" onClick={()=>setAction('receipt')}>Ver liquidación</Button>{Number(settlement.outstanding_balance)>0&&<Button onClick={()=>setAction('transfer')}>Registrar pago al propietario</Button>}</div></>}</div></Dialog>{action==='edit'&&settlement&&<EditSettlementDialog settlement={settlement} property={property} owner={owner} charges={charges} onClose={()=>setAction(null)} onSaved={saved}/>}{action==='transfer'&&settlement&&<MoneyOperation kind="transfer" settlement={settlement} property={property} owner={owner} currency={currency} year={row.period_year} month={row.period_month} onClose={()=>setAction(null)} onSaved={saved}/>}{action==='receipt'&&settlement&&<ReceiptDialog settlement={settlement} property={property} owner={owner} year={row.period_year} month={row.period_month} currency={currency} onClose={()=>setAction(null)}/>}</>;
}
