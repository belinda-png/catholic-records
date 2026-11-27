from rest_framework import serializers, viewsets
from rest_framework.exceptions import PermissionDenied

from .models import Institution
from .views import get_staff_parish, is_central_admin


class InstitutionSerializer(serializers.ModelSerializer):
    parish_name = serializers.CharField(source="parish.name", read_only=True)

    class Meta:
        model = Institution
        fields = "__all__"


class InstitutionViewSet(viewsets.ModelViewSet):
    """Everyone signed in can view all institutions. Changes are limited to your own parish."""
    queryset = Institution.objects.select_related("parish")
    serializer_class = InstitutionSerializer

    def _check(self, parish):
        user = self.request.user
        if not is_central_admin(user) and get_staff_parish(user).id != parish.id:
            raise PermissionDenied("You can only change your own parish's institutions.")

    def perform_create(self, serializer):
        self._check(serializer.validated_data["parish"])
        serializer.save()

    def perform_update(self, serializer):
        self._check(serializer.instance.parish)
        if "parish" in serializer.validated_data:
            self._check(serializer.validated_data["parish"])
        serializer.save()

    def perform_destroy(self, instance):
        self._check(instance.parish)
        instance.delete()