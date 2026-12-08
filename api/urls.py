from django.urls import path
from . import views

urlpatterns = [
    path('points/', views.get_water_points, name='get_water_points'),
    path('points/add/', views.add_water_point, name='add_water_point'),
    path('faults/', views.get_faults, name='get_faults'),
    path('report-fault/', views.report_fault, name='report_fault'),
    path('points/<int:point_id>/resolve/', views.resolve_fault, name='resolve_fault'),
]