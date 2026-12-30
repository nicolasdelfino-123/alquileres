import calendar
from datetime import date, datetime
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from functools import wraps

from sqlalchemy import inspect, select
from sqlalchemy.exc import IntegrityError
from app.extensions import db
from app.models import (Person, Property, PropertyOwner, RentalContract, RentAdjustment,
                        RentCharge, RentPayment, OwnerSettlement, OwnerTransfer,
                        Expense, Document, Reminder, RentalContractTenant, SaleOperation, ContractGuarantor, UtilityBillingLine)
from app.models.common import business_today, ZERO, utcnow
from app.models.sales_workflow_model import SaleCommissionMovement
from app.repositories.management_repository import ManagementRepository as Repository


class APIError(ValueError):
    def __init__(self, message, status=400, fields=None):
        super().__init__(message)
        self.status = status
        self.fields = fields or {}


def transactional(function):
    @wraps(function)
    def wrapped(*args, **kwargs):
        try:
            result = function(*args, **kwargs)
            db.session.commit()
            return result
        except IntegrityError as error:
            db.session.rollback()
            # Handle both a pre-existing DNI and a concurrent duplicate insert.
            constraint = getattr(getattr(error.orig, 'diag', None), 'constraint_name', '') or ''
            detail = str(error.orig).lower()
            if (args and args[0] == 'persons') or kwargs.get('resource') == 'persons':
                if 'dni' in constraint or 'persons.dni' in detail or '(dni)' in detail:
                    message = "Ya existe una persona con ese DNI. Si es la misma persona, cerrá esta ventana y buscala en la lista del contrato; si no, corregí el DNI."
                    raise APIError(message, 409, {'dni': message}) from None
                raise APIError("No se pudo guardar el contacto por un conflicto con los datos existentes. Tus datos siguen en el formulario; intentá nuevamente y, si se repite, solicitá una revisión del sistema.", 409) from None
            raise APIError("La operación viola una restricción: duplicado, referencia o importe inválido", 409) from None
        except Exception:
            db.session.rollback()
            raise
    return wrapped


RESOURCES = {
    "persons": Person, "properties": Property, "property-owners": PropertyOwner,
    "contracts": RentalContract, "adjustments": RentAdjustment, "expenses": Expense,
    "documents": Document, "reminders": Reminder, "charges": RentCharge,
    "payments": RentPayment, "settlements": OwnerSettlement, "transfers": OwnerTransfer,
    "contract-tenants": RentalContractTenant, "sales": SaleOperation,
}
FINANCIAL = {RentCharge, RentPayment, OwnerSettlement, OwnerTransfer}
DEFAULTS = {
    Property: {"status": "available"}, PropertyOwner: {"ownership_percentage": Decimal("100.00")},
    RentalContract: {"currency": "ARS", "status": "active"},
    SaleOperation: {"currency": "ARS", "commission": ZERO, "status": "pending", "stage": "management"},
    Expense: {"currency": "ARS"}, Reminder: {"status": "pending"},
    RentCharge: {"other_charges": ZERO, "discounts": ZERO, "status": "pending"},
    OwnerSettlement: {"deductions": ZERO, "currency": "ARS", "status": "pending"},
}
READONLY = {"id", "created_at", "uploaded_at", "completed_at", "cancelled_at", "cancellation_reason", "confirmed_at", "source_key"}
ENUMS = {
    (Property, "operation_type"): {"alquiler", "venta"},
    (Property, "status"): {"available", "rented", "sold", "inactive"},
    (RentalContract, "status"): {"active", "expired", "terminated", "cancelled"},
    (SaleOperation, "status"): {"pending", "completed", "cancelled"},
    (SaleOperation, "stage"): {"management", "reservation", "contract", "sold", "deed", "cancelled"},
    (Reminder, "status"): {"pending", "completed", "cancelled"},
    (Expense, "responsible_party"): {"owner", "tenant", "agency"},
}
FOREIGN_MODELS = {"properties": Property, "persons": Person, "rental_contracts": RentalContract,
                  "rent_charges": RentCharge, "owner_settlements": OwnerSettlement, "rent_payments": RentPayment, "owner_transfers": OwnerTransfer, "sale_operations": SaleOperation, "sale_commission_movements": SaleCommissionMovement}


def money(value):
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def serialize(record):
    result = {}
    for column in inspect(type(record)).columns:
        if column.name == "password_hash":
            continue
        value = getattr(record, column.name)
        if isinstance(value, Decimal):
            value = str(value)
        elif isinstance(value, (date, datetime)):
            value = value.isoformat()
        result[column.name] = value
    if isinstance(record, RentalContract):
        result["tenant_ids"] = record.tenant_ids
        result["guarantor_ids"] = record.guarantor_ids
    if isinstance(record, Property):
        result["ownerships"] = [{"person_id": link.person_id, "ownership_percentage": str(link.ownership_percentage)} for link in record.owners]
    if isinstance(record, RentCharge):
        result.update(paid_amount=str(record.paid_amount), outstanding_balance=str(record.outstanding_balance), status=record.calculated_status, utility_lines=[serialize(line) for line in record.utility_lines])
    if isinstance(record, OwnerSettlement):
        result.update(transferred_amount=str(record.transferred_amount), outstanding_balance=str(record.outstanding_balance), status=record.calculated_status)
    return result


def get_record(model, identifier, lock=False):
    record = Repository.get(model, identifier, lock)
    if record is None:
        raise APIError("Registro no encontrado", 404)
    return record


def convert(column, value):
    if value is None:
        if not column.nullable:
            raise APIError(f"{column.name} es obligatorio")
        return None
    if column.name == "utility_rules":
        from app.services.utility_service import validate_rules
        return validate_rules(value)
    kind = column.type.python_type
    try:
        if kind is Decimal:
            if isinstance(value, bool):
                raise ValueError()
            converted = Decimal(str(value))
            if not converted.is_finite() or converted < 0:
                raise ValueError()
            scale = column.type.scale
            if converted != converted.quantize(Decimal(1).scaleb(-scale)):
                raise ValueError()
            if converted >= Decimal(10) ** (column.type.precision - scale):
                raise ValueError()
            return converted
        if kind is int:
            if isinstance(value, bool) or not isinstance(value, (int, str)):
                raise ValueError()
            return int(value)
        if kind is date:
            return date.fromisoformat(value)
        if kind is str:
            if not isinstance(value, str) or not value.strip():
                raise ValueError()
            value = value.strip()
            if getattr(column.type, "length", None) and len(value) > column.type.length:
                raise ValueError()
            return value
    except (ValueError, TypeError, InvalidOperation, OverflowError):
        raise APIError(f"Valor inválido para {column.name}") from None
    raise APIError(f"Campo no admitido: {column.name}")


def payload(model, data, extra_readonly=()):
    if not isinstance(data, dict):
        raise APIError("Se requiere un objeto JSON")
    columns = {c.name: c for c in inspect(model).columns}
    blocked = READONLY | set(extra_readonly)
    for key in data:
        if key not in columns or key in blocked:
            raise APIError(f"Campo no admitido: {key}")
    return {key: convert(columns[key], value) for key, value in data.items()}


def validate(record, creating=False, check_overlap=True):
    model = type(record)
    for column in inspect(model).columns:
        value = getattr(record, column.name)
        if value is None and not column.nullable and not column.primary_key and column.default is None:
            raise APIError(f"{column.name} es obligatorio")
        if value is not None:
            if column.type.python_type is Decimal:
                convert(column, value)
            for foreign_key in column.foreign_keys:
                # Composite payment FK also references charge.contract_id; it is
                # not a charge primary key. The service and DB check that pair.
                if foreign_key.column.name == "id":
                    foreign_model = FOREIGN_MODELS[foreign_key.column.table.name]
                    get_record(foreign_model, value)
    for (enum_model, field), options in ENUMS.items():
        if enum_model is model and getattr(record, field) not in options:
            raise APIError(f"Valor inválido para {field}; valores: {', '.join(sorted(options))}")
    if hasattr(record, "currency"):
        currency = record.currency
        if not currency or len(currency) != 3 or not currency.isascii() or not currency.isalpha() or currency != currency.upper():
            raise APIError("currency debe ser un código de tres letras mayúsculas")
    if isinstance(record, Property):
        for field in ("rooms", "bedrooms", "bathrooms", "total_area", "covered_area"):
            if getattr(record, field) is not None and getattr(record, field) < 0:
                raise APIError(f"{field} no puede ser negativo")
        if creating and record.status == 'rented':
            raise APIError('Primero guardá la propiedad y vinculá un contrato activo antes de marcarla como alquilada')
        if record.agency_ownership_percentage is not None and not 0 <= record.agency_ownership_percentage <= 100:
            raise APIError("La participación propia debe estar entre 0 y 100")
    if isinstance(record, Person) and record.dni:
        existing = db.session.scalar(select(Person.id).where(Person.dni == record.dni, Person.id != record.id)) if record.id is not None else db.session.scalar(select(Person.id).where(Person.dni == record.dni))
        if existing is not None:
            message = "Ya existe una persona con ese DNI. Si es la misma persona, usá su contacto existente; si no, corregí el DNI."
            raise APIError(message, 409, {'dni': message})
    if isinstance(record, Person) and record.registration_role not in (None, "owner", "tenant", "guarantor"):
        raise APIError("Rol de contacto inválido")
    if isinstance(record, Person) and record.cbu:
        import re
        if not re.fullmatch(r"\d{22}",record.cbu):
            raise APIError("El CBU debe tener 22 dígitos, sin espacios", fields={"cbu": "Ingresá los 22 números del CBU, sin espacios ni guiones, o dejalo vacío."})
    if isinstance(record, RentalContract):
        if (record.billing_cycle or 'calendar') not in {'calendar', 'anniversary'}:
            raise APIError('Elegí cobro por mes calendario o por aniversario del contrato')
        if record.adjustment_billing_treatment not in {None, 'prorate', 'whole_period', 'next_period'}:
            raise APIError('Tratamiento de aumentos dentro del período inválido')
        if record.collection_cbu:
            import re
            if not re.fullmatch(r"\d{22}",record.collection_cbu):
                raise APIError("El CBU de cobro debe tener 22 dígitos, sin espacios")
        if record.payment_day is not None and not 1 <= record.payment_day <= 31:
            raise APIError("El día de pago debe estar entre 1 y 31")
        if record.next_adjustment_date and not record.start_date <= record.next_adjustment_date <= record.end_date:
            raise APIError("El próximo ajuste debe estar dentro del contrato")
        if record.end_date <= record.start_date:
            raise APIError("end_date debe ser posterior a start_date")
        if record.administration_percentage is not None and record.administration_percentage > 100:
            raise APIError("administration_percentage debe estar entre 0 y 100")
        if record.adjustment_frequency_months is not None and record.adjustment_frequency_months <= 0:
            raise APIError("adjustment_frequency_months debe ser positivo")
        if check_overlap:
            from app.services.contract_service import ContractService
            ContractService.validate_overlap(record)
    if isinstance(record, PropertyOwner):
        get_record(Property, record.property_id, lock=True)
        if record.ownership_percentage > 100:
            raise APIError("ownership_percentage debe estar entre 0 y 100")
        with db.session.no_autoflush:
            owners = Repository.list(PropertyOwner, {"property_id": record.property_id})
            total = sum((o.ownership_percentage for o in owners if o.id != record.id), ZERO)
        if total + record.ownership_percentage > 100:
            raise APIError("La suma de porcentajes de propietarios supera 100")
    if isinstance(record, RentalContractTenant):
        contract = get_record(RentalContract, record.contract_id)
        get_record(Property, contract.property_id, lock=True)
        from app.services.contract_service import ContractService
        ContractService.validate_link(record)
    if isinstance(record, SaleOperation):
        from app.models.sales_workflow_model import SaleAllocation
        if record.id:
            amounts = db.session.scalars(select(SaleAllocation).where(SaleAllocation.sale_id == record.id)).all()
            movements = db.session.scalars(select(SaleCommissionMovement).where(SaleCommissionMovement.sale_id == record.id, SaleCommissionMovement.cancelled_at.is_(None))).all()
            if sum((a.amount for a in amounts), ZERO) + (record.agency_commission or ZERO) > record.commission or sum((m.amount for m in movements if m.kind == 'receipt'), ZERO) > record.commission:
                raise APIError('La comisión no puede ser menor al reparto o a los cobros registrados')
            if (record.status == 'cancelled' or record.stage == 'cancelled') and movements:
                raise APIError('Anulá los movimientos de comisión antes de cancelar la operación')
        if not record.property_id and not record.operation_description:
            raise APIError("Indicá una propiedad o una descripción de la operación")
        if (record.personal_commission or ZERO) + (record.agency_commission or ZERO) > record.commission:
            raise APIError("Las comisiones distribuidas no pueden superar la comisión total")
        if record.buyer_id is not None and record.buyer_id == record.seller_id:
            raise APIError("El comprador y el vendedor deben ser personas distintas")
        if record.commission > record.price:
            raise APIError("La comisión no puede superar el precio de venta")
        if record.status == "completed" and record.sale_date > business_today():
            raise APIError("Una compraventa completada no puede tener fecha futura")
    if isinstance(record, RentAdjustment):
        contract = get_record(RentalContract, record.contract_id)
        if not contract.start_date <= record.effective_date <= contract.end_date:
            raise APIError("El ajuste debe estar dentro de las fechas del contrato")
    if isinstance(record, Document) and record.sale_movement_id:
        movement = get_record(SaleCommissionMovement, record.sale_movement_id)
        if record.sale_id != movement.sale_id:
            raise APIError('El comprobante debe pertenecer a la misma operación')
    if isinstance(record, (Expense, Document, Reminder)) and record.property_id and record.contract_id:
        contract = get_record(RentalContract, record.contract_id)
        if contract.property_id != record.property_id:
            raise APIError("El contrato no corresponde a la propiedad")
    if isinstance(record, Document):
        if (record.period_year is None) != (record.period_month is None):
            raise APIError("Indicá año y mes del comprobante")
        if record.period_year is not None and (not 1 <= record.period_year <= 9999 or not 1 <= record.period_month <= 12):
            raise APIError("Período del comprobante inválido")
        for field, related_model in (("charge_id", RentCharge), ("payment_id", RentPayment), ("settlement_id", OwnerSettlement), ("transfer_id", OwnerTransfer)):
            identifier = getattr(record, field)
            if identifier:
                related = get_record(related_model, identifier)
                related_contract = related.contract_id if hasattr(related, "contract_id") else None
                if record.contract_id and related_contract and record.contract_id != related_contract:
                    raise APIError("El comprobante no corresponde al contrato indicado")
                related_property = related.property_id if hasattr(related, "property_id") else related.settlement.property_id if isinstance(related, OwnerTransfer) else related.contract.property_id
                if record.property_id and record.property_id != related_property:
                    raise APIError("El comprobante no corresponde a la propiedad indicada")
        import re
        if not (re.fullmatch(r'[a-f0-9]{32}\.(pdf|png|jpg)', record.file_path) or record.file_path.startswith('https://')):
            raise APIError("Adjuntá un archivo o ingresá un enlace HTTPS válido")
    if isinstance(record, Reminder):
        if record.responsible_person_id:
            get_record(Person, record.responsible_person_id)
        if record.priority and record.priority not in {"normal", "urgent"}:
            raise APIError("Prioridad inválida")
        if record.progress and record.progress not in {"pending", "in_progress", "recurring"}:
            raise APIError("Seguimiento inválido")
        record.completed_at = (record.completed_at or utcnow()) if record.status == "completed" else None


def filters_for(model, arguments):
    allowed = {"property_id", "contract_id", "person_id", "owner_id", "tenant_id", "charge_id", "settlement_id", "period_year", "period_month", "status", "currency", "buyer_id", "seller_id"}
    columns = {c.name: c for c in inspect(model).columns}
    filters = {}
    for key, value in arguments.items():
        if key not in allowed or key not in columns:
            raise APIError(f"Filtro no admitido: {key}")
        filters[key] = convert(columns[key], value)
    return filters


def lock_parent_properties(record, values):
    # Same lock order as payments: property, contract, dependent record.
    if isinstance(record, (RentalContract, PropertyOwner, SaleOperation)):
        for identifier in sorted(v for v in {record.property_id, values.get("property_id", record.property_id)} if v is not None):
            get_record(Property, identifier, lock=True)
    elif isinstance(record, RentalContractTenant):
        contract = get_record(RentalContract, record.contract_id)
        get_record(Property, contract.property_id, lock=True)
        get_record(RentalContract, contract.id, lock=True)


def extract_guarantors(data):
    if not isinstance(data, dict):
        raise APIError("Se requiere un objeto JSON")
    values = dict(data)
    identifiers = values.pop("guarantor_ids", None)
    if identifiers is not None:
        if not isinstance(identifiers, list) or len(identifiers) > 20:
            raise APIError("La lista de garantes no es válida")
        identifiers = [convert(Person.__table__.c.id, value) for value in identifiers]
        if any(value is None or value <= 0 for value in identifiers) or len(set(identifiers)) != len(identifiers):
            raise APIError("Garantes inválidos o duplicados")
        for identifier in identifiers:
            get_record(Person, identifier)
    return values, identifiers


def sync_guarantors(contract, identifiers):
    if identifiers is None:
        return
    if set(identifiers) & set(contract.tenant_ids):
        raise APIError("Un inquilino no puede ser garante del mismo contrato")
    if contract.charges and set(identifiers) != set(contract.guarantor_ids):
        raise APIError("Con mensualidades registradas se conserva la garantía del contrato", 409)
    existing = {link.person_id: link for link in contract.guarantor_links}
    for identifier, link in existing.items():
        if identifier not in identifiers:
            db.session.delete(link)
    for identifier in set(identifiers) - existing.keys():
        db.session.add(ContractGuarantor(contract=contract, person_id=identifier))
    db.session.flush()
    db.session.expire(contract, ["guarantor_links"])


def extract_ownerships(data):
    if not isinstance(data, dict):
        raise APIError("Se requiere un objeto JSON")
    values = dict(data)
    owners = values.pop("ownerships", None)
    if owners is not None:
        if not isinstance(owners, list) or len(owners) > 30:
            raise APIError("Lista de propietarios inválida")
        seen, total = set(), ZERO
        for owner in owners:
            if not isinstance(owner, dict) or set(owner) != {"person_id", "ownership_percentage"}:
                raise APIError("Completá persona y porcentaje para cada propietario")
            identifier = convert(Person.__table__.c.id, owner["person_id"])
            percentage = convert(PropertyOwner.__table__.c.ownership_percentage, owner["ownership_percentage"])
            if not identifier or identifier in seen or percentage is None or percentage <= 0:
                raise APIError("Propietario duplicado o participación inválida")
            get_record(Person, identifier)
            seen.add(identifier)
            total += percentage
        if total > 100:
            raise APIError("La suma de participaciones no puede superar el 100%")
    return values, owners


def sync_ownerships(record, owners):
    if owners is None:
        return
    for link in list(record.owners):
        db.session.delete(link)
    db.session.flush()
    for owner in owners:
        db.session.add(PropertyOwner(property_id=record.id, person_id=int(owner["person_id"]), ownership_percentage=Decimal(str(owner["ownership_percentage"]))))
    db.session.flush()
    db.session.expire(record, ["owners"])


def create_owner_service_alerts(record, services, tenant_services=None):
    if services is None and tenant_services is None:
        return
    services = services or []
    tenant_services = tenant_services or []
    def parse_alerts(items):
        if not isinstance(items, list) or len(items) > 40:
            raise APIError('Selección de alertas inválida')
        result = {}
        for item in items:
            if not isinstance(item, dict) or set(item) != {'service', 'date'} or not isinstance(item['service'], str):
                raise APIError('Indicá el servicio y la fecha de la alerta')
            try:
                result[item['service']] = date.fromisoformat(item['date'])
            except (TypeError, ValueError):
                raise APIError('Indicá una fecha válida para la alerta') from None
        return result
    services = parse_alerts(services)
    tenant_services = parse_alerts(tenant_services)
    from app.services.utility_service import SERVICES
    selected = {f'owner-service:{record.id}:{service}' for service in services} | {f'tenant-service:{record.id}:{service}' for service in tenant_services}
    for alert in db.session.scalars(select(Reminder).where(Reminder.property_id == record.id, Reminder.status == 'pending')):
        if alert.source_key and (alert.source_key.startswith(f'owner-service:{record.id}:') or alert.source_key.startswith(f'tenant-service:{record.id}:')) and alert.source_key not in selected:
            alert.status = 'cancelled'
    rules = {rule['service']: rule for rule in (record.utility_rules or [])}
    for service in set(services):
        rule = rules.get(service)
        if not rule or rule.get('payer') != 'owner' or rule.get('management') != 'pay_deduct':
            raise APIError('La alerta requiere un servicio a cargo del propietario pagado por la inmobiliaria')
        due = services[service]
        key = f'owner-service:{record.id}:{service}'
        existing = db.session.scalar(select(Reminder).where(Reminder.source_key == key))
        if existing:
            if existing.status != 'pending':
                existing.status = 'pending'
                existing.progress = 'pending'
                existing.completed_at = None
                existing.due_date = due
            else:
                existing.due_date = due
            continue
        label = rule.get('name') or SERVICES.get(service, 'Servicio')
        db.session.add(Reminder(source_key=key, property_id=record.id, title=f'Descontar {label} al propietario', due_date=due, category='Servicio / control', priority='normal', progress='pending', status='pending', next_action='Confirmar la factura y registrar el descuento en la liquidación del propietario.'))


    for service in set(tenant_services):
        rule = rules.get(service)
        if not rule or rule.get('payer') != 'tenant' or rule.get('management') != 'direct':
            raise APIError('La alerta requiere un servicio pagado directamente por el inquilino')
        due = tenant_services[service]
        key = f'tenant-service:{record.id}:{service}'
        existing = db.session.scalar(select(Reminder).where(Reminder.source_key == key))
        if existing:
            if existing.status != 'pending':
                existing.status = 'pending'
                existing.progress = 'pending'
                existing.completed_at = None
                existing.due_date = due
            else:
                existing.due_date = due
            continue
        label = rule.get('name') or SERVICES.get(service, 'Servicio')
        db.session.add(Reminder(source_key=key, property_id=record.id, title=f'Controlar pago de {label} del inquilino', due_date=due, category='Servicio / control', priority='normal', progress='pending', status='pending', next_action='Solicitar comprobante o verificar el pago del servicio.'))


class ManagementService:
    @staticmethod
    def list(resource, arguments=None):
        model = RESOURCES[resource]
        filters = filters_for(model, arguments or {})
        status = filters.pop("status", None) if model in {RentCharge, OwnerSettlement} else None
        if model is RentalContract and "tenant_id" in filters:
            from app.repositories.contract_repository import ContractRepository
            records = ContractRepository.for_tenant(filters.pop("tenant_id"), filters)
        else:
            records = Repository.list(model, filters)
        return [r for r in records if status is None or r.calculated_status == status]

    @staticmethod
    @transactional
    def create(resource, data):
        model = RESOURCES[resource]
        if model in FINANCIAL:
            return FinanceService.create(resource, data)
        ownerships = None
        owner_service_alerts = None
        tenant_service_alerts = None
        if model is Property:
            data = dict(data)
            owner_service_alerts = data.pop('owner_service_alerts', None)
            tenant_service_alerts = data.pop('tenant_service_alerts', None)
            data, ownerships = extract_ownerships(data)
            data = {"price": "0", "operation_type": "alquiler", **data}
            data.setdefault("title", data.get("address"))
        sale_allocations = None
        if model is SaleOperation:
            data = dict(data)
            sale_allocations = data.pop('allocations', None)
        tenant_ids = None
        guarantor_ids = None
        if model is RentalContract:
            from app.services.contract_service import ContractService
            data, guarantor_ids = extract_guarantors(data)
            data, tenant_ids = ContractService.extract_tenants(data)
        values = {**DEFAULTS.get(model, {}), **payload(model, data)}
        record = model(**values)
        validate(record, creating=True)
        Repository.add(record)
        if model is SaleOperation and sale_allocations is not None:
            from app.models.sales_workflow_model import SalesAgent, SaleAllocation
            if not isinstance(sale_allocations, list) or len(sale_allocations) > 50:
                raise APIError('Revisá los vendedores asignados')
            seen, total = set(), ZERO
            for item in sale_allocations:
                if not isinstance(item, dict) or set(item) != {'agent_id', 'amount'} or type(item['agent_id']) is not int:
                    raise APIError('Revisá los vendedores asignados')
                agent = get_record(SalesAgent, item['agent_id'])
                if not agent.active or agent.id in seen:
                    raise APIError('El vendedor no está disponible o está repetido')
                amount = convert(SaleAllocation.__table__.c.amount, item['amount'])
                if amount is None:
                    raise APIError('Ingresá el importe para cada vendedor')
                seen.add(agent.id)
                total += amount
                db.session.add(SaleAllocation(sale_id=record.id, agent_id=agent.id, amount=amount))
            if (record.agency_commission or ZERO) + total > record.commission:
                raise APIError('El reparto supera la comisión total acordada')
            if sale_allocations and (record.status == 'cancelled' or record.stage == 'cancelled'):
                raise APIError('No se puede asignar un vendedor a una operación cancelada')
            db.session.flush()
        if model is Property:
            sync_ownerships(record, ownerships)
            create_owner_service_alerts(record, owner_service_alerts, tenant_service_alerts)
        if model is RentalContract:
            ContractService.sync_tenants(record, tenant_ids)
            sync_guarantors(record, guarantor_ids)
        return record

    @staticmethod
    @transactional
    def update(resource, identifier, data):
        model = RESOURCES[resource]
        if model in FINANCIAL:
            raise APIError("Las operaciones financieras son inmutables; utilice anulación", 409)
        if model is RentalContractTenant:
            raise APIError("Para cambiar una asociación, elimínela y agregue la nueva", 409)
        record = get_record(model, identifier)
        confirm_dates = False
        if model is RentalContract and isinstance(data, dict):
            data = dict(data)
            confirm_dates = data.pop('confirm_date_correction', False)
            if type(confirm_dates) is not bool:
                raise APIError('Confirmación de corrección inválida')
        owner_service_alerts = None
        tenant_service_alerts = None
        if model is Property and isinstance(data, dict):
            data = dict(data)
            owner_service_alerts = data.pop('owner_service_alerts', None)
            tenant_service_alerts = data.pop('tenant_service_alerts', None)
        data, ownerships = extract_ownerships(data) if model is Property else (data, None)
        data, guarantor_ids = extract_guarantors(data) if model is RentalContract else (data, None)
        original_data = data
        tenant_ids = None
        if model is RentalContract:
            from app.services.contract_service import ContractService
            data, tenant_ids = ContractService.extract_tenants(data, record)
        values = payload(model, data)
        lock_parent_properties(record, values)
        record = get_record(model, identifier, lock=True)
        if model is RentalContract:
            # Recheck membership after obtaining the financial operation locks.
            data, tenant_ids = ContractService.extract_tenants(original_data, record)
            values = payload(model, data)
        check_overlap = isinstance(record, RentalContract) and any(
            key in {"property_id", "start_date", "end_date", "status"} and value != getattr(record, key)
            for key, value in values.items())
        if isinstance(record, SaleOperation):
            has_movements = db.session.scalar(select(SaleCommissionMovement.id).where(SaleCommissionMovement.sale_id == record.id).limit(1)) is not None
            if has_movements and any(key in values and values[key] != getattr(record, key) for key in ('currency', 'property_id')):
                raise APIError('No se puede cambiar la moneda ni la propiedad después de registrar movimientos', 409)
        if isinstance(record, RentalContract) and record.charges:
            protected = {"property_id", "tenant_id", "currency", "billing_cycle"}
            if any(key in protected and value != getattr(record, key) for key, value in values.items()):
                raise APIError("La propiedad, el inquilino principal, la moneda y el ciclo no se pueden cambiar mientras existan mensualidades registradas", 409)
            dates_changed = any(key in values and values[key] != getattr(record, key) for key in ("start_date", "end_date"))
            if dates_changed:
                if not confirm_dates:
                    raise APIError("Confirmá la corrección de fechas de este contrato con mensualidades", 409)
                start, end = values.get("start_date", record.start_date), values.get("end_date", record.end_date)
                if start is None or end is None or any(
                    charge.due_date < start or charge.due_date > end or
                    (charge.billing_start and charge.billing_start < start) or
                    (charge.billing_end and charge.billing_end > end) or
                    any(not payment.cancelled_at and payment.payment_date < start for payment in charge.payments)
                    for charge in record.charges if not charge.cancelled_at
                ):
                    raise APIError("Las fechas deben incluir los períodos y vencimientos de las mensualidades registradas y sus cobros", 409)
        if model is Property and values.get('status') == 'rented' and record.status != 'rented':
            active_contract = db.session.scalar(select(RentalContract.id).where(RentalContract.property_id == record.id, RentalContract.status == 'active').limit(1))
            if not active_contract:
                raise APIError('Vinculá un contrato activo antes de marcar la propiedad como alquilada')
        for key, value in values.items():
            setattr(record, key, value)
        with db.session.no_autoflush:
            validate(record, check_overlap=check_overlap)
        db.session.flush()
        if model is Property:
            sync_ownerships(record, ownerships)
            create_owner_service_alerts(record, owner_service_alerts, tenant_service_alerts)
        if model is RentalContract:
            ContractService.sync_tenants(record, tenant_ids)
            sync_guarantors(record, guarantor_ids)
        return record

    @staticmethod
    @transactional
    def delete(resource, identifier):
        model = RESOURCES[resource]
        if model in FINANCIAL:
            raise APIError("No se permite borrar operaciones financieras; utilice anulación", 409)
        record = get_record(model, identifier)
        lock_parent_properties(record, {})
        record = get_record(model, identifier, lock=True)
        if isinstance(record, SaleOperation):
            from app.models.sales_workflow_model import SaleAllocation
            if (db.session.scalar(select(SaleAllocation.id).where(SaleAllocation.sale_id == record.id).limit(1)) is not None or
                db.session.scalar(select(SaleCommissionMovement.id).where(SaleCommissionMovement.sale_id == record.id).limit(1)) is not None or
                db.session.scalar(select(Document.id).where(Document.sale_id == record.id).limit(1)) is not None):
                raise APIError('No se puede eliminar una compraventa con reparto, movimientos o documentos; conservá su historial', 409)
        if isinstance(record, RentalContractTenant):
            contract = get_record(RentalContract, record.contract_id, lock=True)
            if record.person_id == contract.tenant_id or contract.charges:
                raise APIError("No se puede eliminar el inquilino principal o cambiar inquilinos con mensualidades", 409)
        for relationship in inspect(model).relationships:
            if model is RentalContract and relationship.key in {"tenant_links", "guarantor_links"}:
                continue
            if relationship.uselist and getattr(record, relationship.key):
                raise APIError("El registro tiene operaciones relacionadas y no puede borrarse", 409)
        Repository.delete(record)


def period(record):
    if not 1 <= record.period_month <= 12 or not 1 <= record.period_year <= 9999:
        raise APIError("Período inválido")
    return date(record.period_year, record.period_month, 1)


def replay(model, values):
    key = values.get("idempotency_key")
    if not key:
        raise APIError("idempotency_key es obligatorio")
    existing = db.session.scalar(select(model).where(model.idempotency_key == key))
    if existing:
        if existing.cancelled_at or any(getattr(existing, k) != v for k, v in values.items()):
            raise APIError("La clave de idempotencia ya se utilizó para otra operación", 409)
        return existing
    return None


class FinanceService:
    @staticmethod
    def lock_property_for_contract(contract_id):
        contract = get_record(RentalContract, contract_id)
        get_record(Property, contract.property_id, lock=True)
        return get_record(RentalContract, contract_id, lock=True)

    @staticmethod
    def active_settlements(property_id, year, month, currency):
        return list(db.session.scalars(select(OwnerSettlement).where(
            OwnerSettlement.property_id == property_id,
            OwnerSettlement.period_year == year, OwnerSettlement.period_month == month,
            OwnerSettlement.currency == currency, OwnerSettlement.cancelled_at.is_(None))))

    @staticmethod
    def create(resource, data):
        return getattr(FinanceService, f"create_{resource}")(data)

    @staticmethod
    def validate_charge_services(rows):
        from uuid import uuid4
        if not isinstance(rows, list) or len(rows) > 40:
            raise APIError('Revisá los servicios de la mensualidad')
        result = []
        for row in rows:
            if not isinstance(row, dict) or set(row) != {'description', 'amount'}:
                raise APIError('Datos de servicio inválidos')
            name = row['description']
            if not isinstance(name, str) or not name.strip() or len(name.strip()) > 100:
                raise APIError('Completá el nombre de cada servicio')
            try:
                amount = Decimal(str(row['amount']))
                if isinstance(row['amount'], bool) or not amount.is_finite() or amount < 0 or amount >= 10**10 or amount != money(amount):
                    raise ValueError()
            except (ValueError, InvalidOperation):
                raise APIError('Revisá el importe de cada servicio') from None
            result.append({'service': 'custom:' + uuid4().hex, 'name': name.strip(), 'reference_amount': str(amount)})
        return result

    @staticmethod
    def create_charges(data):
        data = dict(data)
        service_rows = data.pop('services', None)
        values = payload(RentCharge, data, {"total_amount", "status", "currency", "administration_percentage", "billing_start", "billing_end", "rent_calculation"})
        values = {**DEFAULTS[RentCharge], **values}
        contract = FinanceService.lock_property_for_contract(values.get("contract_id"))
        if contract.status != "active":
            raise APIError("El contrato no está activo", 409)
        values["currency"] = contract.currency
        values["administration_percentage"] = contract.administration_percentage or ZERO
        record = RentCharge(**values)
        if record.period_year is None or record.period_month is None:
            raise APIError("period_year y period_month son obligatorios")
        from app.services.rental_schedule_service import calculate_rent
        period(record)
        calculation = calculate_rent(contract, record.period_year, record.period_month)
        record.billing_start = date.fromisoformat(calculation['start'])
        record.billing_end = date.fromisoformat(calculation['end'])
        if record.rent_amount is None:
            record.rent_amount = Decimal(calculation['amount'])
            record.rent_calculation = calculation
        else:
            record.rent_calculation = {'manual': True, 'amount': str(record.rent_amount), 'start': calculation['start'], 'end': calculation['end']}
        from app.services.utility_service import SERVICES, chargeable_rules
        rules = (FinanceService.validate_charge_services(service_rows) if service_rows is not None
                 else chargeable_rules(get_record(Property, contract.property_id), contract))
        if rules and contract.currency != 'ARS':
            raise APIError('Los servicios configurados en pesos requieren un contrato en ARS; revisá la configuración de la propiedad')
        utility_total = sum((Decimal(rule['reference_amount']) for rule in rules), ZERO)
        record.other_charges += utility_total
        record.total_amount = record.rent_amount + record.other_charges - record.discounts
        if record.total_amount < utility_total:
            raise APIError('Los descuentos no pueden reducir el importe reservado para servicios')
        if record.total_amount < 0:
            raise APIError("Los descuentos superan el importe de la mensualidad")
        validate(record)
        if not contract.start_date <= record.due_date <= contract.end_date:
            raise APIError("due_date debe estar dentro de las fechas del contrato")
        Repository.add(record)
        for rule in rules:
            db.session.add(UtilityBillingLine(charge_id=record.id, contract_id=contract.id,
                period_year=record.period_year, period_month=record.period_month, service=rule['service'],
                description=rule['name'] or SERVICES.get(rule['service'], 'Otro'), destination='agency',
                amount=Decimal(rule['reference_amount'])))
        db.session.flush()
        db.session.expire(record, ['utility_lines'])
        record.status = record.calculated_status
        return record

    @staticmethod
    def create_payments(data):
        values = payload(RentPayment, data)
        existing = replay(RentPayment, values)
        if existing:
            return existing
        charge = get_record(RentCharge, values.get("charge_id"))
        FinanceService.lock_property_for_contract(charge.contract_id)
        charge = get_record(RentCharge, charge.id, lock=True)
        if values.get("contract_id") != charge.contract_id:
            raise APIError("El pago y la mensualidad deben pertenecer al mismo contrato")
        record = RentPayment(**values)
        validate(record)
        if charge.cancelled_at:
            raise APIError("La mensualidad está anulada", 409)
        if record.amount <= 0 or record.amount > charge.outstanding_balance:
            raise APIError("El pago debe ser positivo y no superar el saldo pendiente", 409)
        if record.payment_date > business_today() or record.payment_date < charge.contract.start_date:
            raise APIError("La fecha del pago debe estar entre el inicio del contrato y hoy")
        Repository.add(record)
        db.session.expire(charge, ["payments"])
        charge.status = charge.calculated_status
        return record

    @staticmethod
    def create_settlements(data, preview=False):
        data = dict(data)
        expected = data.pop("expected_preview", None)
        values = payload(OwnerSettlement, data, {"net_amount", "status", "ownership_percentage"})
        existing = None if preview else replay(OwnerSettlement, values)
        if existing:
            return existing
        values = {**DEFAULTS[OwnerSettlement], **values}
        property = get_record(Property, values.get("property_id"), lock=True)
        owner = db.session.scalar(select(PropertyOwner).where(
            PropertyOwner.property_id == property.id, PropertyOwner.person_id == values.get("owner_id")))
        if owner is None or owner.ownership_percentage <= 0:
            raise APIError("La persona no es propietaria de este inmueble")
        values["ownership_percentage"] = owner.ownership_percentage
        record = OwnerSettlement(**values)
        if record.period_year is None or record.period_month is None:
            raise APIError("period_year y period_month son obligatorios")
        period(record)
        charges = list(db.session.scalars(select(RentCharge).join(RentalContract).where(
            RentalContract.property_id == property.id, RentCharge.period_year == record.period_year,
            RentCharge.period_month == record.period_month, RentCharge.currency == record.currency,
            RentCharge.cancelled_at.is_(None))))
        if record.settlement_date is None:
            raise APIError("settlement_date es obligatorio")
        # A backdated settlement cannot spend receipts recorded with later dates.
        receipts = {c.id: sum((p.amount for p in c.payments
                    if p.cancelled_at is None and p.payment_date <= record.settlement_date), ZERO)
                    for c in charges}
        from app.services.utility_allocation_service import allocate_received
        owner_receipts = {c.id: allocate_received(receipts[c.id], c.total_amount,
            sum((line.amount for line in c.utility_lines if line.destination == 'agency'), ZERO))['owner_gross'] for c in charges}
        collected = sum(owner_receipts.values(), ZERO)
        settlements = FinanceService.active_settlements(property.id, record.period_year, record.period_month, record.currency)
        allocated = sum((s.gross_amount for s in settlements), ZERO)
        owner_allocated = sum((s.gross_amount for s in settlements if s.owner_id == owner.person_id), ZERO)
        owner_limit = money(collected * owner.ownership_percentage / Decimal("100"))
        available = min(collected - allocated, owner_limit - owner_allocated)
        if record.gross_amount is None:
            record.gross_amount = max(available, ZERO)
        if record.gross_amount <= 0 or record.gross_amount > available:
            raise APIError("La liquidación supera lo cobrado disponible para el propietario", 409)
        if record.administration_fee is None:
            fees = sum((receipts[c.id] * min(c.rent_amount, c.total_amount - sum((line.amount for line in c.utility_lines if line.destination == 'agency'), ZERO)) / c.total_amount * c.administration_percentage / Decimal("100") if c.total_amount else ZERO for c in charges), ZERO)
            record.administration_fee = money(record.gross_amount * fees / collected) if collected else ZERO
        record.net_amount = record.gross_amount - record.administration_fee - record.deductions
        if record.net_amount < 0:
            raise APIError("Honorarios y deducciones superan el importe bruto")
        validate(record)
        if record.settlement_date > business_today():
            raise APIError("No se pueden registrar liquidaciones futuras")
        if expected is not None:
            actual = {"available": available, "collected": sum(receipts.values(), ZERO), "net_amount": record.net_amount}
            try:
                matches = isinstance(expected, dict) and all(Decimal(str(expected.get(k))) == v for k, v in actual.items())
            except (ValueError, TypeError, ArithmeticError):
                matches = False
            if not matches:
                raise APIError("Los cobros disponibles cambiaron. Revisá nuevamente la liquidación.", 409)
        if preview:
            return {"gross_amount": str(record.gross_amount), "administration_fee": str(record.administration_fee), "deductions": str(record.deductions), "net_amount": str(record.net_amount), "collected": str(sum(receipts.values(), ZERO)), "available": str(available), "ownership_percentage": str(owner.ownership_percentage)}
        Repository.add(record)
        record.status = record.calculated_status
        return record

    @staticmethod
    @transactional
    def edit_settlement(identifier, data):
        if set(data) - {"administration_fee", "deductions", "notes"}:
            raise APIError("Solo se pueden modificar honorarios, deducciones y observaciones")
        original = get_record(OwnerSettlement, identifier)
        get_record(Property, original.property_id, lock=True)
        record = get_record(OwnerSettlement, identifier, lock=True)
        db.session.expire(record, ["transfers"])
        if record.cancelled_at or record.transfers:
            raise APIError("No se puede editar una liquidación anulada o con transferencias registradas", 409)
        values = payload(OwnerSettlement, data)
        for key, value in values.items():
            setattr(record, key, value)
        record.net_amount = record.gross_amount - record.administration_fee - record.deductions
        if record.administration_fee < ZERO or record.deductions < ZERO or record.net_amount < ZERO:
            raise APIError("Revisá los importes: honorarios y deducciones no pueden ser negativos ni superar el bruto")
        validate(record)
        record.status = record.calculated_status
        return record

    @staticmethod
    def create_transfers(data):
        values = payload(OwnerTransfer, data)
        existing = replay(OwnerTransfer, values)
        if existing:
            return existing
        settlement = get_record(OwnerSettlement, values.get("settlement_id"))
        get_record(Property, settlement.property_id, lock=True)
        settlement = get_record(OwnerSettlement, settlement.id, lock=True)
        record = OwnerTransfer(**values)
        validate(record)
        if settlement.cancelled_at:
            raise APIError("La liquidación está anulada", 409)
        if record.amount <= 0 or record.amount > settlement.outstanding_balance:
            raise APIError("La transferencia debe ser positiva y no superar el saldo", 409)
        if record.transfer_date < settlement.settlement_date or record.transfer_date > business_today():
            raise APIError("Fecha de transferencia inválida")
        Repository.add(record)
        db.session.expire(settlement, ["transfers"])
        settlement.status = settlement.calculated_status
        return record

    @staticmethod
    @transactional
    def cancel(resource, identifier, data):
        model = RESOURCES[resource]
        if model not in FINANCIAL:
            raise APIError("Este recurso no admite anulación")
        if not isinstance(data, dict) or set(data) != {"reason"} or not isinstance(data["reason"], str) or not data["reason"].strip():
            raise APIError("Se requiere un motivo de anulación (reason)")
        record = get_record(model, identifier)
        if isinstance(record, (RentCharge, RentPayment)):
            FinanceService.lock_property_for_contract(record.contract_id)
        else:
            property_id = record.property_id if isinstance(record, OwnerSettlement) else record.settlement.property_id
            get_record(Property, property_id, lock=True)
        record = get_record(model, identifier, lock=True)
        if record.cancelled_at:
            return record
        if isinstance(record, RentCharge) and record.paid_amount > 0:
            raise APIError("Primero deben anularse los pagos de la mensualidad", 409)
        if isinstance(record, RentPayment):
            charge = get_record(RentCharge, record.charge_id, lock=True)
            settlements = FinanceService.active_settlements(charge.contract.property_id, charge.period_year, charge.period_month, charge.currency)
            if settlements:
                raise APIError("Primero deben anularse las liquidaciones del período", 409)
        if isinstance(record, OwnerSettlement) and record.transferred_amount > 0:
            raise APIError("Primero deben anularse las transferencias", 409)
        record.cancelled_at = utcnow()
        record.cancellation_reason = data["reason"].strip()
        if isinstance(record, (RentCharge, OwnerSettlement)):
            record.status = "cancelled"
        db.session.flush()
        if isinstance(record, RentPayment):
            db.session.expire(record.charge, ["payments"])
            record.charge.status = record.charge.calculated_status
        if isinstance(record, OwnerTransfer):
            db.session.expire(record.settlement, ["transfers"])
            record.settlement.status = record.settlement.calculated_status
        return record
