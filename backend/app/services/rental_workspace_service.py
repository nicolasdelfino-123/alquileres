"""Operational views backed by recorded contracts, charges and money movements."""
import calendar
import json
from datetime import date
from decimal import Decimal
from uuid import uuid4
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.extensions import db
from app.models import (Property, Person, PropertyOwner, RentalContract, RentAdjustment,
                        RentCharge, RentPayment, OwnerSettlement, OwnerTransfer, Expense, Document, Reminder, ContractFee, ContractFeePayment, UtilityBillingLine)
from app.models.common import business_today, ZERO, utcnow
from app.models.sales_workflow_model import SaleCommissionMovement
from app.models.sale_operation_model import SaleOperation
from app.services.management_service import (APIError, FinanceService, ManagementService, get_record,
                                               serialize, money, transactional, convert)
from app.services.report_service import period_arguments, add_months, integer


from app.services.rental_schedule_service import rent_on, calculate_rent, period_bounds, validate_adjustment, scheduled_next


def manual_adjustment_values(contract, base, data):
    mode = data.get('mode', 'percentage')
    def number(value, field='adjustment_percentage'):
        return convert(RentAdjustment.__table__.c[field], value)
    if mode == 'amount':
        amount = number(data.get('new_amount'), 'new_amount')
        if amount is None:
            raise APIError('Ingresá el nuevo importe')
        factor = amount / base if base else Decimal('1')
        detail = {'mode': mode}
    elif mode == 'ICL':
        begin, finish = number(data.get('index_start')), number(data.get('index_end'))
        if begin is None or finish is None or begin <= 0 or finish <= 0:
            raise APIError('Cargá los valores ICL inicial y final de la fuente oficial')
        factor = finish / begin
        detail = {'mode': mode, 'initial': str(begin), 'final': str(finish)}
    elif mode == 'IPC':
        values = data.get('monthly_percentages')
        if not isinstance(values, list) or not 1 <= len(values) <= 36:
            raise APIError('Cargá las variaciones mensuales IPC del período, sin omitir meses')
        factor = Decimal('1')
        rates = []
        for value in values:
            rate = number(value)
            if rate is None:
                raise APIError('Falta una variación mensual IPC')
            factor *= 1 + rate / 100
            rates.append(str(rate))
        detail = {'mode': mode, 'monthly_percentages': rates}
    elif mode == 'percentage':
        rate = number(data.get('percentage'))
        if rate is None:
            raise APIError('Ingresá el porcentaje acordado')
        factor = 1 + rate / 100
        detail = {'mode': mode, 'percentage': str(rate)}
    else:
        raise APIError('Método de ajuste inválido')
    amount = amount if mode == 'amount' else money(base * factor)
    if amount < base:
        raise APIError('El nuevo importe no puede ser menor al anterior en este formulario')
    rate = ((factor - 1) * 100).quantize(Decimal('.0001'))
    source = data.get('source_url')
    if source and (not isinstance(source, str) or len(source) > 500 or not source.startswith('https://')):
        raise APIError('La fuente debe ser una dirección HTTPS válida')
    return amount, factor, detail, mode, source


def next_adjustment(contract):
    if contract.next_adjustment_date:
        return contract.next_adjustment_date
    if not contract.adjustment_frequency_months:
        return None
    latest = max((item.effective_date for item in contract.adjustments), default=contract.start_date)
    value = scheduled_next(contract, latest, contract.adjustment_frequency_months)
    return value if value and value <= contract.end_date else None


def all_records(model):
    statement=select(model).order_by(model.id)
    if model is Property:
        statement=statement.options(selectinload(Property.owners))
    if model is RentalContract:
        statement=statement.options(selectinload(RentalContract.tenant_links),selectinload(RentalContract.guarantor_links),selectinload(RentalContract.adjustments))
    return list(db.session.scalars(statement))


class RentalWorkspaceService:
    @staticmethod
    def workspace(arguments):
        year, month, currency = period_arguments(arguments)
        start = date(year, month, 1)
        end = date(year, month, calendar.monthrange(year, month)[1])
        properties = all_records(Property)
        people = all_records(Person)
        owners = all_records(PropertyOwner)
        contracts = all_records(RentalContract)
        charges = list(db.session.scalars(select(RentCharge).options(selectinload(RentCharge.payments)).where(RentCharge.period_year == year, RentCharge.period_month == month, RentCharge.currency == currency)))
        payments = list(db.session.scalars(select(RentPayment).join(RentCharge, RentPayment.charge_id == RentCharge.id).where(RentCharge.period_year == year, RentCharge.period_month == month, RentCharge.currency == currency)))
        settlements = list(db.session.scalars(select(OwnerSettlement).options(selectinload(OwnerSettlement.transfers)).where(OwnerSettlement.period_year == year, OwnerSettlement.period_month == month, OwnerSettlement.currency == currency)))
        settlement_ids = [s.id for s in settlements]
        transfers = list(db.session.scalars(select(OwnerTransfer).where(OwnerTransfer.settlement_id.in_(settlement_ids)))) if settlement_ids else []
        documents = list(db.session.scalars(select(Document).order_by(Document.id.desc())))
        current = [c for c in contracts if c.currency == currency and c.start_date <= period_bounds(c, year, month)[1] and c.end_date >= period_bounds(c, year, month)[0] and c.status != 'cancelled']
        active_charges = [c for c in charges if not c.cancelled_at]
        rows = []
        for contract in current:
            charge = next((c for c in charges if c.contract_id == contract.id), None)
            adjustment = next_adjustment(contract)
            rows.append({'contract_id': contract.id, 'charge_id': charge.id if charge else None,
                'rent_amount': str(charge.rent_amount) if charge else calculate_rent(contract, year, month)['amount'],
                'next_adjustment_date': adjustment.isoformat() if adjustment else None,
                'status': charge.calculated_status if charge else 'not_generated'})
        return {'year': year, 'month': month, 'currency': currency,
            'properties': [serialize(v) for v in properties], 'people': [serialize(v) for v in people],
            'owners': [serialize(v) for v in owners], 'contracts': [{**serialize(v), 'current_rent': str(rent_on(v, business_today())), 'display_adjustment': serialize(min((a for a in v.adjustments if a.effective_date > business_today()), key=lambda a: a.effective_date, default=None) or max((a for a in v.adjustments if a.effective_date <= business_today()), key=lambda a: a.effective_date, default=None)) if v.adjustments else None} for v in contracts],
            'charges': [serialize(v) for v in charges], 'payments': [serialize(v) for v in payments],
            'settlements': [serialize(v) for v in settlements], 'transfers': [serialize(v) for v in transfers],
            'documents': [serialize(v) for v in documents], 'rows': rows,
            'summary': {'billed': str(sum((c.total_amount for c in active_charges), ZERO)),
                'collected': str(sum((c.paid_amount for c in active_charges), ZERO)),
                'pending': str(sum((c.outstanding_balance for c in active_charges), ZERO)),
                'fees': str(sum((s.administration_fee for s in settlements if not s.cancelled_at), ZERO)),
                'net': str(sum((s.net_amount for s in settlements if not s.cancelled_at), ZERO)),
                'transferred': str(sum((t.amount for t in transfers if not t.cancelled_at), ZERO)),
                'paid_properties': len({c.contract.property_id for c in active_charges if c.paid_amount > 0})}}

    @staticmethod
    def preview_generation(data):
        from app.services.utility_service import chargeable_rules, SERVICES
        year, month, currency = period_arguments(data)
        ids = data.get('contract_ids')
        if ids is not None and (not isinstance(ids, list) or len(ids) > 500 or any(type(v) is not int or v <= 0 for v in ids)):
            raise APIError('Seleccioná contratos válidos (máximo 500)')
        start = date(year, month, 1)
        end = date(year, month, calendar.monthrange(year, month)[1])
        contracts = list(db.session.scalars(select(RentalContract).where(RentalContract.status == 'active',
            RentalContract.currency == currency, RentalContract.start_date <= end, RentalContract.end_date >= start).order_by(RentalContract.property_id, RentalContract.id)))
        rows, existing = [], []
        for contract in contracts:
            if ids is not None and contract.id not in ids:
                continue
            full_start, full_end = period_bounds(contract, year, month)
            if full_start > contract.end_date or full_end < contract.start_date:
                continue
            charge = db.session.scalar(select(RentCharge.id).where(RentCharge.contract_id == contract.id, RentCharge.period_year == year, RentCharge.period_month == month))
            if charge is not None:
                existing.append(charge)
                continue
            billing = calculate_rent(contract, year, month)
            prop = get_record(Property, contract.property_id)
            rules = chargeable_rules(prop, contract)
            if rules and currency != 'ARS':
                raise APIError('Los servicios configurados en pesos requieren un contrato en ARS; revisá la configuración de la propiedad')
            services = [{'description': rule['name'] or SERVICES.get(rule['service'], 'Otro'), 'amount': rule['reference_amount']} for rule in rules]
            service_total = sum((Decimal(rule['reference_amount']) for rule in rules), ZERO)
            due = date(year, month, min(contract.payment_day or 10, end.day))
            due = min(max(due, date.fromisoformat(billing['start'])), date.fromisoformat(billing['end']))
            tenant = get_record(Person, contract.tenant_id)
            rows.append({'contract_id': contract.id, 'property': f"{prop.address}{' · ' + prop.unit if prop.unit else ''}",
                'tenant': f'{tenant.first_name} {tenant.last_name}', 'rent_amount': billing['amount'],
                'services': services, 'service_total': str(service_total),
                'total_amount': str(Decimal(billing['amount']) + service_total), 'due_date': due.isoformat(),
                'billing_start': billing['start'], 'billing_end': billing['end']})
        return {'year': year, 'month': month, 'currency': currency, 'rows': rows, 'existing': existing,
                'total_amount': str(sum((Decimal(row['total_amount']) for row in rows), ZERO))}

    @staticmethod
    @transactional
    def generate(data):
        year, month, currency = period_arguments(data)
        ids = data.get('contract_ids')
        if ids is not None and (not isinstance(ids, list) or len(ids) > 500 or any(type(v) is not int or v <= 0 for v in ids)):
            raise APIError('Seleccioná contratos válidos (máximo 500)')
        start = date(year, month, 1)
        end = date(year, month, calendar.monthrange(year, month)[1])
        contracts = list(db.session.scalars(select(RentalContract).where(RentalContract.status == 'active',
            RentalContract.currency == currency, RentalContract.start_date <= end, RentalContract.end_date >= start).order_by(RentalContract.property_id, RentalContract.id)))
        expected = data.get('preview_rows')
        if expected is not None:
            if not isinstance(expected, list) or len(expected) > 500:
                raise APIError('Volvé a revisar las mensualidades antes de confirmar.')
            for contract in contracts:
                if ids is None or contract.id in ids:
                    FinanceService.lock_property_for_contract(contract.id)
            if RentalWorkspaceService.preview_generation(data)['rows'] != expected:
                raise APIError('Los datos cambiaron desde la vista previa. Revisá los importes actualizados y confirmá nuevamente.', 409)
        overrides = data.get('service_overrides', {})
        if not isinstance(overrides, dict) or (overrides and expected is None):
            raise APIError('Volvé a revisar las mensualidades antes de confirmar.')
        preview_by_id = {str(row['contract_id']): row for row in (expected or [])}
        if any(key not in preview_by_id for key in overrides):
            raise APIError('Servicios de mensualidad inválidos')
        for key, services in overrides.items():
            original = preview_by_id[key]['services']
            if not isinstance(services, list) or len(services) != len(original) or any(not isinstance(item, dict) or item.get('description') != source['description'] for item, source in zip(services, original)):
                raise APIError('Los servicios cambiaron. Volvé a revisar la mensualidad.')
            FinanceService.validate_charge_services(services)
        created, existing = [], []
        for contract in contracts:
            if ids is not None and contract.id not in ids:
                continue
            FinanceService.lock_property_for_contract(contract.id)
            full_start, full_end = period_bounds(contract, year, month)
            if full_start > contract.end_date or full_end < contract.start_date:
                continue
            charge = db.session.scalar(select(RentCharge).where(RentCharge.contract_id == contract.id, RentCharge.period_year == year, RentCharge.period_month == month))
            if charge:
                existing.append(charge.id)
                continue
            billing = calculate_rent(contract, year, month)
            due = date(year, month, min(contract.payment_day or 10, end.day))
            due = min(max(due, date.fromisoformat(billing['start'])), date.fromisoformat(billing['end']))
            charge_data = {'contract_id': contract.id, 'period_year': year, 'period_month': month, 'due_date': due.isoformat()}
            if str(contract.id) in overrides:
                charge_data['services'] = overrides[str(contract.id)]
            charge = FinanceService.create_charges(charge_data)
            created.append(charge.id)
        return {'message': f'{len(created)} mensualidades generadas; {len(existing)} ya estaban registradas.', 'created': created, 'existing': existing}

    @staticmethod
    @transactional
    def adjust(identifier, data):
        contract = FinanceService.lock_property_for_contract(identifier)
        if contract.status != 'active':
            raise APIError('El contrato no está activo', 409)
        try:
            effective = date.fromisoformat(data.get('effective_date', ''))
        except (ValueError, TypeError):
            raise APIError('Ingresá una fecha de aplicación válida') from None
        base = rent_on(contract, effective)
        if data.get('mode') in {'official', 'preview'}:
            from app.services.official_index_service import confirmed_quote
            detail = confirmed_quote(identifier, data.get('quote_id'), effective, base)
            factor = Decimal(detail['factor'])
            amount = Decimal(detail['new_amount'])
            mode = detail['kind']
            source = detail.get('source_url')
            treatment = detail.get('billing_treatment')
        else:
            amount, factor, detail, mode, source = manual_adjustment_values(contract, base, data)
            treatment = data.get('billing_treatment')
        treatment = validate_adjustment(contract, effective, treatment)
        rate = ((factor - 1) * 100).quantize(Decimal('.0001'))
        detail['billing_treatment'] = treatment
        detail['billing_cycle'] = contract.billing_cycle
        detail['base'] = str(base)
        adjustment = RentAdjustment(contract_id=contract.id, effective_date=effective, previous_amount=base,
            new_amount=amount, adjustment_percentage=rate, billing_treatment=treatment, index_name=mode if mode in {'IPC', 'ICL'} else 'Importe acordado' if mode == 'amount' else 'Porcentaje pactado',
            calculation_detail=json.dumps(detail), source_url=source or None, notes=data.get('notes') or None)
        from app.services.management_service import validate
        validate(adjustment)
        db.session.add(adjustment)
        if effective <= business_today():
            contract.current_rent = amount
        if contract.adjustment_frequency_months:
            next_date = scheduled_next(contract, effective, contract.adjustment_frequency_months)
            contract.next_adjustment_date = next_date if next_date and next_date <= contract.end_date else None
        db.session.flush()
        return serialize(adjustment)

    @staticmethod
    @transactional
    def edit_adjustment(identifier, data):
        adjustment = get_record(RentAdjustment, identifier)
        contract = FinanceService.lock_property_for_contract(adjustment.contract_id)
        adjustment = get_record(RentAdjustment, identifier, lock=True)
        if any(a.id != adjustment.id and a.effective_date >= adjustment.effective_date for a in contract.adjustments):
            raise APIError('Hay aumentos posteriores. Revisá el historial antes de modificar este aumento.', 409)
        validate_adjustment(contract, adjustment.effective_date, adjustment.billing_treatment, exclude_id=adjustment.id)
        base = adjustment.previous_amount
        amount, factor, detail, mode, source = manual_adjustment_values(contract, base, data)
        try:
            previous_detail = json.loads(adjustment.calculation_detail or '{}')
            if not isinstance(previous_detail, dict): previous_detail = {}
        except (ValueError, TypeError):
            previous_detail = {}
        history = previous_detail.get('corrections', [])
        if not isinstance(history, list): history = []
        history.append({'previous_amount': str(adjustment.new_amount), 'percentage': str(adjustment.adjustment_percentage), 'index_name': adjustment.index_name, 'calculation_detail': previous_detail.get('original', previous_detail)})
        detail.update({'base': str(base), 'billing_treatment': adjustment.billing_treatment, 'billing_cycle': contract.billing_cycle, 'corrections': history})
        adjustment.new_amount = amount
        adjustment.adjustment_percentage = ((factor - 1) * 100).quantize(Decimal('.0001'))
        adjustment.index_name = 'Importe acordado' if mode == 'amount' else 'Porcentaje pactado'
        adjustment.calculation_detail = json.dumps(detail)
        adjustment.source_url = source or None
        if adjustment.effective_date <= business_today(): contract.current_rent = amount
        db.session.flush()
        return serialize(adjustment)

    @staticmethod
    @transactional
    def confirm_transfer(identifier):
        transfer = get_record(OwnerTransfer, identifier, lock=True)
        if transfer.cancelled_at:
            raise APIError('La transferencia está anulada', 409)
        transfer.confirmed_at = transfer.confirmed_at or utcnow()
        return serialize(transfer)

    @staticmethod
    def business(arguments):
        year = integer(arguments.get('year'), 'year', 1, 9998)
        currency = arguments.get('currency', 'ARS')
        period_arguments({'year':year, 'month':1, 'currency':currency})
        properties = {p.id:p for p in all_records(Property)}
        payments = list(db.session.scalars(select(RentPayment).options(selectinload(RentPayment.charge).selectinload(RentCharge.contract)).join(RentCharge, RentPayment.charge_id == RentCharge.id).where(
            RentPayment.payment_date >= date(year,1,1), RentPayment.payment_date < date(year+1,1,1),
            RentPayment.cancelled_at.is_(None), RentCharge.currency == currency)))
        expenses = list(db.session.scalars(select(Expense).where(Expense.expense_date >= date(year,1,1),
            Expense.expense_date < date(year+1,1,1), Expense.currency == currency)))
        closing_payments = list(db.session.scalars(select(ContractFeePayment).join(ContractFee).where(ContractFee.currency == currency, ContractFee.cancelled_at.is_(None), ContractFeePayment.cancelled_at.is_(None), ContractFeePayment.payment_date >= date(year,1,1), ContractFeePayment.payment_date < date(year+1,1,1))))
        sale_movements = list(db.session.scalars(select(SaleCommissionMovement).join(SaleOperation, SaleCommissionMovement.sale_id == SaleOperation.id).where(SaleOperation.currency == currency, SaleCommissionMovement.cancelled_at.is_(None), SaleCommissionMovement.movement_date >= date(year,1,1), SaleCommissionMovement.movement_date < date(year+1,1,1))))
        rows=[]
        for month in range(1,13):
            receipts = [p for p in payments if p.payment_date.month == month]
            fees, own = ZERO, ZERO
            for payment in receipts:
                charge = payment.charge
                prop = properties[charge.contract.property_id]
                own_share = (prop.agency_ownership_percentage or ZERO) / 100
                # Only rent is an agency revenue basis. Utility reimbursements are excluded.
                utility_total = sum((line.amount for line in charge.utility_lines if line.destination == 'agency'), ZERO)
                rent_share = payment.amount * min(charge.rent_amount, charge.total_amount - utility_total) / charge.total_amount if charge.total_amount else ZERO
                fees += rent_share * charge.administration_percentage / 100 * (1-own_share)
                own += rent_share * own_share
            spent = sum((e.amount for e in expenses if e.expense_date.month == month and e.responsible_party == 'agency'), ZERO)
            collected = sum((p.amount for p in receipts),ZERO)
            closing = sum((p.amount for p in closing_payments if p.payment_date.month == month), ZERO)
            sales_received = sum((m.amount for m in sale_movements if m.movement_date.month == month and m.kind == 'receipt'), ZERO)
            sales_paid = sum((m.amount for m in sale_movements if m.movement_date.month == month and m.kind == 'agent_payment'), ZERO)
            income = fees+own+closing+sales_received
            net = money(income-spent-sales_paid)
            rows.append({'month':month,'properties':len({p.charge.contract.property_id for p in receipts}),
                'closing_fees':str(money(closing)), 'sales_received':str(money(sales_received)), 'sales_paid':str(money(sales_paid)), 'collected':str(money(collected)), 'fees':str(money(fees)), 'own_income':str(money(own)),
                'expenses':str(spent), 'result':str(net), 'margin':str(money(net/income*100)) if income else None})
        return {'year':year,'currency':currency,'months':rows}

    @staticmethod
    @transactional
    def settle_owner(data):
        year,month,currency=period_arguments(data)
        owner_id=integer(data.get('owner_id'),'owner_id',1,2147483647)
        links=list(db.session.scalars(select(PropertyOwner).where(PropertyOwner.person_id==owner_id).order_by(PropertyOwner.property_id)))
        created=[]
        key=data.get('idempotency_key')
        if not isinstance(key,str) or not 1<=len(key)<=50:
            raise APIError('Falta la referencia de la operación')
        for link in links:
            get_record(Property,link.property_id,lock=True)
            replay_key=f'{key}:{link.property_id}:{owner_id}'
            replay=db.session.scalar(select(OwnerSettlement).where(OwnerSettlement.idempotency_key==replay_key))
            if replay:
                if replay.period_year != year or replay.period_month != month or replay.currency != currency:
                    raise APIError('La referencia ya corresponde a otro período',409)
                if replay.cancelled_at:
                    raise APIError('La operación anterior fue anulada',409)
                created.append(serialize(replay))
                continue
            charges=list(db.session.scalars(select(RentCharge).join(RentalContract).where(RentalContract.property_id==link.property_id,
                RentCharge.period_year==year,RentCharge.period_month==month,RentCharge.currency==currency,RentCharge.cancelled_at.is_(None))))
            from app.services.utility_allocation_service import allocate_received
            collected=sum((allocate_received(sum((p.amount for p in c.payments if not p.cancelled_at and p.payment_date<=business_today()),ZERO), c.total_amount,
                sum((line.amount for line in c.utility_lines if line.destination == 'agency'),ZERO))['owner_gross'] for c in charges),ZERO)
            prior=FinanceService.active_settlements(link.property_id,year,month,currency)
            available=min(collected-sum((s.gross_amount for s in prior),ZERO),money(collected*link.ownership_percentage/100)-sum((s.gross_amount for s in prior if s.owner_id==owner_id),ZERO))
            if available<=0:
                continue
            record=FinanceService.create_settlements({'property_id':link.property_id,'owner_id':owner_id,'period_year':year,
                'period_month':month,'currency':currency,'settlement_date':business_today().isoformat(),'idempotency_key':replay_key})
            created.append(serialize(record))
        return {'message':f'{len(created)} liquidaciones registradas sobre cobros disponibles.','settlements':created}

    @staticmethod
    @transactional
    def correct_charge(identifier,data,creator_id):
        from app.models.charge_revision_model import ChargeRevision
        from app.services.management_service import payload,validate
        record=get_record(RentCharge,identifier)
        FinanceService.lock_property_for_contract(record.contract_id)
        record=get_record(RentCharge,identifier,lock=True)
        if record.cancelled_at or record.payments or FinanceService.active_settlements(record.contract.property_id,record.period_year,record.period_month,record.currency):
            raise APIError('Esta mensualidad ya tiene movimientos o está anulada; se conserva su historial.',409)
        reason=data.get('reason')
        if not isinstance(reason,str) or not 5<=len(reason.strip())<=500:
            raise APIError('Ingresá un motivo de corrección de entre 5 y 500 caracteres')
        service_rows=data.get('services')
        allowed={'rent_amount','other_charges','discounts','due_date','notes'}
        if set(data)-allowed-{'reason', 'services'}:
            raise APIError('Campo de corrección no admitido')
        fields=payload(RentCharge,{key:value for key,value in data.items() if key in allowed})
        previous={key:serialize(record)[key] for key in allowed}
        previous['rent_calculation'] = record.rent_calculation
        previous['services'] = [serialize(line) for line in record.utility_lines]
        if service_rows is not None:
            services = FinanceService.validate_charge_services(service_rows)
            for line in record.utility_lines: db.session.delete(line)
            db.session.flush()
            for service in services:
                db.session.add(UtilityBillingLine(charge_id=record.id, contract_id=record.contract_id, period_year=record.period_year, period_month=record.period_month, service=service['service'], description=service['name'], destination='agency', amount=Decimal(service['reference_amount'])))
            db.session.flush()
            db.session.expire(record, ['utility_lines'])
        for key,value in fields.items():setattr(record,key,value)
        if 'rent_amount' in fields:
            record.rent_calculation = {'manual': True, 'amount': str(record.rent_amount),
                                       'start': record.billing_start.isoformat() if record.billing_start else None,
                                       'end': record.billing_end.isoformat() if record.billing_end else None}
        record.total_amount=record.rent_amount+record.other_charges-record.discounts
        utility_total = sum((line.amount for line in record.utility_lines if line.destination == 'agency'), ZERO)
        if record.other_charges < utility_total or record.total_amount < utility_total:
            raise APIError('La mensualidad debe conservar el importe de servicios incluido al generarla')
        if record.total_amount<0:raise APIError('Los descuentos superan la mensualidad')
        if not record.contract.start_date<=record.due_date<=record.contract.end_date:
            raise APIError('El vencimiento debe estar dentro del contrato')
        validate(record)
        record.status=record.calculated_status
        db.session.add(ChargeRevision(charge_id=record.id,created_by_id=creator_id,reason=reason.strip(),
            previous_data=previous,new_data={**{key:serialize(record)[key] for key in allowed}, 'services':[serialize(line) for line in record.utility_lines]}))
        db.session.flush()
        return serialize(record)
