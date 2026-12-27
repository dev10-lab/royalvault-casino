"""Initial RoyalVault social casino schema (20 normalized tables)

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-27 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op

from app.database.session import Base
from app.database import models  # noqa: F401

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    Base.metadata.create_all(bind=bind)


def downgrade() -> None:
    bind = op.get_bind()
    Base.metadata.drop_all(bind=bind)
