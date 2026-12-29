import { useEffect, useState } from 'react';
import { api, propertyApi, contractApi } from '../lib/api';
import { FormShell } from './EntityUI';
import { UtilityRulesEditor } from './UtilityRules';

export default function ChargeServiceEditor({ property, contract, onClose, onSaved }) {
  const [rules, setRules] = useState((contract || property).utility_rules || []);
  const [busy, setBusy] = useState(true), [error, setError] = useState(''), [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    if (contract) { setBusy(false); return; }
    const controller = new AbortController();
    api(`/reminders?property_id=${property.id}`, { signal: controller.signal }).then(alerts => {
      setRules(current => current.map(rule => {
        const owner = alerts.find(alert => alert.status === 'pending' && alert.source_key === `owner-service:${property.id}:${rule.service}`);
        const tenant = alerts.find(alert => alert.status === 'pending' && alert.source_key === `tenant-service:${property.id}:${rule.service}`);
        return { ...rule, create_owner_alert: !!owner, create_tenant_alert: !!tenant, alert_date: owner?.due_date || tenant?.due_date || '' };
      }));
      setBusy(false);
    }).catch(failure => { if (failure.name !== 'AbortError') { setError('No se pudieron cargar las alertas de servicios. Cerrá y volvé a intentar.'); setLoadFailed(true); setBusy(false); } });
    return () => controller.abort();
  }, [property.id, contract]);
  const submit = async event => {
    event.preventDefault(); if (busy) return;
    if (rules.some(rule => (rule.create_owner_alert || rule.create_tenant_alert) && !rule.alert_date)) { setError('Elegí la fecha de cada alerta.'); return; }
    const body = {
      utility_rules: rules.map(({create_owner_alert, create_tenant_alert, existing_owner_alert, existing_tenant_alert, alert_date, ...rule}) => rule),
      owner_service_alerts: rules.filter(rule => rule.create_owner_alert && rule.payer === 'owner' && rule.management === 'pay_deduct').map(rule => ({service: rule.service, date: rule.alert_date})),
      tenant_service_alerts: rules.filter(rule => rule.create_tenant_alert && rule.payer === 'tenant' && rule.management === 'direct').map(rule => ({service: rule.service, date: rule.alert_date})),
    };
    setBusy(true); setError('');
    try { onSaved(contract ? await contractApi.update(contract.id, {utility_rules: body.utility_rules}) : await propertyApi.update(property.id, body)); }
    catch (failure) { setError(failure.message); setBusy(false); }
  };
  return <FormShell title={contract ? "Configurar servicios del contrato" : "Configurar servicios de la propiedad"} size="lg" intro="Los cambios se guardan en la propiedad. Después revisá los importes de esta mensualidad antes de generarla." onClose={onClose} onSubmit={submit} busy={busy} error={error} submitDisabled={loadFailed} submitLabel="Guardar servicios"><UtilityRulesEditor id="charge-property-services" value={rules} onChange={setRules} disabled={busy} propertyBilling={!contract}/></FormShell>;
}
