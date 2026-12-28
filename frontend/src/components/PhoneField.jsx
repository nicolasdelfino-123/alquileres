import { useState } from 'react';
import { Field, inputClasses } from './ui';

const prefixes = ['+549'];

export default function PhoneField({ id, label, value, onChange, disabled }) {
  const [initial] = useState(() => {
    const raw = (value || '').trim();
    const prefix = prefixes.find(item => raw.startsWith(item)) || (raw.startsWith('+') ? 'other' : '+549');
    return { prefix, number: prefix === 'other' ? raw.slice(1) : raw.startsWith('+') ? raw.slice(prefix.length) : raw, custom: prefix === 'other' ? '+' : '' };
  });
  const [prefix, setPrefix] = useState(initial.prefix);
  const [number, setNumber] = useState(initial.number);
  const [custom, setCustom] = useState(initial.custom);
  const update = (nextPrefix, nextNumber, nextCustom) => {
    const code = nextPrefix === 'other' ? nextCustom : nextPrefix;
    onChange(nextNumber.trim() ? `${code}${nextNumber.trim()}` : '');
  };
  return <Field id={id} label={label} hint="Celular argentino: característica sin 0 y número sin 15. Ejemplo: 3511234567.">
    <div className="flex flex-wrap gap-2">
      <select aria-label={`Prefijo de ${label}`} className={`${inputClasses} !w-auto`} value={prefix} disabled={disabled} onChange={event => { const next = event.target.value; setPrefix(next); update(next, number, custom); }}>
        <option value="+549">Argentina +549</option><option value="other">Otro prefijo</option>
      </select>
      {prefix === 'other' && <input aria-label="Otro prefijo internacional" className={`${inputClasses} !w-28`} type="tel" placeholder="+código" value={custom} disabled={disabled} onChange={event => { setCustom(event.target.value); update(prefix, number, event.target.value); }} />}
      <input id={id} className={`${inputClasses} min-w-32 flex-1`} type="tel" value={number} disabled={disabled} placeholder="Característica y número" onChange={event => { setNumber(event.target.value); update(prefix, event.target.value, custom); }} />
    </div>
  </Field>;
}
