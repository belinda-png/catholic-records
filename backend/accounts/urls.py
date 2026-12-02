from django.urls import path

from .views import (
    RegistrationOTPView,
    CompleteRegistrationView,
    LoginOTPView,
    VerifyLoginOTPView,
    admin_parish_detail,
    public_parishes,
    admin_overview,
    admin_create_parish,
    admin_reset_parish_code,
    session_info,
    submit_payment,
    admin_subscription_action,
    admin_subscriptions,
    start_payment,
    verify_payment,
    payment_webhook,
)
from .control import (
    admin_control,
    admin_staff_action,
    admin_parish_action,
    admin_pending_delete,
)
from .payments import (
    start_payment,
    verify_payment,
    payment_webhook,
)

urlpatterns = [
    path("admin-overview/", admin_overview),
    path("register/", RegistrationOTPView.as_view(), name="register"),
    path("register/complete/", CompleteRegistrationView.as_view(), name="complete-registration"),
    path("login/", LoginOTPView.as_view(), name="login"),
    path("login/verify/", VerifyLoginOTPView.as_view(), name="verify-login"),
    path("parishes/", public_parishes, name="public-parishes"),
    path("admin-parishes/", admin_create_parish),
    path("admin-parishes/<int:parish_id>/reset-code/", admin_reset_parish_code),
    path("admin-parishes/<int:parish_id>/", admin_parish_detail),
    path("session/", session_info),
    path("subscription/", submit_payment),
    path("admin-subscriptions/", admin_subscriptions),
    path("admin-subscriptions/<int:sub_id>/<str:action>/", admin_subscription_action),
    path("payments/start/", start_payment),
    path("payments/verify/", verify_payment),
    path("payments/webhook/", payment_webhook),
    path("admin/control/", admin_control),
    path("admin/staff/<int:user_id>/<str:action>/", admin_staff_action),
    path("admin/parishes/<int:parish_id>/<str:action>/", admin_parish_action),
    path("admin/pending/<int:pending_id>/", admin_pending_delete),
]