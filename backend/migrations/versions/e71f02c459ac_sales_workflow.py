"""Sales agents, stages and real commission movements."""
from alembic import op
import sqlalchemy as sa

revision = 'e71f02c459ac'
down_revision = 'd82e64f913ac'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('sale_operations') as batch:
        batch.add_column(sa.Column('stage', sa.String(30), nullable=False, server_default='management'))
        batch.add_column(sa.Column('next_action', sa.String(250), nullable=True))
        batch.add_column(sa.Column('next_action_date', sa.Date(), nullable=True))
    op.execute("UPDATE sale_operations SET stage='deed' WHERE status='completed'")
    op.execute("UPDATE sale_operations SET stage='cancelled' WHERE status='cancelled'")
    op.create_table('sales_agents',sa.Column('id',sa.Integer(),primary_key=True),sa.Column('name',sa.String(150),nullable=False,unique=True),sa.Column('active',sa.Boolean(),nullable=False),sa.Column('created_at',sa.DateTime(),nullable=False))
    op.create_table('sale_allocations',sa.Column('id',sa.Integer(),primary_key=True),sa.Column('sale_id',sa.Integer(),sa.ForeignKey('sale_operations.id'),nullable=False),sa.Column('agent_id',sa.Integer(),sa.ForeignKey('sales_agents.id'),nullable=False),sa.Column('amount',sa.Numeric(12,2),nullable=False),sa.UniqueConstraint('sale_id','agent_id',name='uq_sale_agent'),sa.CheckConstraint('amount >= 0',name='ck_sale_allocation_amount'))
    op.create_index('ix_sale_allocations_sale_id','sale_allocations',['sale_id'])
    op.create_table('sale_commission_movements',sa.Column('id',sa.Integer(),primary_key=True),sa.Column('sale_id',sa.Integer(),sa.ForeignKey('sale_operations.id'),nullable=False),sa.Column('allocation_id',sa.Integer(),sa.ForeignKey('sale_allocations.id'),nullable=True),sa.Column('kind',sa.String(20),nullable=False),sa.Column('amount',sa.Numeric(12,2),nullable=False),sa.Column('movement_date',sa.Date(),nullable=False),sa.Column('method',sa.String(30),nullable=False),sa.Column('reference',sa.String(150),nullable=True),sa.Column('notes',sa.Text(),nullable=True),sa.Column('idempotency_key',sa.String(80),nullable=False),sa.Column('created_at',sa.DateTime(),nullable=False),sa.Column('cancelled_at',sa.DateTime(),nullable=True),sa.Column('cancellation_reason',sa.Text(),nullable=True),sa.CheckConstraint("kind IN ('receipt', 'agent_payment')",name='ck_sale_movement_kind'),sa.CheckConstraint('amount > 0',name='ck_sale_movement_amount'),sa.UniqueConstraint('idempotency_key',name='uq_sale_movement_key'))
    op.create_index('ix_sale_commission_movements_sale_id','sale_commission_movements',['sale_id'])
    with op.batch_alter_table('documents') as batch:
        batch.add_column(sa.Column('sale_id',sa.Integer(),nullable=True))
        batch.add_column(sa.Column('sale_movement_id',sa.Integer(),nullable=True))
        batch.create_foreign_key('fk_document_sale','sale_operations',['sale_id'],['id'])
        batch.create_foreign_key('fk_document_sale_movement','sale_commission_movements',['sale_movement_id'],['id'])
        batch.create_index('ix_documents_sale_id',['sale_id'])


def downgrade():
    with op.batch_alter_table('documents') as batch:
        batch.drop_index('ix_documents_sale_id');batch.drop_constraint('fk_document_sale_movement',type_='foreignkey');batch.drop_constraint('fk_document_sale',type_='foreignkey');batch.drop_column('sale_movement_id');batch.drop_column('sale_id')
    op.drop_index('ix_sale_commission_movements_sale_id',table_name='sale_commission_movements');op.drop_table('sale_commission_movements')
    op.drop_index('ix_sale_allocations_sale_id',table_name='sale_allocations');op.drop_table('sale_allocations');op.drop_table('sales_agents')
    with op.batch_alter_table('sale_operations') as batch:
        batch.drop_column('next_action_date');batch.drop_column('next_action');batch.drop_column('stage')
