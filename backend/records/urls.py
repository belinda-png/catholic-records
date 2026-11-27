from rest_framework.routers import DefaultRouter

from .views import (
    ParishViewSet,
    BaptismViewSet,
    CommunionViewSet,
    ConfirmationViewSet,
    MatrimonyViewSet,
    DocumentViewSet,
)
from .institutions import InstitutionViewSet

router = DefaultRouter()
router.register("parishes", ParishViewSet, basename="parish")
router.register("baptisms", BaptismViewSet, basename="baptism")
router.register("communions", CommunionViewSet, basename="communion")
router.register("confirmations", ConfirmationViewSet, basename="confirmation")
router.register("matrimonies", MatrimonyViewSet, basename="matrimony")
router.register("documents", DocumentViewSet, basename="document")
router.register("institutions", InstitutionViewSet, basename="institution")

urlpatterns = router.urls
from .finance import finance_detail, finance_list
from django.urls import path, include

urlpatterns = router.urls + [
    path("finance/", finance_list),
     path("finance/<int:parish_id>/<int:year>/<int:quarter>/", finance_detail),
]