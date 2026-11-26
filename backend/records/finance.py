from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import FinanceReturn
from .views import get_staff_parish, is_central_admin


def _can_use(user, parish_id):
    return is_central_admin(user) or get_staff_parish(user).id == int(parish_id)


@api_view(["GET"])
def finance_list(request):
    qs = FinanceReturn.objects.select_related("parish")
    year = request.query_params.get("year")
    if year:
        qs = qs.filter(year=year)
    if is_central_admin(request.user):
        pid = request.query_params.get("parish")
        if pid:
            qs = qs.filter(parish_id=pid)
    else:
        qs = qs.filter(parish=get_staff_parish(request.user))
    return Response([
        {"parish": r.parish_id, "parish_name": r.parish.name, "year": r.year,
         "quarter": r.quarter, "data": r.data}
        for r in qs
    ])


@api_view(["GET", "PUT"])
def finance_detail(request, parish_id, year, quarter):
    if quarter not in (1, 2, 3, 4):
        return Response({"error": "Quarter must be 1 to 4."}, status=404)
    if not _can_use(request.user, parish_id):
        return Response({"detail": "You can only use your own parish's finance."}, status=403)

    if request.method == "GET":
        row = FinanceReturn.objects.filter(parish_id=parish_id, year=year, quarter=quarter).first()
        return Response({"data": row.data if row else {}})

    data = request.data.get("data")
    if not isinstance(data, dict):
        return Response({"error": "Invalid data."}, status=400)
    FinanceReturn.objects.update_or_create(
        parish_id=parish_id, year=year, quarter=quarter, defaults={"data": data}
    )
    return Response({"ok": True})