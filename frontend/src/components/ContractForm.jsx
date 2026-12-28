import { adjustmentRuleHelp } from '../lib/adjustmentRuleHelp';
import IndexEstimate from './IndexEstimate';
import SearchSelect from './SearchSelect';
import { useEffect, useMemo, useState } from 'react';
import { contractApi, chargeApi } from '../lib/api';
import { personName, normalizeSearch, contractTenantIds, decimalInput, CONTRACT_STATUSES } from '../lib/format';
import { FormShell, SearchInput, TextField } from './EntityUI';
import { Button, Field, inputClasses, Loading } from './ui';
import PersonForm from './PersonForm';
import { UtilityRulesEditor } from './UtilityRules';

const indices = ['ICL', 'IPC', 'RIPTE'];


export default function ContractForm({ contract, people: initialPeople, properties, contracts, preselectedTenant, preselectedProperty, onClose, onSaved }) {
  const editing = Boolean(contract);
  const [utilityRules,setUtilityRules]=useState(contract?.utility_rules || []);
  const [people, setPeople] = useState(initialPeople);
  const [newPerson, setNewPerson] = useState(null);
  const [values, setValues] = useState(() => ({
    property_id: String(contract?.property_id || preselectedProperty || ''),
    tenant_ids: contract ? contractTenantIds(contract) : preselectedTenant && people.some((person) => person.id === Number(preselectedTenant)) ? [Number(preselectedTenant)] : [],
    tenant_id: contract?.tenant_id || Number(preselectedTenant) || '',
    start_date: contract?.start_date || '', end_date: contract?.end_date || '',
    initial_rent: contract?.initial_rent || '', current_rent: contract?.current_rent || '',
    adjustment_billing_treatment: contract?.adjustment_billing_treatment || '', billing_cycle: contract?.billing_cycle || 'calendar', currency: contract?.currency || 'ARS', adjustment_frequency_months: contract?.adjustment_frequency_months?.toString() || '',
    adjustment_index: contract?.adjustment_index || '', administration_percentage: contract?.administration_percentage ?? '',
    collection_alias: contract?.collection_alias || '', collection_cbu: contract?.collection_cbu || '',
    guarantor_ids: contract?.guarantor_ids || [], payment_day: contract?.payment_day || '10', payment_method: contract?.payment_method || '', deposit_amount: contract?.deposit_amount || '', signed_date: contract?.signed_date || '', next_adjustment_date: contract?.next_adjustment_date || '', fixed_adjustment_percentage: contract?.fixed_adjustment_percentage || '',
    status: contract?.status || 'active', notes: contract?.notes || '',
  }));
  const midperiodOptions = adjustmentRuleHelp(values);
  const [indexPercentage, setIndexPercentage] = useState('');
  const [indexMode, setIndexMode] = useState(contract?.adjustment_index ? indices.includes(contract.adjustment_index) ? contract.adjustment_index : 'other' : '');
  const [tenantSearch, setTenantSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [checkError, setCheckError] = useState('');
  const [checking, setChecking] = useState(editing);
  const [checked, setChecked] = useState(!editing);
  const [locked, setLocked] = useState(false);
  const [editDates, setEditDates] = useState(false);
  const [checkVersion, setCheckVersion] = useState(0);
  useEffect(() => {
    if (!contract) return;
    const controller = new AbortController();
    setChecking(true); setChecked(false); setCheckError('');
    chargeApi.list(contract.id, controller.signal).then((charges) => {
      if (!controller.signal.aborted) { setLocked(charges.length > 0); setChecked(true); }
    }).catch((failure) => { if (!controller.signal.aborted) setCheckError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setChecking(false); });
    return () => controller.abort();
  }, [contract?.id, checkVersion]);
  const frozen = locked || !checked || busy;
  const change = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value, ...(name === 'initial_rent' && !editing && current.current_rent === current.initial_rent ? { current_rent: value } : {}) }));
  };
  const props = (name, disabled = busy) => ({ name, value: values[name], onChange: change, disabled });
  const sortedPeople = useMemo(() => [...people].sort((a,b) => personName(a).localeCompare(personName(b), 'es', {sensitivity:'base', numeric:true}) || a.id-b.id), [people]);
  const propertyOptions = useMemo(() => properties.map(property => ({value:property.id, label:`${property.address}${property.unit ? ` · ${property.unit}` : ''}`, detail:property.title !== property.address ? property.title : ''})).sort((a,b) => a.label.localeCompare(b.label, 'es', {sensitivity:'base', numeric:true}) || a.value-b.value), [properties]);
  const visiblePeople = useMemo(() => sortedPeople.filter(person => normalizeSearch(`${personName(person)} ${person.dni || ''}`).includes(normalizeSearch(tenantSearch.trim()))).sort((a,b) => Number(values.tenant_ids.includes(b.id)) - Number(values.tenant_ids.includes(a.id))), [sortedPeople, tenantSearch, values.tenant_ids]);
  const selectTenant = (identifier) => {
    setValues((current) => {
      const tenant_ids = current.tenant_ids.includes(identifier) ? current.tenant_ids.filter((id) => id !== identifier) : [...current.tenant_ids, identifier];
      return { ...current, tenant_ids, tenant_id: tenant_ids.includes(Number(current.tenant_id)) ? current.tenant_id : tenant_ids[0] || '' };
    });
  };
  const currencies = [...new Set(['ARS', 'USD', 'EUR', ...contracts.map((item) => item.currency).filter(Boolean), values.currency])];
  const submit = async (event) => {
    event.preventDefault();
    if (busy || !checked) return;
    if (!properties.some((property) => property.id === Number(values.property_id))) { setError('Seleccioná una propiedad.'); return; }
    if (!values.tenant_ids.length || !values.tenant_ids.every((id) => people.some((person) => person.id === id))) { setError('Seleccioná al menos un inquilino disponible.'); return; }
    if (!values.tenant_ids.includes(Number(values.tenant_id))) { setError('Seleccioná un inquilino principal entre los elegidos.'); return; }
    if (!values.start_date || !values.end_date || values.end_date <= values.start_date) { setError('La fecha de finalización debe ser posterior al inicio.'); return; }
    const initial = decimalInput(values.initial_rent), current = decimalInput(values.current_rent);
    if (initial === null || current === null) { setError('Los importes deben ser positivos o cero, sin separadores de miles y con hasta dos decimales.'); return; }
    const administration = values.administration_percentage === '' ? null : decimalInput(values.administration_percentage, 3);
    if (values.administration_percentage !== '' && (administration === null || Number(administration) > 100)) { setError('El porcentaje de administración debe estar entre 0 y 100.'); return; }
    const frequency = values.adjustment_frequency_months === '' ? null : Number(values.adjustment_frequency_months);
    if (frequency !== null && (!Number.isInteger(frequency) || frequency <= 0 || frequency > 2147483647)) { setError('La frecuencia de ajustes debe ser una cantidad positiva de meses.'); return; }
    const changesPeriod = !contract || Number(values.property_id) !== contract.property_id || values.start_date !== contract.start_date || values.end_date !== contract.end_date || values.status !== contract.status;
    if (changesPeriod && values.status === 'active' && contracts.some((item) => item.id !== contract?.id && item.property_id === Number(values.property_id) && item.status === 'active' && item.start_date <= values.end_date && item.end_date >= values.start_date)) { setError('Esta propiedad ya tiene un contrato activo que se superpone con esas fechas.'); return; }
    const body = {
      ...(editing && locked && editDates ? {confirm_date_correction:true} : {}),
      utility_rules: utilityRules,
      collection_alias: values.collection_alias.trim() || null, collection_cbu: values.collection_cbu.trim() || null,
    guarantor_ids: values.guarantor_ids, payment_day: Number(values.payment_day), payment_method: values.payment_method || null,
      deposit_amount: values.deposit_amount === '' ? null : decimalInput(values.deposit_amount), signed_date: values.signed_date || null,
      next_adjustment_date: values.next_adjustment_date || null, fixed_adjustment_percentage: values.fixed_adjustment_percentage === '' ? null : decimalInput(values.fixed_adjustment_percentage),
      property_id: Number(values.property_id), tenant_ids: values.tenant_ids, tenant_id: Number(values.tenant_id),
      start_date: values.start_date, end_date: values.end_date, initial_rent: initial, current_rent: current,
      adjustment_billing_treatment: values.adjustment_billing_treatment || null, billing_cycle: values.billing_cycle, currency: values.currency, adjustment_frequency_months: frequency, adjustment_index: values.adjustment_index.trim() || null,
      administration_percentage: administration, status: values.status, notes: values.notes.trim() || null,
    };
    setBusy(true); setError('');
    try {
      const saved = editing ? await contractApi.update(contract.id, body) : await contractApi.create(body);
      onSaved(saved, editing);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  return <><FormShell title={editing ? 'Editar contrato' : 'Nuevo contrato'} size="lg" intro={locked ? 'Este contrato tiene mensualidades registradas. Podés habilitar la corrección de fechas; los movimientos existentes se conservan.' : 'Seleccioná una propiedad y uno o varios inquilinos. Los importes se guardan sin modificar mensualidades anteriores.'} busy={busy} error={error || checkError} onClose={onClose} onSubmit={submit} submitDisabled={!checked} submitLabel={editing ? 'Guardar cambios' : 'Crear contrato'}>{checking && <Loading label="Consultando mensualidades del contrato…" />}{checkError && <Button type="button" variant="secondary" onClick={() => setCheckVersion((value) => value + 1)}>Reintentar verificación</Button>}{locked&&checked&&<div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm"><p>La corrección de fechas no modifica las mensualidades ya registradas. Las nuevas fechas deben comprender sus períodos y vencimientos.</p><Button type="button" variant="secondary" disabled={busy} onClick={()=>setEditDates(!editDates)}>{editDates?'Bloquear fechas':'Habilitar edición de fechas'}</Button></div>}<Field id="contract-property" label="Propiedad"><SearchSelect id="contract-property" label="Propiedad" options={propertyOptions} value={values.property_id} disabled={frozen} onChange={property_id => setValues(current => ({...current, property_id}))} placeholder="Seleccioná una propiedad" searchLabel="Buscar propiedad por dirección o nombre"/>{!properties.length && <p className="mt-2 text-xs text-muted">Primero incorporá una propiedad desde la sección Propiedades.</p>}</Field><div className="flex justify-end"><Button type="button" variant="ghost" disabled={frozen} onClick={()=>setNewPerson('tenants')}>+ Crear inquilino sin salir</Button></div><fieldset className="rounded-xl border border-slate-200 p-4"><legend className="px-1 text-sm font-medium">Inquilinos · {values.tenant_ids.length} seleccionados</legend><SearchInput id="contract-tenant-search" value={tenantSearch} onChange={setTenantSearch} placeholder="Buscar personas por nombre o DNI…" /><div className="mt-3 max-h-44 space-y-1 overflow-y-auto">{visiblePeople.map((person) => <label key={person.id} className={`flex items-center gap-3 rounded-lg px-2 py-2 text-sm ${values.tenant_ids.includes(person.id) ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}><input type="checkbox" checked={values.tenant_ids.includes(person.id)} onChange={() => selectTenant(person.id)} disabled={frozen} className="size-4 shrink-0 accent-brand" /><span className="flex-1">{personName(person)}{person.dni && <span className="ml-2 text-xs text-muted">DNI {person.dni}</span>}</span></label>)}{!visiblePeople.length && <p className="py-3 text-xs text-muted">{people.length ? 'No hay personas que coincidan con la búsqueda.' : 'Primero agregá un contacto desde Inquilinos.'}</p>}</div>{values.tenant_ids.length > 0 && <div className="mt-4"><Field id="contract-primary" label="Inquilino principal"><SearchSelect id="contract-primary" label="Inquilino principal" searchable={false} options={sortedPeople.filter(person => values.tenant_ids.includes(person.id)).map(person => ({value:person.id,label:personName(person)}))} value={values.tenant_id} disabled={frozen} onChange={tenant_id => setValues(current => ({...current,tenant_id}))} searchLabel="Buscar inquilino principal"/></Field></div>}</fieldset><div className="grid gap-5 sm:grid-cols-2"><TextField id="contract-start" label="Fecha de inicio" type="date" required {...props('start_date', busy || !checked || (locked && !editDates))} /><TextField id="contract-end" label="Fecha de finalización" type="date" required {...props('end_date', busy || !checked || (locked && !editDates))} /><TextField moneyInput id="contract-initial" label="Alquiler inicial" inputMode="decimal" required hint="Usá coma para los centavos." {...props('initial_rent')} /><TextField moneyInput id="contract-current" label="Alquiler vigente" inputMode="decimal" required hint="Se aplica a nuevas mensualidades, sin recalcular las existentes." {...props('current_rent')} /><Field id="contract-currency" label="Moneda"><select id="contract-currency" className={inputClasses} {...props('currency', frozen)}>{currencies.map((currency) => <option key={currency} value={currency}>{currency}</option>)}</select></Field><TextField id="contract-frequency" label="Ajustes cada (meses)" type="number" min={1} step={1} max={2147483647} hint="Opcional. Dejá vacío si no hay frecuencia definida." {...props('adjustment_frequency_months')} /><Field id="contract-index" label="Índice para aumentar el alquiler"><select id="contract-index" value={indexMode} disabled={busy} className={inputClasses} onChange={(event) => { const mode = event.target.value; setIndexMode(mode); setIndexPercentage(''); setValues((current) => ({ ...current, adjustment_index: mode === 'other' ? '' : mode })); }}><option value="">Sin índice definido</option>{indices.map((index) => <option key={index} value={index}>{index}</option>)}<option value="other">Otro índice</option></select>{['IPC','ICL'].includes(indexMode)&&<p className="mt-2 text-xs text-muted">El índice oficial se consulta al aplicar el aumento desde el contrato guardado.</p>}</Field><TextField id="contract-index-percentage" label="Aumento del alquiler calculado (%)" value={indexPercentage} readOnly placeholder="Consultá el índice" />{['IPC','ICL'].includes(indexMode)&&<IndexEstimate key={indexMode} kind={indexMode} amount={values.initial_rent} currency={values.currency} startDate={values.start_date} onPercentage={setIndexPercentage}/>}{indexMode === 'other' && <TextField id="contract-custom-index" label="Nombre del índice" maxLength={50} required {...props('adjustment_index')} />}<Field id="contract-status" label="Estado"><select id="contract-status" className={inputClasses} {...props('status')}>{Object.entries(CONTRACT_STATUSES).map(([value, status]) => <option key={value} value={value}>{status.label}</option>)}</select></Field></div><TextField id="contract-admin" label="Comisión de administración (%)" inputMode="decimal" hint="Porcentaje que cobra la inmobiliaria al propietario. Opcional." {...props('administration_percentage')} /><details open={values.guarantor_ids.length > 0} className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer text-sm font-semibold">Garantes · opcional</summary><p className="mt-3 text-xs leading-5 text-muted">Seleccioná contactos existentes. Podés cargar sus datos desde Personas / Inquilinos antes de asociarlos al contrato.</p><Button type="button" variant="ghost" disabled={frozen} onClick={()=>setNewPerson('guarantors')}>+ Crear garante</Button><div className="mt-3 max-h-40 overflow-y-auto">{sortedPeople.filter((person) => !values.tenant_ids.includes(person.id)).map((person) => <label key={person.id} className="flex items-center gap-3 py-2 text-sm"><input type="checkbox" disabled={frozen} checked={values.guarantor_ids.includes(person.id)} onChange={() => setValues({...values,guarantor_ids:values.guarantor_ids.includes(person.id) ? values.guarantor_ids.filter((id) => id!==person.id) : [...values.guarantor_ids,person.id]})} />{personName(person)} <span className="text-xs text-muted">{person.phone}</span></label>)}</div></details><div className="grid gap-5 sm:grid-cols-2"><Field id="contract-billing-cycle" label="Cómo se cuenta cada mes de alquiler"><select id="contract-billing-cycle" className={inputClasses} {...props('billing_cycle', frozen)}><option value="calendar">Mes calendario (del 1 al último día)</option><option value="anniversary">Desde el día de inicio (ej.: del 15 al 14)</option></select><p className="mt-2 text-xs leading-5 text-muted">Elegí según el contrato. Los períodos incompletos se calculan por días reales. El vencimiento de pago se configura aparte. Con mensualidades registradas, esta condición se conserva.</p></Field><TextField id="contract-payment-day" label="Día de vencimiento mensual" type="number" min={1} max={31} required {...props('payment_day')} /><Field id="contract-payment-method" label="Medio de pago habitual"><select id="contract-payment-method" className={inputClasses} {...props('payment_method')}><option value="">Sin definir</option><option value="transfer">Transferencia</option><option value="cash">Efectivo</option><option value="other">Otro</option></select></Field><Field id="contract-midperiod-rule" label="¿Cómo cobrás el mes en que aumenta el alquiler?"><SearchSelect id="contract-midperiod-rule" label="¿Cómo cobrás el mes en que aumenta el alquiler?" searchable={false} tooltipsOnly options={midperiodOptions} value={values.adjustment_billing_treatment} disabled={busy} onChange={adjustment_billing_treatment => setValues(current => ({...current, adjustment_billing_treatment}))}/><p className="mt-2 text-xs text-muted">Elegí lo acordado en el contrato. “Mes de alquiler” es el que definiste arriba: mes calendario o desde el día de inicio.</p></Field><TextField id="contract-next-adjustment" label="Próximo aumento (opcional)" type="date" {...props('next_adjustment_date')} /><TextField id="contract-fixed-percentage" label="Aumento fijo pactado (%) · opcional" inputMode="decimal" {...props('fixed_adjustment_percentage')} /></div><details className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer text-sm font-semibold">Depósito y firma · opcionales</summary><div className="mt-4 grid gap-5 sm:grid-cols-2"><TextField moneyInput id="contract-deposit" label="Depósito de garantía" inputMode="decimal" {...props('deposit_amount')} /><TextField id="contract-signed-date" label="Fecha de firma" type="date" {...props('signed_date')} /></div></details><details className="rounded-xl border border-slate-200 p-4"><summary className="cursor-pointer text-sm font-semibold">Cuenta para cobrar el alquiler · opcional</summary><p className="mt-3 text-xs leading-5 text-muted">Es la cuenta que se indicará al inquilino. La cuenta del propietario para recibir transferencias se carga en su ficha.</p><div className="mt-4 grid gap-4 sm:grid-cols-2"><TextField id="contract-collection-alias" label="Alias de cobro" maxLength={100} {...props('collection_alias')} /><TextField id="contract-collection-cbu" label="CBU de cobro" maxLength={22} {...props('collection_cbu')} /></div></details><Field id="contract-notes" label="Notas"><textarea id="contract-notes" rows={3} className={`${inputClasses} resize-y`} {...props('notes')} /></Field><UtilityRulesEditor value={utilityRules} onChange={setUtilityRules} disabled={busy} id="contract-services"/><Button type="button" variant="secondary" disabled={busy||utilityRules.length>0||!properties.find(p=>p.id===Number(values.property_id))?.utility_rules?.length} onClick={()=>setUtilityRules(properties.find(p=>p.id===Number(values.property_id))?.utility_rules?.map(rule=>({...rule,auto_bill:false}))||[])}>Copiar condiciones de servicios de la propiedad</Button><p className="text-xs leading-5 text-muted">Confirmá las condiciones del contrato. Las instrucciones de este contrato son independientes; los servicios marcados para cobrar en la propiedad se suman a las nuevas mensualidades. Para reemplazar una configuración, quitá primero sus conceptos.</p></FormShell>{newPerson&&<PersonForm mode={newPerson} onClose={()=>setNewPerson(null)} onSaved={(person)=>{setPeople([...people,person]);setValues((current)=>newPerson==='guarantors'?{...current,guarantor_ids:[...current.guarantor_ids,person.id]}:{...current,tenant_ids:[...current.tenant_ids,person.id],tenant_id:current.tenant_id||person.id});setNewPerson(null);}}/>}</>;
}
