import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { normalizeSearch } from '../lib/format';
import { inputClasses } from './ui';

export default function SearchSelect({ id, options, value, disabled, label, onChange, placeholder = 'Seleccionar…', searchLabel = 'Buscar opción', emptyMessage = 'No hay coincidencias.', searchable = true, tooltipsOnly = false }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [previewValue, setPreviewValue] = useState(value);
  const root = useRef(null);
  const trigger = useRef(null);
  const searchInput = useRef(null);
  const menu = useRef(null);
  const listId = useId();
  const selected = options.find(option => String(option.value) === String(value));
  const preview = options.find(option => String(option.value) === String(previewValue));
  const matches = options.filter(option => normalizeSearch(`${option.label} ${option.detail || ''}`).includes(normalizeSearch(search)));
  useEffect(() => {
    if (!open) return;
    // A blur can have no relatedTarget (e.g. scrollbar/window focus). It is
    // not evidence of an outside click and must not remove pending options.
    const outside = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    const frame = requestAnimationFrame(() => menu.current?.scrollIntoView({ block: 'nearest' }));
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('focusin', outside); };
  }, [open]);
  const choose = option => { onChange(String(option.value)); setOpen(false); setSearch(''); trigger.current?.focus(); };
  const close = () => { setOpen(false); trigger.current?.focus(); };
  return <div ref={root} className="min-w-0" onKeyDown={event => {
    if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); close(); }
  }}>
    <button id={id} ref={trigger} type="button" disabled={disabled} aria-label={label} aria-expanded={open && !disabled} aria-controls={listId}
      className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border bg-white px-3.5 py-3 text-left text-sm shadow-xs transition-colors hover:border-emerald-400 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/15 disabled:opacity-50 ${open ? 'border-brand ring-3 ring-brand/10' : 'border-slate-200'}`}
      onClick={() => { setOpen(current => !current); setSearch(''); setPreviewValue(value); }}
      onKeyDown={event => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); requestAnimationFrame(() => (searchable ? searchInput.current : root.current?.querySelector('[data-select-option]'))?.focus()); } }}>
      <span className={`min-w-0 break-words ${selected ? 'font-medium text-ink' : 'text-slate-400'}`}>{selected?.label || placeholder}</span>
      <ChevronDown size={17} aria-hidden="true" className={`shrink-0 text-brand transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
    {open && !disabled && <div ref={menu} id={listId} className="mt-2 overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-lg shadow-emerald-950/5">
      {searchable && <div className="border-b border-emerald-100 bg-emerald-50/60 p-3">
        <div className="relative"><Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-brand" />
          <input ref={searchInput} type="search" aria-label={searchLabel} placeholder={searchLabel} className={`${inputClasses} pl-9`} value={search} onChange={event => setSearch(event.target.value)} onKeyDown={event => {
            if (event.key === 'Enter') { event.preventDefault(); if (matches.length === 1) choose(matches[0]); }
            if (event.key === 'ArrowDown') { event.preventDefault(); root.current?.querySelector('[data-select-option]')?.focus(); }
          }} />
        </div>
      </div>}
      {!tooltipsOnly && preview?.help && <div role="status" className="border-b border-emerald-100 bg-emerald-50/60 px-4 py-3 text-xs leading-5 text-emerald-950"><p className="font-semibold">Cómo se aplica esta opción</p><p className="mt-1">{preview.help}</p></div>}
      <div className="max-h-52 overflow-y-auto overscroll-contain p-1.5" role="group" aria-label={label}>
        {matches.map(option => { const active = String(option.value) === String(value); return <button key={option.value} data-select-option type="button" aria-pressed={active} title={tooltipsOnly ? [option.detail, option.help].filter(Boolean).join("\n\n") : undefined}
          className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-emerald-50 focus-visible:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-brand ${active ? 'bg-emerald-50 font-semibold text-brand' : 'text-ink'}`}
          onKeyDown={event => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); const sibling = event.key === 'ArrowDown' ? event.currentTarget.nextElementSibling : event.currentTarget.previousElementSibling; sibling?.focus(); } }}
          onMouseEnter={() => setPreviewValue(option.value)} onFocus={() => setPreviewValue(option.value)} onClick={() => choose(option)}>
          <span className="min-w-0 flex-1 break-words">{option.label}{!tooltipsOnly && option.detail && <span className="mt-0.5 block text-xs font-normal text-muted">{option.detail}</span>}</span>
          {active && <Check size={17} aria-hidden="true" className="shrink-0" />}
        </button>; })}
        {!matches.length && <p className="px-3 py-5 text-center text-xs text-muted">{emptyMessage}</p>}
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2 text-[11px] text-muted"><span>{matches.length} opciones</span><button type="button" className="rounded px-2 py-1 font-semibold text-brand hover:bg-emerald-50" onClick={close}>Cerrar</button></div>
    </div>}
  </div>;
}
