from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserBase(BaseModel):
    email: EmailStr
    username: str = Field(min_length=3, max_length=50)
    full_name: str = Field(min_length=1, max_length=120)


class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)
    # WhatsApp / contact number (optional at signup).
    phone: str | None = Field(default=None, max_length=40)
    # The ?ref= the visitor arrived with (campaign name or inviter's username).
    ref: str | None = Field(default=None, max_length=200)


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: int
    username: str
    full_name: str
    headline: str
    bio: str | None = None
    avatar_url: str | None = None
    # Reads User.show_online_status so the "Show when I'm online" pref is honored
    # everywhere this user is shown to others.
    is_online: bool = Field(default=False, validation_alias="show_online_status")


class UserMe(UserPublic):
    email: EmailStr
    phone: str | None = None
    created_at: datetime
    notification_prefs: dict = {}
    is_admin: bool = False
    is_active: bool = True


class UserUpdate(BaseModel):
    """Partial profile/account update — every field is optional."""

    full_name: str | None = Field(default=None, min_length=1, max_length=120)
    headline: str | None = Field(default=None, max_length=120)
    bio: str | None = None
    avatar_url: str | None = None  # may be a long data: URL
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=40)


class NotificationPrefsUpdate(BaseModel):
    """Notification / visibility preference toggles (all optional)."""

    comments: bool | None = None
    collab: bool | None = None
    mentions: bool | None = None
    announcements: bool | None = None
    weekly: bool | None = None
    important: bool | None = None
    public_profile: bool | None = None
    show_online: bool | None = None
    email_activity: bool | None = None
    tips: bool | None = None
    checkin: bool | None = None
