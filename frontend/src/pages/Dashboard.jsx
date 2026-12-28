import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownLeft, Clock3, BriefcaseBusiness, Receipt, ArrowRight, RefreshCw, Wallet } from 'lucide-react';
import { dashboardApi, reminderApi, propertyApi } from '../lib/api';
import Dialog from '../components/Dialog';
import DashboardBreakdown from '../components/DashboardBreakdown';
import { money, MONTHS, dateLabel } from '../lib/format';
import { propertyLabel, today } from '../components/RentalDialogs';
import { Alert, Button, Card, PageHeading, inputClasses } from '../components/ui';

const metrics = [
  { field: 'collections', label: 'Cobros recibidos', detail: 'Pagos registrados durante el mes', icon: ArrowDownLeft, tone: 'bg-emerald-50 text-brand' },
  { field: 'pending', label: 'Alquileres pendientes', detail: 'Saldo de mensualidades del período', icon: Clock3, tone: 'bg-amber-50 text-amber-700' },
  { field: 'administration_fees', label: 'Honorarios', detail: 'Administración en liquidaciones', icon: BriefcaseBusiness, tone: 'bg-blue-50 text-blue-700' },
  { field: 'expenses', label: 'Gastos del mes', detail: 'Gastos registrados en el período', icon: Receipt, tone: 'bg-slate-100 text-slate-600' },
];
function currentPeriod() {
  const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: 'numeric', timeZone: 'America/Argentina/Cordoba' }).formatToParts(new Date());
  return { year: parts.find((part) => part.type === 'year').value, month: String(Number(parts.find((part) => part.type === 'month').value)), currency: 'ARS' };
}
export default function Dashboard() {
  const [selected, setSelected] = useState(null);
  const [tasks, setTasks] = useState(null);
  const [tasksError, setTasksError] = useState(false);
  const [breakdown, setBreakdown] = useState(null);
  const [detailError, setDetailError] = useState('');
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailRetry, setDetailRetry] = useState(0);
  const [filters, setFilters] = useState(currentPeriod);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [yearInput, setYearInput] = useState(filters.year);
  useEffect(() => {
    const controller = new AbortController();
    setTasks(null); setTasksError(false);
    Promise.all([reminderApi.list(controller.signal), propertyApi.list(controller.signal)]).then(([reminders, properties]) => {
      setTasks(reminders.filter((r) => r.status === 'pending').sort((a, b) => a.due_date.localeCompare(b.due_date) || a.id - b.id).slice(0, 5).map((r) => ({ ...r, property: properties.find((p) => p.id === r.property_id) })));
    }).catch((failure) => { if (failure.name !== 'AbortError') setTasksError(true); });
    return () => controller.abort();
  }, [retry]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setData(null);
    dashboardApi(filters, controller.signal).then(setData).catch((failure) => {
      if (failure.name !== 'AbortError') setError(failure.message);
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [filters, retry]);
  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    setBreakdown(null); setDetailError(''); setDetailLoading(true);
    dashboardApi({ ...filters, detail: selected }, controller.signal).then(setBreakdown).catch((failure) => {
      if (failure.name !== 'AbortError') setDetailError(failure.message);
    }).finally(() => { if (!controller.signal.aborted) setDetailLoading(false); });
    return () => controller.abort();
  }, [selected, filters, detailRetry]);
  const setFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  const applyYear = () => {
    const year = Number(yearInput);
    if (Number.isInteger(year) && year >= 1 && year <= 9998) setFilter('year', String(year));
    else setYearInput(filters.year);
  };
  const yearKey = (event) => { if (event.key === 'Enter') { event.preventDefault(); event.target.blur(); } };
  return <><PageHeading eyebrow="Vista general" title="Tu negocio, en perspectiva." description="Los números que necesitás para acompañar cada decisión."><Button variant="secondary" onClick={() => setRetry((value) => value + 1)} disabled={loading}><RefreshCw size={16} className={loading ? 'motion-safe:animate-spin' : ''} />Actualizar</Button></PageHeading><div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold">Resumen financiero</p><p className="mt-1 text-xs text-muted">Seleccioná el período y la moneda</p></div><div className="flex flex-nowrap items-center gap-2 overflow-x-auto"><label className="sr-only" htmlFor="dashboard-month">Mes</label><select id="dashboard-month" value={filters.month} onChange={(event) => setFilter('month', event.target.value)} className={`${inputClasses} w-auto min-w-32 py-2.5`}>{MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}<option value="all">Todos los meses</option></select><label className="sr-only" htmlFor="dashboard-year">Año</label><input id="dashboard-year" type="number" min={1} max={9998} value={yearInput} onChange={(event) => setYearInput(event.target.value)} onBlur={applyYear} onKeyDown={yearKey} className={`${inputClasses} w-24 py-2.5`} /><label className="sr-only" htmlFor="dashboard-currency">Moneda</label><select id="dashboard-currency" value={filters.currency} onChange={(event) => setFilter('currency', event.target.value)} className={`${inputClasses} w-24 py-2.5`}><option value="ARS">ARS</option><option value="USD">USD</option><option value="EUR">EUR</option></select></div></div>{error && <div className="mb-6"><Alert>{error}</Alert></div>}<div aria-busy={loading} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(({ field, label, detail, icon: Icon, tone }) => <button key={field} type="button" disabled={loading || !!error || !data} onClick={() => setSelected(field)} aria-haspopup="dialog" className="rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-xs transition-colors hover:border-emerald-300 hover:bg-emerald-50/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait"><div className="mb-5 flex items-center justify-between gap-3"><p className="text-xs font-medium text-muted">{label}</p><span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={19} strokeWidth={1.7} /></span></div>{loading ? <div className="h-9 w-36 rounded-lg bg-slate-100 motion-safe:animate-pulse" /> : <p className="break-words text-2xl font-semibold tracking-tight" title={money(data?.[field], filters.currency)}>{money(data?.[field], filters.currency)}</p>}<p className="mt-3 text-[11px] leading-5 text-muted">{detail}</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand">Ver detalle<ArrowRight size={13}/></span></button>)}</div><div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_1.35fr]"><Card className="p-6"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-brand"><Wallet size={19}/></span><div><h2 className="text-base font-semibold">Pendiente de transferir a propietarios</h2><p className="mt-1 text-xs text-muted">Liquidaciones · {filters.month === 'all' ? 'todo el año' : MONTHS[Number(filters.month)-1]} {filters.year}</p></div></div><p className="mt-5 text-2xl font-semibold">{loading ? '…' : error ? 'No disponible' : money(data?.pending_owner_transfers, filters.currency)}</p><Link to={filters.month === 'all' ? '/liquidaciones' : `/liquidaciones?period=${filters.year}-${String(filters.month).padStart(2,'0')}&currency=${filters.currency}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">{filters.month === 'all' ? 'Ver liquidaciones por mes' : 'Ver detalle'} <ArrowRight size={15}/></Link></Card><Card className="p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-semibold">Pendientes para atender</h2><p className="mt-1 text-xs text-muted">Vencidos y próximos · todas las fechas</p></div><Link to="/alertas" className="inline-flex items-center gap-1 text-sm font-semibold text-brand">Ver todos <ArrowRight size={15}/></Link></div>{tasksError ? <p className="mt-5 text-sm text-red-700">No se pudieron cargar los pendientes. <button type="button" className="underline" onClick={()=>setRetry(value=>value+1)}>Reintentar</button></p> : !tasks ? <p className="mt-5 text-sm text-muted" role="status">Cargando pendientes…</p> : !tasks.length ? <p className="mt-5 text-sm text-muted">No hay pendientes abiertos.</p> : <div className="mt-4 divide-y divide-slate-100">{tasks.map(task=><Link key={task.id} to={`/alertas?ficha=${task.id}`} className="flex items-start justify-between gap-3 py-3 hover:text-brand"><div><p className="text-sm font-semibold">{task.title}</p>{task.property&&<p className="mt-1 text-xs text-muted">{propertyLabel(task.property)}</p>}</div><span className={`shrink-0 text-xs ${task.due_date < today() ? 'font-semibold text-red-700' : 'text-muted'}`}>{task.due_date < today() ? 'Vencido · ' : task.due_date === today() ? 'Hoy · ' : ''}{dateLabel(task.due_date)}</span></Link>)}</div>}</Card></div>{selected && <Dialog title={metrics.find((metric) => metric.field === selected)?.label} size="lg" onClose={() => setSelected(null)}><div className="space-y-5 p-5 sm:p-6"><p className="text-sm text-muted">{filters.month === 'all' ? 'Todos los meses' : MONTHS[Number(filters.month)-1]} {filters.year} · {filters.currency}</p>{detailLoading ? <p role="status" className="py-10 text-center text-sm text-muted">Cargando detalle…</p> : detailError ? <div className="space-y-3"><Alert>{detailError}</Alert><Button variant="secondary" onClick={() => setDetailRetry((value) => value + 1)}>Reintentar</Button></div> : breakdown && <><div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 p-4"><span className="text-sm text-muted">{breakdown.rows.length} registros</span><strong className="text-xl">{money(breakdown[selected], filters.currency)}</strong></div><DashboardBreakdown key={`${selected}-${filters.year}-${filters.month}-${filters.currency}`} rows={breakdown.rows} field={selected} filters={filters} onChanged={() => { setRetry((value) => value + 1); setDetailRetry((value) => value + 1); }}/><div className="flex justify-end"><Button variant="secondary" onClick={() => setSelected(null)}>Cerrar</Button></div></>}</div></Dialog>}</>;
}
