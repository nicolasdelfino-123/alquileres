import { personName } from '../lib/format';
import SearchSelect from './SearchSelect';

export default function OwnerPicker({ people, ...props }) {
  const options = [...people].sort((a, b) => personName(a).localeCompare(personName(b), 'es', { sensitivity: 'base' }) || a.id - b.id)
    .map(person => ({ value: person.id, label: personName(person), detail: person.dni ? `DNI ${person.dni}` : '' }));
  return <SearchSelect {...props} options={options} placeholder="Seleccionar propietario…" searchLabel="Buscar propietario por nombre o DNI" emptyMessage="No hay propietarios que coincidan." />;
}
