from django.urls import path
from .views import (
    PlanRouteView, VehicleListView, TrailerListView,
    TripListView, TripDetailView, FleetStatsView, DriverListView,
    TripCSVExportView, DriverLogCSVExportView
)

urlpatterns = [
    path('plan-route/', PlanRouteView.as_view(), name='plan-route'),
    path('vehicles/', VehicleListView.as_view(), name='vehicles'),
    path('trailers/', TrailerListView.as_view(), name='trailers'),
    path('drivers/', DriverListView.as_view(), name='drivers'),
    path('trips/recent/', TripListView.as_view(), name='recent-trips'),
    path('trips/export/csv/', TripCSVExportView.as_view(), name='export-trips-csv'),
    path('trips/<int:pk>/', TripDetailView.as_view(), name='trip-detail'),
    path('trips/<int:trip_id>/logs/export/csv/', DriverLogCSVExportView.as_view(), name='export-logs-csv'),
    path('fleet/stats/', FleetStatsView.as_view(), name='fleet-stats'),
]
