
from rest_framework.permissions import BasePermission

from .subscription import has_access


class IsAuthenticatedAndPaid(BasePermission):
    """
    Allows access to authenticated users whose parish
    has an approved subscription for the current year.
    Superusers always have access.
    """

    message = "Your parish does not have an approved subscription for this year."

    def has_permission(self, request, view):
        return has_access(request.user)
