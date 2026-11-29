from rest_framework.authentication import TokenAuthentication
from rest_framework.exceptions import AuthenticationFailed

from .models import StaffProfile
from .subscription import TZ, now_local


class ExpiringTokenAuthentication(TokenAuthentication):
    keyword = "Token"

    def authenticate_credentials(self, key):
        user, token = super().authenticate_credentials(key)

        # A sign-in lasts until the end of the year it was made in.
        if token.created.astimezone(TZ).year < now_local().year:
            token.delete()
            raise AuthenticationFailed("Your yearly session has ended. Please sign in again.")

        if not user.is_superuser:
            try:
                profile = user.staff_profile
            except StaffProfile.DoesNotExist:
                raise AuthenticationFailed("Staff profile not found.")

            if not profile.is_active:
                token.delete()
                raise AuthenticationFailed("Your staff account is inactive.")

        return user, token