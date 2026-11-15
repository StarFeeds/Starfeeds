from __future__ import annotations

import sqlalchemy as sa
from datetime import date, datetime

from sqlalchemy import JSON, Date, DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

DEFAULT_NOTIFICATION_PREFS: dict[str, bool] = {
    "comments": True,
    "collab": True,
    "mentions": False,
    "announcements": True,
    "weekly": True,
    "important": True,
    "public_profile": True,
    "show_online": True,
    # Email me when someone comments, asks to join, accepts, or messages me.
    "email_activity": True,
    # "Getting started" nudges for members who haven't posted or joined yet.
    "tips": True,
    # Weekly "time for your check-in" reminder.
    "checkin": True,
}


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    username: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120))
    hashed_password: Mapped[str] = mapped_column(String(255))

    headline: Mapped[str] = mapped_column(String(120), default="Innovator")
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Text (not String(500)) so it can hold a resized data: URL avatar.
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(40), nullable=True)
    # Signup metadata for admin visibility.
    signup_ip: Mapped[str | None] = mapped_column(String(64), nullable=True)
    signup_location: Mapped[str | None] = mapped_column(String(160), nullable=True)
    # Where they came from: the ?ref= on the link they arrived by (a campaign
    # like "unilag", or a member's username), and that member if it was one.
    signup_source: Mapped[str | None] = mapped_column(String(60), nullable=True, index=True)
    referred_by_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    is_online: Mapped[bool] = mapped_column(default=False)
    is_admin: Mapped[bool] = mapped_column(default=False, server_default=sa.false())
    is_active: Mapped[bool] = mapped_column(default=True, server_default=sa.true())

    notification_prefs: Mapped[dict] = mapped_column(
        JSON, default=lambda: dict(DEFAULT_NOTIFICATION_PREFS)
    )
    # When we last sent an activity email (throttles them; see app/activity_email.py).
    last_activity_email_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    # Last time a live session connected or disconnected (see app/presence.py).
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # "Come back" emails sent to an inactive member, and when (app/nudges.py).
    nudge_count: Mapped[int] = mapped_column(default=0, server_default="0")
    last_nudge_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # When we last sent the weekly digest (see app/digest.py).
    last_digest_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Week (its Monday) we last reminded them to check in (see app/checkins.py).
    checkin_reminded_week: Mapped[date | None] = mapped_column(Date, nullable=True)

    @property
    def show_online_status(self) -> bool:
        """Online status as OTHERS should see it — respects the show_online pref."""
        if not self.is_online:
            return False
        return bool((self.notification_prefs or {}).get("show_online", True))

    def wants_notification(self, notif_type: str) -> bool:
        """Whether this user wants a notification of the given type."""
        mapping = {"comment": "comments", "collab": "collab", "system": "announcements", "checkin": "checkin"}
        key = mapping.get(notif_type)
        if key is None:
            return True  # e.g. "upvote" has no toggle — always deliver
        return bool((self.notification_prefs or {}).get(key, True))

    @property
    def wants_activity_email(self) -> bool:
        return bool((self.notification_prefs or {}).get("email_activity", True))

    ideas: Mapped[list["Idea"]] = relationship(
        back_populates="author", cascade="all, delete-orphan"
    )
    upvotes: Mapped[list["Upvote"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    saved: Mapped[list["SavedIdea"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    comments: Mapped[list["Comment"]] = relationship(
        back_populates="author", cascade="all, delete-orphan"
    )


from app.models.idea import Comment, Idea, SavedIdea, Upvote  # noqa: E402,F401
