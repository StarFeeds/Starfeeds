"""Weekly check-ins (see app/checkins.py). Members read and write only their
own; admins get weekly totals, every answer, and a CSV for reporting."""

from __future__ import annotations

import csv
import io
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Query, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.api.deps import AdminUser, CurrentUser, DbSession
from app.checkins import current_week, streak
from app.models import Checkin, User
from app.schemas.user import UserPublic

router = APIRouter(tags=["checkins"])

HISTORY_WEEKS = 12


class CheckinIn(BaseModel):
    shipped: str = Field(min_length=1, max_length=1000)
    blocker: str | None = Field(default=None, max_length=1000)
    next_step: str | None = Field(default=None, max_length=1000)


class CheckinOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    week: date
    shipped: str
    blocker: str | None = None
    next_step: str | None = None
    updated_at: datetime


class MyCheckins(BaseModel):
    week: date
    current: CheckinOut | None
    history: list[CheckinOut]
    streak: int
    total: int


class AdminCheckinOut(CheckinOut):
    user: UserPublic


class WeekRow(BaseModel):
    week: date
    checked_in: int
    members: int
    blocked: int


class CheckinSummary(BaseModel):
    week: date
    weeks: list[WeekRow]
    total_checkins: int
    builders_ever: int
    streak_4_plus: int


@router.get("/me/checkins", response_model=MyCheckins)
async def my_checkins(db: DbSession, current_user: CurrentUser) -> MyCheckins:
    week = current_week()
    rows = (
        await db.scalars(
            select(Checkin).where(Checkin.user_id == current_user.id).order_by(Checkin.week.desc())
        )
    ).all()
    current = next((c for c in rows if c.week == week), None)
    return MyCheckins(
        week=week,
        current=current,
        history=[c for c in rows if c.week != week][:HISTORY_WEEKS],
        streak=streak({c.week for c in rows}, week),
        total=len(rows),
    )


@router.put("/me/checkin", response_model=CheckinOut)
async def save_checkin(payload: CheckinIn, db: DbSession, current_user: CurrentUser) -> Checkin:
    """Post or edit this week's check-in."""
    week = current_week()
    checkin = await db.scalar(select(Checkin).where(Checkin.user_id == current_user.id, Checkin.week == week))
    if checkin is None:
        checkin = Checkin(user_id=current_user.id, week=week, shipped="")
        db.add(checkin)
    checkin.shipped = payload.shipped.strip()
    checkin.blocker = (payload.blocker or "").strip() or None
    checkin.next_step = (payload.next_step or "").strip() or None
    checkin.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(checkin)
    return checkin


@router.get("/admin/checkins/summary", response_model=CheckinSummary)
async def checkin_summary(
    db: DbSession, admin: AdminUser, weeks: int = Query(default=12, ge=1, le=104)
) -> CheckinSummary:
    """Week-by-week totals: who checked in, out of how many members, and how many were blocked."""
    this_week = current_week()
    start = this_week - timedelta(days=7 * (weeks - 1))
    per_week = {
        w: (n, b)
        for w, n, b in (
            await db.execute(
                select(Checkin.week, func.count(), func.count(Checkin.blocker))
                .where(Checkin.week >= start)
                .group_by(Checkin.week)
            )
        ).all()
    }
    signups = (await db.scalars(select(User.created_at).where(User.is_active.is_(True)))).all()
    signups = [t if t.tzinfo else t.replace(tzinfo=timezone.utc) for t in signups]
    rows = []
    for i in range(weeks):
        w = this_week - timedelta(days=7 * i)
        week_end = datetime.combine(w + timedelta(days=7), datetime.min.time(), tzinfo=timezone.utc)
        n, b = per_week.get(w, (0, 0))
        rows.append(WeekRow(week=w, checked_in=n, members=sum(1 for t in signups if t < week_end), blocked=b))

    by_user: dict[int, set[date]] = defaultdict(set)
    for uid, w in (await db.execute(select(Checkin.user_id, Checkin.week))).all():
        by_user[uid].add(w)
    return CheckinSummary(
        week=this_week,
        weeks=rows,
        total_checkins=sum(len(w) for w in by_user.values()),
        builders_ever=len(by_user),
        streak_4_plus=sum(1 for w in by_user.values() if streak(w, this_week) >= 4),
    )


@router.get("/admin/checkins", response_model=list[AdminCheckinOut])
async def admin_checkins(db: DbSession, admin: AdminUser, week: date | None = None) -> list[Checkin]:
    """Every check-in for one week (this week by default), newest first."""
    rows = await db.scalars(
        select(Checkin)
        .options(selectinload(Checkin.user))
        .where(Checkin.week == (week or current_week()))
        .order_by(Checkin.updated_at.desc())
    )
    return list(rows.all())


@router.get("/admin/checkins/export.csv")
async def export_checkins(db: DbSession, admin: AdminUser) -> Response:
    """All check-ins as a CSV, for building reports."""
    rows = (
        await db.scalars(
            select(Checkin).options(selectinload(Checkin.user)).order_by(Checkin.week.desc(), Checkin.id)
        )
    ).all()
    buf = io.StringIO()
    out = csv.writer(buf)
    out.writerow(["week", "username", "name", "shipped", "blocker", "next_step", "updated_at"])
    for c in rows:
        out.writerow(
            [c.week, c.user.username, c.user.full_name, c.shipped, c.blocker or "", c.next_step or "", c.updated_at.isoformat()]
        )
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=likeminds-checkins.csv"},
    )
