import { useEffect, useId, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button } from './ui';

const openDialogs = [];
let originalOverflow = '';
let dialogTrail = [];
const trailListeners = new Set();
const subscribeTrail = listener => { trailListeners.add(listener); return () => trailListeners.delete(listener); };
const getTrail = () => dialogTrail;
const publishTrail = () => { for (const listener of trailListeners) listener(); };


export default function Modal({ title, children, onClose, busy = false, placement = 'center', dark = false, size = 'md' }) {
  const titleId = useId();
  const panel = useRef(null);
  const trail = useSyncExternalStore(subscribeTrail, getTrail, getTrail);
  const label = typeof title === 'string' ? title : 'Ventana';
  const closeRef = useRef(onClose);
  const busyRef = useRef(busy);
  closeRef.current = onClose;
  busyRef.current = busy;
  useEffect(() => {
    const previous = document.activeElement;
    if (!openDialogs.length) originalOverflow = document.body.style.overflow;
    openDialogs.push(titleId);
    dialogTrail = [...dialogTrail, { id: titleId, label, close: () => closeRef.current(), isBusy: () => busyRef.current }];
    publishTrail();
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    const handleKey = (event) => {
      if (openDialogs.at(-1) !== titleId) return;
      if (event.key === 'Escape' && !busyRef.current) closeRef.current();
      if (event.key !== 'Tab') return;
      const items = [...panel.current.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]')];
      const first = items[0], last = items.at(-1);
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.current)) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      const index = openDialogs.indexOf(titleId);
      if (index >= 0) openDialogs.splice(index, 1);
      dialogTrail = dialogTrail.filter(item => item.id !== titleId);
      publishTrail();
      if (!openDialogs.length) document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', handleKey);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [titleId]);

  return createPortal(<div className={`fixed inset-0 z-50 flex bg-ink/45 backdrop-blur-xs ${placement === 'left' ? 'items-stretch justify-start' : 'items-center justify-center p-3 sm:p-6'}`} onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}><section ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={`flex flex-col shadow-2xl outline-none ${placement === 'left' ? 'h-full w-72' : `max-h-[calc(100dvh-1.5rem)] w-full rounded-2xl ${size === 'xl' ? 'max-w-6xl' : size === 'lg' ? 'max-w-3xl' : 'max-w-xl'}`} ${dark ? 'bg-ink text-white' : 'bg-white text-ink'}`}><div className={`flex items-center justify-between gap-3 border-b px-6 py-5 ${dark ? 'border-white/10' : 'border-slate-100'}`}><h2 id={titleId} className="text-lg font-semibold">{title}</h2><button type="button" className={`rounded-lg p-2 ${dark ? 'text-slate-400 hover:bg-white/10' : 'text-muted hover:bg-slate-100'}`} onClick={onClose} disabled={busy} aria-label="Cerrar ventana"><X size={20} /></button></div>{trail.findIndex(item=>item.id===titleId)>0&&<nav aria-label="Ruta de ventanas" className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-slate-100 bg-slate-50 px-6 py-3 text-xs">{trail.slice(0,trail.findIndex(item=>item.id===titleId)+1).map((item,index,items)=><span key={item.id} className="inline-flex items-center gap-2">{index>0&&<span aria-hidden="true" className="text-slate-400">›</span>}{index===items.length-1?<span aria-current="page" className="font-semibold text-ink">{item.label}</span>:<button type="button" className="font-semibold text-brand underline underline-offset-2" disabled={trail.slice(index+1).some(entry=>entry.isBusy())} onClick={()=>{const descendants=dialogTrail.slice(dialogTrail.findIndex(entry=>entry.id===item.id)+1);if(!descendants.some(entry=>entry.isBusy()))[...descendants].reverse().forEach(entry=>entry.close());}}>{item.label}</button>}</span>)}</nav>}<div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div></section></div>, document.body);
}


export function ConfirmModal({ title, children, onClose, onConfirm, busy = false, confirmLabel = 'Confirmar', busyLabel = 'Guardando…', cancelLabel = 'Volver', size = 'md' }) {
  return <Modal title={title} onClose={onClose} busy={busy} size={size}><div className="space-y-4 p-6">{children}<div className="flex flex-wrap justify-end gap-3"><Button type="button" variant="secondary" disabled={busy} onClick={onClose}>{cancelLabel}</Button><Button type="button" disabled={busy} onClick={onConfirm}>{busy ? busyLabel : confirmLabel}</Button></div></div></Modal>;
}

export function SuccessModal({ title, children, onClose, closeLabel = 'Entendido', size = 'md' }) {
  return <Modal title={title} onClose={onClose} size={size}><div className="space-y-4 p-6"><div role="status" className="space-y-3">{children}</div><div className="flex justify-end"><Button type="button" onClick={onClose}>{closeLabel}</Button></div></div></Modal>;
}
