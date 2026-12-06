"""Remember the role used when creating a contact; existing links remain authoritative."""
from alembic import op
import sqlalchemy as sa

revision = 'd82e64f913ac'
down_revision = 'c96f12b74e21'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('persons', sa.Column('registration_role', sa.String(20), nullable=True))


def downgrade():
    op.drop_column('persons', 'registration_role')
