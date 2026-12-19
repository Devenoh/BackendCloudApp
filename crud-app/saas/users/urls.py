
from django.urls import path
from . import views

urlpatterns = [
    path('csrf/', views.csrf_token, name='csrf_token'),
    path('register/', views.register_view, name='register'),
    path('login/', views.login_view, name='login'),
    path('me/', views.current_user, name='current_user'),
    path('logout/', views.logout_view, name='logout'),
    path('subscription/', views.change_subscription, name='change_subscription'),
]
