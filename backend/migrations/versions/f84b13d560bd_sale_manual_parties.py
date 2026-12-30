"""Allow entering buyer and seller names without creating contacts."""
from alembic import op
import sqlalchemy as sa

revision = 'f84b13d560bd'
down_revision = 'e71f02c459ac'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('sale_operations') as batch:
        batch.add_column(sa.Column('buyer_name', sa.String(150), nullable=True))
        batch.add_column(sa.Column('seller_name', sa.String(150), nullable=True))


def downgrade():
    with op.batch_alter_table('sale_operations') as batch:
        batch.drop_column('seller_name')
        batch.drop_column('buyer_name')
