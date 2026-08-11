from django.urls import path
from .views import ManualRegisterView, LoginView

urlpatterns = [
    path('register/manual/', ManualRegisterView.as_view(), name='api_register_manual'),
    path('login/', LoginView.as_view(), name='api_login'),
]
