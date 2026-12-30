from datetime import date
from decimal import Decimal, InvalidOperation
from flask import Blueprint, jsonify, request
from sqlalchemy import select
from app.controllers.management_controller import json_body
from app.extensions import db
from app.models import SaleOperation
from app.models.sales_workflow_model import SalesAgent, SaleAllocation, SaleCommissionMovement
from app.models.common import business_today, utcnow, ZERO
from app.services.management_service import APIError, get_record, serialize, transactional

sales_bp = Blueprint('sales_workflow', __name__)


def cash(value, allow_zero=False):
    try:
        result = Decimal(str(value))
        if not result.is_finite() or result < 0 or (not allow_zero and result == 0) or result >= Decimal('10000000000') or result != result.quantize(Decimal('.01')):
            raise ValueError()
        return result
    except (ValueError, InvalidOperation, TypeError):
        raise APIError('Ingresá un importe válido con hasta dos decimales') from None


def rows(sale_id):
    allocations = list(db.session.scalars(select(SaleAllocation).where(SaleAllocation.sale_id == sale_id)))
    movements = list(db.session.scalars(select(SaleCommissionMovement).where(SaleCommissionMovement.sale_id == sale_id).order_by(SaleCommissionMovement.movement_date.desc(), SaleCommissionMovement.id.desc())))
    return allocations, movements


def totals(movements):
    return (sum((m.amount for m in movements if not m.cancelled_at and m.kind == 'receipt'), ZERO), sum((m.amount for m in movements if not m.cancelled_at and m.kind == 'agent_payment'), ZERO))


@sales_bp.route('/sales-agents', methods=['GET', 'POST'])
def agents():
    if request.method == 'GET':
        return jsonify([serialize(a) for a in db.session.scalars(select(SalesAgent).order_by(SalesAgent.name))])
    data=json_body()
    if set(data) != {'name'} or not isinstance(data['name'],str) or not 1 <= len(data['name'].strip()) <= 150:
        raise APIError('Ingresá el nombre del vendedor')
    name=data['name'].strip()
    if any(a.name.casefold()==name.casefold() for a in db.session.scalars(select(SalesAgent))):
        raise APIError('Ya existe un vendedor con ese nombre',409)
    agent=SalesAgent(name=name,active=True);db.session.add(agent);db.session.commit()
    return jsonify(serialize(agent)),201


@sales_bp.put('/sales-agents/<int:agent_id>')
@transactional
def update_agent(agent_id):
    agent=get_record(SalesAgent,agent_id,lock=True);data=json_body()
    if set(data) != {'name'} or not isinstance(data['name'],str) or not 1 <= len(data['name'].strip()) <= 150:
        raise APIError('Ingresá el nombre del vendedor')
    name=data['name'].strip()
    if any(other.id != agent.id and other.name.casefold()==name.casefold() for other in db.session.scalars(select(SalesAgent))):
        raise APIError('Ya existe un vendedor con ese nombre',409)
    agent.name=name;db.session.flush()
    return jsonify(serialize(agent))


@sales_bp.get('/sales/<int:sale_id>/workflow')
def workflow(sale_id):
    sale=get_record(SaleOperation,sale_id); allocations,movements=rows(sale_id)
    received, paid=totals(movements)
    return jsonify(sale=serialize(sale), allocations=[serialize(a) for a in allocations], movements=[serialize(m) for m in movements], received=str(received), paid_to_agents=str(paid), pending_receipt=str(max(sale.commission-received,ZERO)), available_for_agents=str(max(received-paid,ZERO)))


@sales_bp.post('/sales/<int:sale_id>/allocations')
@transactional
def allocate(sale_id):
    sale=get_record(SaleOperation,sale_id,lock=True);data=json_body()
    if set(data) != {'agent_id','amount'} or type(data['agent_id']) is not int:
        raise APIError('Seleccioná el vendedor y su comisión')
    agent=get_record(SalesAgent,data['agent_id'])
    if not agent.active or sale.status=='cancelled' or sale.stage=='cancelled':
        raise APIError('No se puede asignar a esta operación')
    amount=cash(data['amount'],allow_zero=True); allocations,movements=rows(sale_id)
    allocation=next((a for a in allocations if a.agent_id==agent.id),None)
    already_paid=sum((m.amount for m in movements if not m.cancelled_at and m.kind=='agent_payment' and allocation and m.allocation_id==allocation.id),ZERO)
    if amount<already_paid:
        raise APIError('El reparto no puede ser menor a los pagos registrados')
    if amount+sum((a.amount for a in allocations if a is not allocation),ZERO)+(sale.agency_commission or ZERO)>sale.commission:
        raise APIError('La suma de repartos y comisión inmobiliaria supera la comisión acordada')
    if allocation: allocation.amount=amount
    else: allocation=SaleAllocation(sale_id=sale_id,agent_id=agent.id,amount=amount);db.session.add(allocation)
    db.session.flush();return jsonify(serialize(allocation)),201


@sales_bp.post('/sales/<int:sale_id>/movements')
@transactional
def movement(sale_id):
    sale=get_record(SaleOperation,sale_id,lock=True);data=json_body()
    allowed={'kind','amount','movement_date','method','reference','notes','idempotency_key','allocation_id'}
    if set(data)-allowed or data.get('kind') not in {'receipt','agent_payment'} or data.get('method') not in {'transfer','cash','deposit','other'}:
        raise APIError('Revisá los datos del movimiento')
    key=data.get('idempotency_key')
    if not isinstance(key,str) or not 8<=len(key)<=80: raise APIError('Falta la clave del movimiento')
    existing=db.session.scalar(select(SaleCommissionMovement).where(SaleCommissionMovement.idempotency_key==key))
    if existing:
        if existing.cancelled_at: raise APIError('El movimiento anterior con esta clave fue anulado',409)
        if (existing.sale_id != sale_id or existing.kind != data.get('kind') or existing.amount != cash(data.get('amount')) or existing.movement_date.isoformat() != data.get('movement_date') or existing.method != data.get('method') or existing.allocation_id != data.get('allocation_id') or (existing.reference or None) != (data.get('reference') or None) or (existing.notes or None) != (data.get('notes') or None)):
            raise APIError('La clave ya fue utilizada para otro movimiento',409)
        return jsonify(serialize(existing)),200
    try: day=date.fromisoformat(data.get('movement_date',''))
    except (ValueError,TypeError): raise APIError('Ingresá una fecha válida') from None
    if day>business_today(): raise APIError('La fecha no puede ser futura')
    if sale.status=='cancelled' or sale.stage=='cancelled': raise APIError('La operación está cancelada')
    amount=cash(data.get('amount')); allocations,movements=rows(sale_id); received,paid=totals(movements)
    allocation_id=data.get('allocation_id')
    if data['kind']=='receipt':
        if allocation_id is not None: raise APIError('Un cobro no se asigna a un vendedor')
        if received+amount>sale.commission: raise APIError('El cobro supera la comisión pendiente')
    else:
        allocation=next((a for a in allocations if a.id==allocation_id),None)
        if not allocation: raise APIError('Seleccioná un vendedor con reparto asignado')
        agent_paid=sum((m.amount for m in movements if not m.cancelled_at and m.kind=='agent_payment' and m.allocation_id==allocation.id),ZERO)
        if agent_paid+amount>allocation.amount: raise APIError('El pago supera la comisión asignada al vendedor')
        if paid+amount>received: raise APIError('El pago supera las comisiones efectivamente cobradas y disponibles')
        check_days={day} | {m.movement_date for m in movements if not m.cancelled_at and m.movement_date>=day}
        for check_day in check_days:
            received_at_date=sum((m.amount for m in movements if not m.cancelled_at and m.kind=='receipt' and m.movement_date<=check_day),ZERO)
            paid_at_date=sum((m.amount for m in movements if not m.cancelled_at and m.kind=='agent_payment' and m.movement_date<=check_day),ZERO)
            if paid_at_date+amount>received_at_date:
                raise APIError('El pago supera lo cobrado disponible en una de las fechas registradas')
    for field,limit in [('reference',150),('notes',2000)]:
        if data.get(field) is not None and (not isinstance(data[field],str) or len(data[field])>limit): raise APIError('Revisá referencia y observaciones')
    record=SaleCommissionMovement(sale_id=sale_id,allocation_id=allocation_id,kind=data['kind'],amount=amount,movement_date=day,method=data['method'],reference=data.get('reference') or None,notes=data.get('notes') or None,idempotency_key=key)
    db.session.add(record);db.session.flush();return jsonify(serialize(record)),201


@sales_bp.post('/sales/<int:sale_id>/movements/<int:movement_id>/cancel')
@transactional
def cancel_movement(sale_id,movement_id):
    get_record(SaleOperation,sale_id,lock=True);record=get_record(SaleCommissionMovement,movement_id,lock=True);data=json_body()
    reason=data.get('reason')
    if record.sale_id!=sale_id: raise APIError('Movimiento no encontrado',404)
    if record.cancelled_at: raise APIError('El movimiento ya está anulado',409)
    if not isinstance(reason,str) or not 5<=len(reason.strip())<=500: raise APIError('Ingresá un motivo de al menos 5 caracteres')
    _,movements=rows(sale_id);received,paid=totals(movements)
    if record.kind=='receipt':
        remaining=[m for m in movements if not m.cancelled_at and m.id!=record.id]
        dates=sorted({m.movement_date for m in remaining})
        if any(sum((m.amount for m in remaining if m.kind=='agent_payment' and m.movement_date<=day),ZERO) > sum((m.amount for m in remaining if m.kind=='receipt' and m.movement_date<=day),ZERO) for day in dates):
            raise APIError('Primero anulá los pagos a vendedores que dependen de este cobro')
    record.cancelled_at=utcnow();record.cancellation_reason=reason.strip();db.session.flush();return jsonify(serialize(record))


@sales_bp.get('/sales-allocations')
def all_allocations():
    return jsonify([serialize(row) for row in db.session.scalars(select(SaleAllocation))])


@sales_bp.get('/sales-movements')
def all_movements():
    return jsonify([serialize(row) for row in db.session.scalars(select(SaleCommissionMovement))])
