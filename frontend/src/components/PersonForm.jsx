import { useState } from 'react';
import PhoneField from './PhoneField';
import { personApi } from '../lib/api';
import { FormShell, TextField } from './EntityUI';
import { Button, Field, inputClasses } from './ui';

const fields = ['first_name', 'last_name', 'dni', 'cuit_cuil', 'phone', 'email', 'address', 'bank_alias', 'cbu', 'notes', 'occupation', 'employer', 'work_phone', 'bank_name', 'bank_holder'];
export default function PersonForm({ person, mode, onClose, onSaved, onAddProperty }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((field) => [field, person?.[field] || (field === 'phone' || field === 'work_phone' ? '+549' : '')])));
  const [registrationRole, setRegistrationRole] = useState(person ? (person.registration_role || '') : mode === 'owners' ? 'owner' : mode === 'guarantors' ? 'guarantor' : 'tenant');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [cbuTouched, setCbuTouched] = useState(false);
  const cbuError = values.cbu.trim() && !/^[0-9]{22}$/.test(values.cbu.trim()) ? 'El CBU debe tener 22 números, sin espacios ni guiones.' : '';
  const editing = Boolean(person);
  const change = (event) => { const {name, value} = event.target; setValues(current => ({...current, [name]:value})); setFieldErrors(current => ({...current, [name]:undefined})); setError(''); };
  const props = (name) => ({ name, value: values[name], onChange: change, disabled: busy,
    'aria-invalid': Boolean(fieldErrors[name]), 'aria-describedby': fieldErrors[name] ? `person-${name}-error` : undefined,
    hint: fieldErrors[name] ? <span id={`person-${name}-error`} className="text-red-700">{fieldErrors[name]}</span> : undefined,
    onInvalid: event => { const message = event.target.validity.valueMissing ? 'Completá este campo.' : event.target.validationMessage; setFieldErrors(current => ({...current, [name]:message})); setError('Revisá el campo marcado antes de guardar.'); },
  });
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!values.first_name.trim() || !values.last_name.trim()) { setFieldErrors({first_name: !values.first_name.trim() ? 'Ingresá el nombre.' : undefined, last_name: !values.last_name.trim() ? 'Ingresá el apellido.' : undefined}); setError('Completá el nombre y el apellido para guardar el contacto.'); return; }
    if (cbuError) {
      setCbuTouched(true);
      setFieldErrors({cbu:cbuError}); setError(cbuError);
      const input = event.currentTarget.elements.namedItem('cbu');
      input.closest('details').open = true;
      input.focus(); return;
    }
    const body = Object.fromEntries(fields.map((field) => [field, (['phone', 'work_phone'].includes(field) && values[field].trim() === '+549') ? null : values[field].trim() || null]));
    body.registration_role = registrationRole || null;
    setBusy(true); setError(''); setFieldErrors({});
    try {
      const saved = editing ? await personApi.update(person.id, body) : await personApi.create(body);
      onSaved(saved, editing);
    } catch (failure) { setFieldErrors(failure.fields || {}); setError(failure.message.includes('viola una restricción') ? 'No se pudo guardar el contacto por un conflicto con los datos existentes. Revisá si el DNI ya está cargado. Si no completaste DNI, intentá nuevamente y, si se repite, solicitá una revisión del sistema.' : failure.message); }
    finally { setBusy(false); }
  };
  const title = editing ? 'Editar contacto' : mode === 'owners' ? 'Nuevo propietario' : mode === 'guarantors' ? 'Nuevo garante' : 'Nuevo inquilino';
  const intro = editing ? 'Los cambios de contacto también se reflejan en sus propiedades y contratos.' : mode === 'owners' ? 'Primero guardá los datos de contacto. En el detalle podrás vincular sus propiedades y porcentajes.' : 'Guardá los datos de contacto. Luego podrás seleccionar a esta persona al crear un contrato.';
  return <FormShell title={title} intro={intro} onSubmit={submit} onClose={onClose} busy={busy} error={error} submitLabel={editing ? 'Guardar cambios' : 'Guardar contacto'} size="lg">
    <p className="text-xs text-muted">Solo nombre y apellido son obligatorios. Los demás datos pueden completarse después.</p>
    {onAddProperty && <Button type="button" disabled={busy} onClick={onAddProperty}>Agregar propiedad</Button>}
    <Field id="person-registration-role" label="Tipo de contacto"><select id="person-registration-role" className={inputClasses} value={registrationRole} disabled={busy} onChange={event => setRegistrationRole(event.target.value)}><option value="">Sin clasificar</option><option value="owner">Propietario</option><option value="tenant">Inquilino</option><option value="guarantor">Garante</option></select><p className="mt-2 text-xs text-muted">También aparecerá en las listas que correspondan a sus propiedades y contratos.</p></Field>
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
        <PhoneField id="person-phone" label="Teléfono" value={values.phone} disabled={busy} onChange={phone => setValues(current => ({...current, phone}))} />
        <TextField id="person-email" label="Correo electrónico" type="email" maxLength={150} autoComplete="email" {...props('email')} />
      </div>
      <TextField id="person-address" label="Dirección" maxLength={200} autoComplete="street-address" {...props('address')} />
    </fieldset>
    <details open={Boolean(person?.bank_alias || person?.cbu || person?.bank_name || person?.bank_holder)} className="rounded-xl border border-slate-200 p-4">
      <summary className="cursor-pointer text-sm font-semibold">Datos bancarios · opcionales</summary>
      <p className="mt-3 text-xs leading-5 text-muted">Cuenta de esta persona. Si es propietaria, sirve para indicar dónde entregarle su dinero.</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <TextField id="person-alias" label="Alias bancario" maxLength={100} {...props('bank_alias')} />
        <TextField id="person-cbu" label="CBU" maxLength={22} inputMode="numeric" {...props('cbu')} onBlur={() => setCbuTouched(true)} aria-invalid={Boolean(fieldErrors.cbu || cbuTouched && cbuError)} aria-describedby="person-cbu-hint" hint={<span id="person-cbu-hint" className={cbuTouched && cbuError ? 'text-red-700' : ''}>{fieldErrors.cbu || cbuTouched && cbuError ? fieldErrors.cbu || cbuError : '22 números, sin espacios ni guiones. Dejalo vacío si no lo tenés.'}</span>} />
        <TextField id="person-bank-name" label="Banco" maxLength={100} {...props('bank_name')} />
        <TextField id="person-bank-holder" label="Titular de la cuenta" maxLength={150} {...props('bank_holder')} />
      </div>
    </details>
    <details open={Boolean(person?.occupation || person?.employer || person?.work_phone)} className="rounded-xl border border-slate-200 p-4">
      <summary className="cursor-pointer text-sm font-semibold">Datos laborales · opcionales</summary>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <TextField id="person-occupation" label="Ocupación" maxLength={150} {...props('occupation')} />
        <TextField id="person-employer" label="Empleador" maxLength={150} {...props('employer')} />
        <PhoneField id="person-work-phone" label="Teléfono laboral" value={values.work_phone} disabled={busy} onChange={work_phone => setValues(current => ({...current, work_phone}))} />
      </div>
    </details>
    <Field id="person-notes" label="Notas · opcionales"><textarea id="person-notes" rows={3} className={`${inputClasses} resize-y`} {...props('notes')} /></Field>
  </FormShell>;
}
