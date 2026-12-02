
from django.conf import settings
from django.db import models
from django.utils import timezone

from records.models import Parish


class StaffProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="staff_profile",
    )
    parish = models.ForeignKey(
        Parish,
        on_delete=models.PROTECT,
        related_name="staff_members",
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.email} - {self.parish.name}"


class ParishAccessCode(models.Model):
    parish = models.OneToOneField(
        Parish,
        on_delete=models.CASCADE,
        related_name="access_code",
    )
    code_hash = models.CharField(max_length=128)
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)
    code_plain = models.CharField(max_length=20, blank=True)
    def get_code(self):
        return self.code_plain

    def __str__(self):
        return f"Access code - {self.parish.name}"


class EmailOTP(models.Model):
    PURPOSE_CHOICES = [
        ("REGISTER", "Registration"),
        ("LOGIN", "Login"),
    ]

    email = models.EmailField(db_index=True)
    code_hash = models.CharField(max_length=128)
    purpose = models.CharField(max_length=20, choices=PURPOSE_CHOICES)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def has_expired(self):
        return timezone.now() >= self.expires_at

    def __str__(self):
        return f"{self.email} - {self.purpose}"


class PendingRegistration(models.Model):
    full_name = models.CharField(max_length=200)
    email = models.EmailField(unique=True)
    parish = models.ForeignKey(
        Parish,
        on_delete=models.PROTECT,
        related_name="pending_registrations",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.full_name} - {self.email}"

class Subscription(models.Model):
    PENDING, APPROVED, REJECTED = "PENDING", "APPROVED", "REJECTED"
    STATUSES = [(PENDING, "Pending"), (APPROVED, "Approved"), (REJECTED, "Rejected")]

    parish = models.ForeignKey(Parish, on_delete=models.CASCADE, related_name="subscriptions")
    year = models.PositiveSmallIntegerField()
    amount = models.PositiveIntegerField(default=0)
    reference = models.CharField(max_length=100)
    paid_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                on_delete=models.SET_NULL, related_name="+")
    status = models.CharField(max_length=10, choices=STATUSES, default=PENDING)
    created_at = models.DateTimeField(auto_now_add=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    tx_ref = models.CharField(max_length=80, unique=True, null=True, blank=True)
    provider_id = models.CharField(max_length=60, blank=True)
    note = models.CharField(max_length=200, blank=True) 
    def __str__(self):
        return f"{self.parish.name} {self.year} ({self.status})"    
