"""Add account name to users

Revision ID: fb13667dd43d
Revises: 67a40542125c
Create Date: 2026-12-20 13:54:42.955923

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'fb13667dd43d'
down_revision = '67a40542125c'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.add_column(sa.Column('name', sa.String(length=120), nullable=True))

    op.execute(sa.text(
        "UPDATE users SET name = COALESCE("
        "(SELECT full_name FROM customers WHERE customers.user_id = users.id), "
        "(SELECT display_name FROM admins WHERE admins.user_id = users.id), "
        "email)"
    ))

    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.alter_column('name', existing_type=sa.String(length=120), nullable=False)


def downgrade():
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.drop_column('name')
