from app.extensions import db
from app.models.common import utcnow


class UtilityBillingLine(db.Model):
    """A separately identifiable service amount for a contract and month."""
    __tablename__ = 'utility_billing_lines'
    __table_args__ = (
        db.ForeignKeyConstraint(['charge_id', 'contract_id'], ['rent_charges.id', 'rent_charges.contract_id'], name='fk_utility_line_charge_contract'),
        db.UniqueConstraint('contract_id', 'period_year', 'period_month', 'service', name='uq_utility_billing_period_service'),
        db.CheckConstraint('period_month BETWEEN 1 AND 12 AND period_year BETWEEN 1 AND 9999', name='ck_utility_billing_period'),
        db.CheckConstraint('amount >= 0', name='ck_utility_billing_amount'),
        db.CheckConstraint("destination IN ('tenant', 'owner', 'agency')", name='ck_utility_billing_destination'),
    )
    id = db.Column(db.Integer, primary_key=True)
    contract_id = db.Column(db.Integer, db.ForeignKey('rental_contracts.id'), nullable=False, index=True)
    charge_id = db.Column(db.Integer, nullable=False, index=True)
    period_year = db.Column(db.Integer, nullable=False)
    period_month = db.Column(db.Integer, nullable=False)
    service = db.Column(db.String(100), nullable=False)
    description = db.Column(db.String(100), nullable=False)
    destination = db.Column(db.String(20), nullable=False)
    amount = db.Column(db.Numeric(12, 2), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
