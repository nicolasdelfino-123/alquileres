from app.extensions import db
from app.models.common import utcnow


class SalesAgent(db.Model):
    __tablename__ = 'sales_agents'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False, unique=True)
    active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)


class SaleAllocation(db.Model):
    __tablename__ = 'sale_allocations'
    __table_args__ = (db.UniqueConstraint('sale_id', 'agent_id', name='uq_sale_agent'), db.CheckConstraint('amount >= 0', name='ck_sale_allocation_amount'))
    id = db.Column(db.Integer, primary_key=True)
    sale_id = db.Column(db.Integer, db.ForeignKey('sale_operations.id'), nullable=False, index=True)
    agent_id = db.Column(db.Integer, db.ForeignKey('sales_agents.id'), nullable=False)
    amount = db.Column(db.Numeric(12,2), nullable=False)


class SaleCommissionMovement(db.Model):
    __tablename__ = 'sale_commission_movements'
    __table_args__ = (db.CheckConstraint("kind IN ('receipt', 'agent_payment')", name='ck_sale_movement_kind'), db.CheckConstraint('amount > 0', name='ck_sale_movement_amount'), db.UniqueConstraint('idempotency_key', name='uq_sale_movement_key'))
    id = db.Column(db.Integer, primary_key=True)
    sale_id = db.Column(db.Integer, db.ForeignKey('sale_operations.id'), nullable=False, index=True)
    allocation_id = db.Column(db.Integer, db.ForeignKey('sale_allocations.id'), nullable=True)
    kind = db.Column(db.String(20), nullable=False)
    amount = db.Column(db.Numeric(12,2), nullable=False)
    movement_date = db.Column(db.Date, nullable=False)
    method = db.Column(db.String(30), nullable=False)
    reference = db.Column(db.String(150), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    idempotency_key = db.Column(db.String(80), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    cancelled_at = db.Column(db.DateTime, nullable=True)
    cancellation_reason = db.Column(db.Text, nullable=True)
