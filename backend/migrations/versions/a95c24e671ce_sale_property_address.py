"""Store a separate address for a sale without changing property records."""
from alembic import op
import sqlalchemy as sa

revision = 'a95c24e671ce'
down_revision = 'f84b13d560bd'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('sale_operations') as batch:
        batch.add_column(sa.Column('property_address', sa.String(250), nullable=True))


def downgrade():
    with op.batch_alter_table('sale_operations') as batch:
        batch.drop_column('property_address')
