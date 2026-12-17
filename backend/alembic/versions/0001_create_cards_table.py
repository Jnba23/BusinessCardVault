"""create cards table with pgvector embedding and hnsw index

Revision ID: 0001
Revises:
Create Date: 2026-12-14 00:35:00.000000

"""
from typing import Sequence, Union

from alembic import op
from pgvector.sqlalchemy import Vector
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0001"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector;")
    op.create_table(
        "cards",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("full_name", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=255), nullable=False),
        sa.Column("company", sa.String(length=255), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("phone", sa.String(length=100), nullable=True),
        sa.Column("website", sa.String(length=500), nullable=True),
        sa.Column("location", sa.String(length=255), nullable=True),
        sa.Column("tags", postgresql.ARRAY(sa.String(length=100)), nullable=False),
        sa.Column("semantic_summary", sa.Text(), nullable=False),
        sa.Column("raw_input", sa.Text(), nullable=True),
        sa.Column("template", sa.String(length=50), nullable=False),
        sa.Column("accent_token", sa.String(length=50), nullable=False),
        sa.Column("tagline", sa.String(length=255), nullable=False),
        sa.Column("embedding", Vector(1536), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_cards_full_name", "cards", ["full_name"], unique=False)
    op.create_index("ix_cards_company", "cards", ["company"], unique=False)
    op.execute(
        "CREATE INDEX ix_cards_embedding_hnsw ON cards "
        "USING hnsw (embedding vector_cosine_ops);"
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS ix_cards_embedding_hnsw;")
    op.drop_index("ix_cards_company", table_name="cards")
    op.drop_index("ix_cards_full_name", table_name="cards")
    op.drop_table("cards")
