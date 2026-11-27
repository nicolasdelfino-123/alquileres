import { useState } from 'react';
import { personApi } from '../lib/api';
import { FormShell, TextField } from './EntityUI';
import { Field, inputClasses } from './ui';

const fields = ['first_name', 'last_name', 'dni', 'cuit_cuil', 'phone', 'email', 'address', 'bank_alias', 'cbu', 'notes', 'occupation', 'employer', 'work_phone', 'bank_name', 'bank_holder'];
export default function PersonForm({ person, mode, onClose, onSaved }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((field) => [field, person?.[field] || ''])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cbuTouched, setCbuTouched] = useState(false);
  const cbuError = values.cbu.trim() && !/^[0-9]{22}$/.test(values.cbu.trim()) ? 'El CBU debe tener 22 números, sin espacios ni guiones.' : '';
  const editing = Boolean(person);
  const change = (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  const props = (name) => ({ name, value: values[name], onChange: change, disabled: busy });
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!values.first_name.trim() || !values.last_name.trim()) { setError('El nombre y el apellido son obligatorios.'); return; }
    if (cbuError) {
      setCbuTouched(true);
      const input = event.currentTarget.elements.namedItem('cbu');
      input.closest('details').open = true;
      input.focus(); return;
    }
    const body = Object.fromEntries(fields.map((field) => [field, values[field].trim() || null]));
    setBusy(true); setError('');
    try {
      const saved = editing ? await personApi.update(person.id, body) : await personApi.create(body);
      onSaved(saved, editing);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  const title = editing ? 'Editar contacto' : mode === 'owners' ? 'Nuevo propietario' : mode === 'guarantors' ? 'Nuevo garante' : 'Nuevo inquilino';
  const intro = editing ? 'Los cambios de contacto también se reflejan en sus propiedades y contratos.' : mode === 'owners' ? 'Primero guardá los datos de contacto. En el detalle podrás vincular sus propiedades y porcentajes.' : 'Guardá los datos de contacto. Luego podrás seleccionar a esta persona al crear un contrato.';
  return <FormShell title={title} intro={intro} onSubmit={submit} onClose={onClose} busy={busy} error={error} submitLabel={editing ? 'Guardar cambios' : 'Guardar contacto'} size="lg">
    <p className="text-xs text-muted">Solo nombre y apellido son obligatorios. Los demás datos pueden completarse después.</p>
    <fieldset className="space-y-4">
      <legend className="mb-4 text-sm font-semibold">Identificación</legend>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField id="person-first-name" label="Nombre *" required maxLength={100} pattern=".*\S.*" title="Ingresá el nombre; no puede contener solo espacios." autoComplete="given-name" {...props('first_name')} />
        <TextField id="person-last-name" label="Apellido *" required maxLength={100} pattern=".*\S.*" title="Ingresá el apellido; no puede contener solo espacios." autoComplete="family-name" {...props('last_name')} />
        <TextField id="person-dni" label="DNI · opcional" maxLength={20} {...props('dni')} />
        <TextField id="person-cuit" label="CUIT / CUIL · opcional" maxLength={20} {...props('cuit_cuil')} />
      </div>
    </fieldset>
    <fieldset className="space-y-4 border-t border-slate-100 pt-5">
      <legend className="text-sm font-semibold">Contacto · opcional</legend>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField id="person-phone" label="Teléfono" type="tel" maxLength={30} autoComplete="tel" {...props('phone')} />
        <TextField id="person-email" label="Correo electrónico" type="email" maxLength={150} autoComplete="email" {...props('email')} />
      </div>
      <TextField id="person-address" label="Dirección" maxLength={200} autoComplete="street-address" {...props('address')} />
    </fieldset>
    <details open={Boolean(person?.bank_alias || person?.cbu || person?.bank_name || person?.bank_holder)} className="rounded-xl border border-slate-200 p-4">
      <summary className="cursor-pointer text-sm font-semibold">Datos bancarios · opcionales</summary>
      <p className="mt-3 text-xs leading-5 text-muted">Cuenta de esta persona. Si es propietaria, sirve para indicar dónde entregarle su dinero.</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <TextField id="person-alias" label="Alias bancario" maxLength={100} {...props('bank_alias')} />
        <TextField id="person-cbu" label="CBU" maxLength={22} inputMode="numeric" {...props('cbu')} onBlur={() => setCbuTouched(true)} aria-invalid={Boolean(cbuTouched && cbuError)} aria-describedby="person-cbu-hint" hint={<span id="person-cbu-hint" className={cbuTouched && cbuError ? 'text-red-700' : ''}>{cbuTouched && cbuError ? cbuError : '22 números, sin espacios ni guiones. Dejalo vacío si no lo tenés.'}</span>} />
        <TextField id="person-bank-name" label="Banco" maxLength={100} {...props('bank_name')} />
        <TextField id="person-bank-holder" label="Titular de la cuenta" maxLength={150} {...props('bank_holder')} />
      </div>
    </details>
    <details open={Boolean(person?.occupation || person?.employer || person?.work_phone)} className="rounded-xl border border-slate-200 p-4">
      <summary className="cursor-pointer text-sm font-semibold">Datos laborales · opcionales</summary>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <TextField id="person-occupation" label="Ocupación" maxLength={150} {...props('occupation')} />
        <TextField id="person-employer" label="Empleador" maxLength={150} {...props('employer')} />
        <TextField id="person-work-phone" label="Teléfono laboral" type="tel" maxLength={30} {...props('work_phone')} />
      </div>
    </details>
    <Field id="person-notes" label="Notas · opcionales"><textarea id="person-notes" rows={3} className={`${inputClasses} resize-y`} {...props('notes')} /></Field>
  </FormShell>;
}
