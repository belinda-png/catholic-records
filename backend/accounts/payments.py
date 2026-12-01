import hmac
import logging
import uuid

import requests
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Subscription
from .subscription import now_local, user_parish

logger = logging.getLogger(__name__)
FLW = "https://api.flutterwave.com/v3"
TIMEOUT = 15


class ProviderError(Exception):
    """The payment provider could not be reached or answered badly."""


def _headers():
    if not settings.FLW_SECRET_KEY:
        raise ProviderError("Online payment is not set up yet. Please contact the administrator.")
    return {"Authorization": f"Bearer {settings.FLW_SECRET_KEY}", "Content-Type": "application/json"}


def _verify(sub, transaction_id=None):
    """Ask Flutterwave about this payment. Returns PAID, PENDING or FAILED."""
    try:
        if transaction_id:
            r = requests.get(f"{FLW}/transactions/{transaction_id}/verify", headers=_headers(), timeout=TIMEOUT)
        else:
            r = requests.get(f"{FLW}/transactions/verify_by_reference", params={"tx_ref": sub.tx_ref},
                             headers=_headers(), timeout=TIMEOUT)
        body = r.json()
    except ProviderError:
        raise
    except (requests.RequestException, ValueError):
        raise ProviderError("We could not reach the payment provider. Your money is safe. Please try again in a moment.")
    if r.status_code >= 500:
        raise ProviderError("The payment provider is having problems. Please try again in a moment.")

    data = body.get("data") or {}
    if body.get("status") != "success" or not data:
        return "PENDING"
    if data.get("tx_ref") != sub.tx_ref:      # someone sent a different payment's id
        return "PENDING"

    state = (data.get("status") or "").lower()
    if state == "successful":
        amount_ok = float(data.get("amount") or 0) >= sub.amount
        currency_ok = (data.get("currency") or "") == settings.SUBSCRIPTION_CURRENCY
        return "PAID" if amount_ok and currency_ok else "FAILED"
    if state in ("failed", "cancelled"):
        return "FAILED"
    return "PENDING"


def _apply(sub, outcome, provider_id=""):
    with transaction.atomic():
        sub = Subscription.objects.select_for_update().get(pk=sub.pk)
        if sub.status != Subscription.PENDING:
            return sub
        if outcome == "PAID":
            sub.status = Subscription.APPROVED
            sub.approved_at = timezone.now()
            sub.provider_id = str(provider_id or "")[:60]
        elif outcome == "FAILED":
            sub.status = Subscription.REJECTED
            sub.note = "Payment failed or the amount did not match."
        sub.save()
    return sub


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def start_payment(request):
    user = request.user
    if user.is_superuser:
        return Response({"error": "Admins do not pay."}, status=400)
    parish = user_parish(user)
    if parish is None:
        return Response({"error": "Staff profile not found."}, status=403)

    try:
        year = int(request.data.get("year") or now_local().year)
    except (TypeError, ValueError):
        return Response({"error": "Invalid year."}, status=400)
    this_year = now_local().year
    if year not in (this_year, this_year + 1):
        return Response({"error": "You can only pay for this year or next year."}, status=400)

    if Subscription.objects.filter(parish=parish, year=year, status=Subscription.APPROVED).exists():
        return Response({"status": "PAID"})
    if settings.SUBSCRIPTION_AMOUNT <= 0:
        return Response({"error": "The subscription amount is not set. Please contact the administrator."}, status=503)

    tx_ref = f"PR-{parish.id}-{year}-{uuid.uuid4().hex[:10]}"
    sub = Subscription.objects.create(
        parish=parish, year=year, amount=settings.SUBSCRIPTION_AMOUNT,
        reference=tx_ref, tx_ref=tx_ref, paid_by=user,
    )
    payload = {
        "tx_ref": tx_ref,
        "amount": settings.SUBSCRIPTION_AMOUNT,
        "currency": settings.SUBSCRIPTION_CURRENCY,
        "redirect_url": settings.SITE_URL.rstrip("/") + "/",
        "payment_options": settings.PAYMENT_OPTIONS,
        "customer": {"email": user.email, "name": user.first_name or parish.name},
        "customizations": {"title": "Parish Records", "description": f"{parish.name} yearly subscription {year}"},
        "meta": {"parish_id": parish.id, "year": year},
    }
    try:
        r = requests.post(f"{FLW}/payments", json=payload, headers=_headers(), timeout=TIMEOUT)
        link = (r.json().get("data") or {}).get("link")
    except ProviderError as e:
        sub.delete()
        return Response({"error": str(e)}, status=503)
    except (requests.RequestException, ValueError):
        sub.delete()
        return Response({"error": "We could not reach the payment provider. Please try again."}, status=503)

    if r.status_code != 200 or not link:
        logger.error("Flutterwave did not create a payment: %s %s", r.status_code, r.text[:300])
        sub.delete()
        return Response({"error": "The payment page could not be created. Please try again."}, status=503)
    return Response({"link": link, "tx_ref": tx_ref})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def verify_payment(request):
    user = request.user
    parish = user_parish(user)
    tx_ref = (request.data.get("tx_ref") or "").strip()

    if tx_ref:
        sub = Subscription.objects.filter(tx_ref=tx_ref).first()
    else:
        try:
            year = int(request.data.get("year") or now_local().year)
        except (TypeError, ValueError):
            return Response({"error": "Invalid year."}, status=400)
        sub = (Subscription.objects.filter(parish=parish, year=year, tx_ref__isnull=False)
               .order_by("-created_at").first())

    if not sub or (not user.is_superuser and sub.parish_id != getattr(parish, "id", None)):
        return Response({"error": "No payment found yet. If you just paid, wait a moment and try again."}, status=404)

    if sub.status == Subscription.APPROVED:
        return Response({"status": "PAID"})

    try:
        outcome = _verify(sub, request.data.get("transaction_id"))
    except ProviderError as e:
        return Response({"error": str(e)}, status=503)

    sub = _apply(sub, outcome, request.data.get("transaction_id"))
    return Response({"status": "PAID" if sub.status == Subscription.APPROVED else
                     "FAILED" if sub.status == Subscription.REJECTED else "PENDING"})


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def payment_webhook(request):
    expected = settings.FLW_WEBHOOK_HASH
    sent = request.headers.get("verif-hash", "")
    if not expected or not sent or not hmac.compare_digest(sent, expected):
        return Response(status=401)

    data = (request.data or {}).get("data") or {}
    sub = Subscription.objects.filter(tx_ref=data.get("tx_ref")).first()
    if not sub:
        return Response(status=200)          # not one of ours

    try:
        outcome = _verify(sub, data.get("id"))   # never trust the notification itself
    except ProviderError:
        return Response(status=503)              # the provider will try again later
    _apply(sub, outcome, data.get("id"))
    return Response(status=200)