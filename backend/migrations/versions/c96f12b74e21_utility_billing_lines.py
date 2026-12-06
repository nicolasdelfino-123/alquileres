"""Separate monthly utility billing concepts without modifying existing data."""
from alembic import op
import sqlalchemy as sa

revision = 'c96f12b74e21'
down_revision = 'b85fa1d968bc'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table('utility_billing_lines',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('contract_id', sa.Integer(), sa.ForeignKey('rental_contracts.id'), nullable=False),
        sa.Column('charge_id', sa.Integer(), nullable=False),
        sa.Column('period_year', sa.Integer(), nullable=False),
        sa.Column('period_month', sa.Integer(), nullable=False),
        sa.Column('service', sa.String(100), nullable=False),
        sa.Column('description', sa.String(100), nullable=False),
        sa.Column('destination', sa.String(20), nullable=False),
        sa.Column('amount', sa.Numeric(12, 2), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['charge_id', 'contract_id'], ['rent_charges.id', 'rent_charges.contract_id'], name='fk_utility_line_charge_contract'),
        sa.UniqueConstraint('contract_id', 'period_year', 'period_month', 'service', name='uq_utility_billing_period_service'),
        sa.CheckConstraint('period_month BETWEEN 1 AND 12 AND period_year BETWEEN 1 AND 9999', name='ck_utility_billing_period'),
        sa.CheckConstraint('amount >= 0', name='ck_utility_billing_amount'),
        sa.CheckConstraint("destination IN ('tenant', 'owner', 'agency')", name='ck_utility_billing_destination'))
    op.create_index('ix_utility_billing_lines_contract_id', 'utility_billing_lines', ['contract_id'])
    op.create_index('ix_utility_billing_lines_charge_id', 'utility_billing_lines', ['charge_id'])


def downgrade():
    op.drop_index('ix_utility_billing_lines_charge_id', table_name='utility_billing_lines')
    op.drop_index('ix_utility_billing_lines_contract_id', table_name='utility_billing_lines')
    op.drop_table('utility_billing_lines')
