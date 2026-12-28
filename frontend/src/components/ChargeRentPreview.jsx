import { useCallback, useEffect } from 'react';
import { api } from '../lib/api';
import useApiData from '../hooks/useApiData';
import { BillingPreview } from './OfficialAdjustmentFields';
import { Alert, Button } from './ui';

export default function ChargeRentPreview({ contract, year, month, onCalculated }) {
  const loader = useCallback(signal => api(`/contracts/${contract.id}/rent-calculation?${new URLSearchParams({year,month,currency:contract.currency})}`, { signal }), [contract.id,year,month,contract.currency]);
  const { data, loading, error, reload } = useApiData(loader);
  useEffect(() => { onCalculated?.(data); }, [data, onCalculated]);
  return <div className="rounded-xl bg-emerald-50 p-4">
    {loading?<p className="text-xs text-muted" role="status">Calculando alquiler según contrato y aumentos…</p>:error?<><Alert>{error}</Alert><Button type="button" variant="ghost" onClick={reload}>Reintentar</Button></>:<BillingPreview billing={data} currency={contract.currency}/>}
  </div>;
}
