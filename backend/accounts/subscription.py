from datetime import datetime
from zoneinfo import ZoneInfo

from django.utils import timezone

from .models import StaffProfile, Subscription

TZ = ZoneInfo("Africa/Kampala")


def now_local():
    return timezone.now().astimezone(TZ)


def year_end(year):
    """The moment a year's access ends: 1 January of the next year."""
    return datetime(year + 1, 1, 1, tzinfo=TZ)


def user_parish(user):
    if user.is_superuser:
        return None
    try:
        return user.staff_profile.parish
    except StaffProfile.DoesNotExist:
        return None


def paid_years(parish):
    return set(
        Subscription.objects.filter(parish=parish, status=Subscription.APPROVED)
        .values_list("year", flat=True)
    )


def has_access(user):
    if not user or not user.is_authenticated:
        return False
    if user.is_superuser:
        return True
    parish = user_parish(user)
    return parish is not None and parish.is_active and now_local().year in paid_years(parish)