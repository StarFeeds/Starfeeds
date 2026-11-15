"""Weekly check-ins: every member answers "What did you ship?", "What's
blocking you?" and "What's next?" once a week. Answers are private to the
member and admins; admins see weekly totals for traction reporting.

Weeks run Monday to Sunday, Lagos time. The daily cron (POST
/internal/reminders/daily) calls send_checkin_reminders, which notifies each
member who hasn't checked in yet, at most once a week.
"""

from __future__ import annotations

import logging
from datetime import date, timedelta

from sqlalchemy import or_, select

from app.db.session import AsyncSessionLocal
from app.featured import lagos_today
from app.models import Checkin, Notification, User
from app.realtime import push_notification

logger = logging.getLogger("app.checkins")

REMINDER_TEXT = "It's time for your weekly check-in: what did you ship, and what's blocking you?"


def current_week() -> date:
    """The Monday of this week, Lagos time."""
    today = lagos_today()
    return today - timedelta(days=today.weekday())


def streak(weeks: set[date], this_week: date) -> int:
    """Consecutive weeks checked in, ending this week (or last week, if this
    week's check-in isn't in yet)."""
    week = this_week if this_week in weeks else this_week - timedelta(days=7)
    n = 0
    while week in weeks:
        n += 1
        week -= timedelta(days=7)
    return n


async def send_checkin_reminders() -> int:
    """Remind every active member who hasn't checked in this week (once a week)."""
    week = current_week()
    async with AsyncSessionLocal() as db:
        checked_in = select(Checkin.user_id).where(Checkin.week == week)
        users = (
            await db.scalars(
                select(User).where(
                    User.is_active.is_(True),
                    or_(User.checkin_reminded_week.is_(None), User.checkin_reminded_week < week),
                    User.id.not_in(checked_in),
                )
            )
        ).all()
        notifs = []
        for u in users:
            u.checkin_reminded_week = week
            if u.wants_notification("checkin"):
                n = Notification(user_id=u.id, type="checkin", text=REMINDER_TEXT)
                db.add(n)
                notifs.append(n)
        await db.commit()
        for n in notifs:
            await db.refresh(n)
            await push_notification(n.user_id, n, None)
    logger.info("Sent %s check-in reminders for week %s", len(notifs), week)
    return len(notifs)
