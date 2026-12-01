from django.db.models import Count
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view
from rest_framework.response import Response

from records.models import Parish
from .models import ParishAccessCode, PendingRegistration, StaffProfile, Subscription
from .subscription import now_local

RANK = {"PAID": 3, "PENDING": 2, "REJECTED": 1}
LABEL = {Subscription.APPROVED: "PAID", Subscription.PENDING: "PENDING", Subscription.REJECTED: "REJECTED"}


def _guard(request):
    u = request.user
    if not (u and u.is_authenticated and u.is_superuser):
        return Response({"detail": "Admins only."}, status=403)
    return None


@api_view(["GET"])
def admin_control(request):
    denied = _guard(request)
    if denied:
        return denied

    year = now_local().year
    state = {}
    for s in Subscription.objects.filter(year=year):
        label = LABEL[s.status]
        if RANK[label] > RANK.get(state.get(s.parish_id), 0):
            state[s.parish_id] = label

    codes = {c.parish_id: c.code_plain for c in ParishAccessCode.objects.all()}
    staff_counts = dict(StaffProfile.objects.order_by().values_list("parish_id").annotate(n=Count("id")))

    parishes = [
        {"id": p.id, "name": p.name, "is_active": p.is_active, "access_code": codes.get(p.id, ""),
         "payment": state.get(p.id, "UNPAID"), "staff": staff_counts.get(p.id, 0),
         "baptisms": p.baptisms, "communions": p.communions, "confirmations": p.confirmations, "matrimonies": p.matrimonies}
        for p in Parish.objects.annotate(
            baptisms=Count("baptism_records", distinct=True),
            communions=Count("communion_records", distinct=True),
            confirmations=Count("confirmation_records", distinct=True),
            matrimonies=Count("matrimony_records", distinct=True),
        ).order_by("name")
    ]

    staff = [
        {"id": s.user_id, "name": s.user.first_name, "email": s.user.email, "parish_id": s.parish_id,
         "parish": s.parish.name, "is_active": s.is_active and s.user.is_active,
         "last_login": s.user.last_login, "joined": s.user.date_joined}
        for s in StaffProfile.objects.select_related("user", "parish").order_by("parish__name", "user__first_name")
    ]

    payments = [
        {"id": s.id, "parish": s.parish.name, "year": s.year, "amount": s.amount, "reference": s.reference,
         "status": LABEL[s.status], "by": s.paid_by.email if s.paid_by else "",
         "created_at": s.created_at, "paid_at": s.approved_at}
        for s in Subscription.objects.select_related("parish", "paid_by").order_by("-created_at")[:300]
    ]

    pending = [
        {"id": r.id, "email": r.email, "name": r.full_name, "parish": r.parish.name}
        for r in PendingRegistration.objects.select_related("parish")
    ]
    return Response({"year": year, "parishes": parishes, "staff": staff, "payments": payments, "signups": pending})


@api_view(["POST"])
def admin_staff_action(request, user_id, action):
    denied = _guard(request)
    if denied:
        return denied
    if action not in ("activate", "deactivate"):
        return Response({"error": "Unknown action."}, status=400)
    try:
        profile = StaffProfile.objects.get(user_id=user_id)
    except StaffProfile.DoesNotExist:
        return Response({"error": "Staff member not found."}, status=404)
    profile.is_active = action == "activate"
    profile.save(update_fields=["is_active"])
    if not profile.is_active:
        Token.objects.filter(user_id=user_id).delete()   # signed out immediately
    return Response({"id": user_id, "is_active": profile.is_active})


@api_view(["POST"])
def admin_parish_action(request, parish_id, action):
    denied = _guard(request)
    if denied:
        return denied
    try:
        parish = Parish.objects.get(id=parish_id)
    except Parish.DoesNotExist:
        return Response({"error": "Parish not found."}, status=404)

    if action in ("activate", "deactivate"):
        parish.is_active = action == "activate"
        parish.save(update_fields=["is_active"])
    elif action == "grant":
        year = now_local().year
        Subscription.objects.get_or_create(
            parish=parish, year=year, status=Subscription.APPROVED,
            defaults={"reference": f"ADMIN-{parish.id}-{year}", "amount": 0,
                      "approved_at": timezone.now(), "paid_by": request.user,
                      "note": "Granted by the administrator"},
        )
    else:
        return Response({"error": "Unknown action."}, status=400)
    return Response({"id": parish.id, "is_active": parish.is_active})


@api_view(["DELETE"])
def admin_pending_delete(request, pending_id):
    denied = _guard(request)
    if denied:
        return denied
    PendingRegistration.objects.filter(id=pending_id).delete()
    return Response(status=204)