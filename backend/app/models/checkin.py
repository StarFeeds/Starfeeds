from __future__ import annotations

from datetime import date
from typing import TYPE_CHECKING

from sqlalchemy import Date, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.user import User


class Checkin(Base, TimestampMixin):
    """A member's private weekly check-in: what they shipped, what's blocking
    them, what's next. Only the member and admins can read it."""

    __tablename__ = "checkins"
    __table_args__ = (UniqueConstraint("user_id", "week", name="uq_checkin_user_week"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # The Monday (Lagos time) of the week this check-in is for.
    week: Mapped[date] = mapped_column(Date, index=True)
    shipped: Mapped[str] = mapped_column(Text)
    blocker: Mapped[str | None] = mapped_column(Text, nullable=True)
    next_step: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped["User"] = relationship(foreign_keys=[user_id])
