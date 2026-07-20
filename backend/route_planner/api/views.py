"""
API views for Spotter AI Driver Route Planning Platform.
"""
import traceback
import csv
from datetime import datetime
from django.http import HttpResponse
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.generics import ListAPIView, RetrieveAPIView

from django.db import transaction

from .serializers import PlanRouteSerializer, VehicleSerializer, TrailerSerializer, TripSerializer, DriverSerializer
from ..models import Vehicle, Trailer, Trip, DriverLog, TripEvent, Driver
from ..route_engine import RouteEngine
from ..hos_engine import HOSEngine


class VehicleListView(ListAPIView):
    queryset = Vehicle.objects.filter(is_active=True)
    serializer_class = VehicleSerializer


class DriverListView(ListAPIView):
    queryset = Driver.objects.filter(status='ACTIVE')
    serializer_class = DriverSerializer


class TrailerListView(ListAPIView):
    queryset = Trailer.objects.filter(is_active=True)
    serializer_class = TrailerSerializer


class TripListView(ListAPIView):
    queryset = Trip.objects.all()[:10]  # Recent 10 trips
    serializer_class = TripSerializer


class TripDetailView(RetrieveAPIView):
    queryset = Trip.objects.all()
    serializer_class = TripSerializer

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        # Return the stored full JSON so the frontend can hydrate the dashboard directly
        full_json = instance.get_full_response()
        if full_json:
            return Response(full_json)
        # Fallback to standard serializer if not saved
        return super().retrieve(request, *args, **kwargs)


class FleetStatsView(APIView):
    def get(self, request):
        return Response({
            "trips": Trip.objects.count(),
            "completed": Trip.objects.filter(status='Completed').count(),
            "drivers": Driver.objects.filter(status='ACTIVE').count(),
            "vehicles": Vehicle.objects.filter(is_active=True).count(),
        })


class PlanRouteView(APIView):
    """
    POST /api/plan-route/

    Accepts trip details, runs the routing + HOS simulation pipeline,
    saves the Trip/DriverLog/Events to the DB, and returns a full JSON payload.
    """

    def post(self, request):
        serializer = PlanRouteSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"error": "Invalid input", "detail": serializer.errors, "code": "VALIDATION_ERROR"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        data = serializer.validated_data

        try:
            # ── 1. Fetch Vehicle and Trailer and Driver ─────────────────────────────
            vehicle = None
            trailer = None
            driver_obj = None
            truck_number = 'TRK-001'
            trailer_number = 'TRL-001'
            driver_name_str = data.get('driver_name', 'John Smith')

            if data.get('driver_id'):
                driver_obj = Driver.objects.filter(id=data['driver_id']).first()
                if driver_obj: 
                    driver_name_str = driver_obj.name

            if data.get('vehicle_id'):
                vehicle = Vehicle.objects.filter(id=data['vehicle_id']).first()
                if vehicle: truck_number = vehicle.truck_number
            if data.get('trailer_id'):
                trailer = Trailer.objects.filter(id=data['trailer_id']).first()
                if trailer: trailer_number = trailer.trailer_number

            # ── 2. Routing ──────────────────────────────────────────────
            engine = RouteEngine()
            
            # Simulate route strategy impacts based on user selection
            strategy = data.get('route_strategy', 'Balanced')
            distance_multiplier = 1.0
            duration_multiplier = 1.0
            
            if strategy == 'Fastest':
                duration_multiplier = 0.95
                distance_multiplier = 1.02
            elif strategy == 'Fuel Efficient':
                duration_multiplier = 1.05
                distance_multiplier = 0.98
            elif strategy == 'Safest':
                duration_multiplier = 1.1
                distance_multiplier = 1.05

            seg1 = engine.get_route(data["current_location"], data["pickup_location"])
            seg2 = engine.get_route(data["pickup_location"],  data["dropoff_location"])

            base_distance = seg1["distance_miles"] + seg2["distance_miles"]
            base_duration = seg1["duration_hours"] + seg2["duration_hours"]

            route_data = {
                "origin":         seg1["origin"],
                "pickup":         seg1["destination"],
                "dropoff":        seg2["destination"],
                "destination":    seg2["destination"],
                "distance_miles": base_distance * distance_multiplier,
                "duration_hours": base_duration * duration_multiplier,
                "geometry":       seg1["geometry"] + seg2["geometry"],
                "source":         seg1["source"],
            }

            # ── 3. HOS simulation ────────────────────────────────────────
            hos = HOSEngine()
            result = hos.simulate_trip(
                route_data=route_data,
                current_cycle_used_hours=data["current_cycle_used"],
                driver_name=driver_name_str,
                carrier_name=data["carrier_name"],
                truck_number=truck_number,
                trailer_number=trailer_number,
            )

            # ── 4. Enrich geometry ────────────────────────────────────────
            geom = route_data["geometry"]
            n    = max(len(geom) - 1, 1)

            def _approx_coords(location_str, events_list):
                for i, evt in enumerate(events_list):
                    if evt["location"] == location_str:
                        frac = i / len(events_list)
                        idx  = int(frac * n)
                        return geom[idx][0], geom[idx][1]
                return None, None

            raw_events = result["events"]
            fuel_stops = []
            for evt in raw_events:
                if "Fuel Stop" in evt["remark"]:
                    lat, lon = _approx_coords(evt["location"], raw_events)
                    fuel_stops.append({
                        "location":       evt["location"],
                        "lat":            lat,
                        "lon":            lon,
                        "estimated_time": evt["start_time"],
                        "duration_hours": evt["duration_hours"],
                        "type":           "Fuel Stop",
                    })

            rest_stops = []
            for evt in raw_events:
                if "Break" in evt["remark"] or "Reset" in evt["remark"]:
                    lat, lon = _approx_coords(evt["location"], raw_events)
                    rest_stops.append({
                        "location":       evt["location"],
                        "lat":            lat,
                        "lon":            lon,
                        "estimated_time": evt["start_time"],
                        "duration_hours": evt["duration_hours"],
                        "type":           "30-Min Break" if "Break" in evt["remark"] else "10-Hour Reset",
                    })

            response_payload = {
                "trip": {
                    "distance_miles":         round(route_data["distance_miles"], 1),
                    "duration_hours":         round(route_data["duration_hours"], 1),
                    "eta":                    result["eta"],
                    "eta_formatted":          result["eta_formatted"],
                    "legal":                  result["legal"],
                    "hos_compliance_score":   result["hos_compliance_score"],
                    "violations":             result["violations"],
                    "remaining_driving_hours":result["remaining_driving_hours"],
                    "remaining_cycle_hours":  result["remaining_cycle_hours"],
                    "remaining_duty_window":  result["remaining_duty_window"],
                    "source":                 route_data["source"],
                    "driver_id":              driver_obj.id if driver_obj else None,
                    "driver_name":            driver_name_str,
                    "carrier_name":           result["carrier_name"],
                    "truck_number":           truck_number,
                    "trailer_number":         trailer_number,
                },
                "route": {
                    "geometry": route_data["geometry"],
                    "origin":   route_data["origin"],
                    "pickup":   route_data["pickup"],
                    "dropoff":  route_data["dropoff"],
                },
                "fuel_stops": fuel_stops,
                "rest_stops": rest_stops,
                "events":     raw_events,
                "daily_logs": result["daily_logs"],
                "ai_summary": result["ai_summary"],
                # Also echo back the form data so dashboard can use it directly without another API call
                "form_data": data,
            }

            # ── 5. Save to Database ──────────────────────────────────────
            with transaction.atomic():
                trip = Trip.objects.create(
                    vehicle=vehicle,
                    trailer=trailer,
                    origin=route_data["origin"]["display_name"],
                    pickup_location=route_data["pickup"]["display_name"],
                    dropoff_location=route_data["dropoff"]["display_name"],
                    driver=driver_obj,
                    driver_name=driver_name_str,
                    carrier_name=data["carrier_name"],
                    truck_number=truck_number,
                    trailer_number=trailer_number,
                    current_cycle_used=data["current_cycle_used"],
                    priority=data["priority"],
                    route_strategy=strategy,
                    dispatcher_notes=data["dispatcher_notes"],
                    cargo_name=data["cargo_name"],
                    cargo_weight_lbs=data["cargo_weight_lbs"],
                    cargo_pallets=data["cargo_pallets"],
                    is_hazardous=data["is_hazardous"],
                    is_fragile=data["is_fragile"],
                    temperature_required=data["temperature_required"],
                    distance_miles=round(route_data["distance_miles"], 1),
                    duration_hours=round(route_data["duration_hours"], 1),
                    eta=datetime.fromisoformat(result["eta"]) if result["eta"] else None,
                    eta_formatted=result["eta_formatted"],
                    is_legal=result["legal"],
                    hos_compliance_score=result["hos_compliance_score"],
                    estimated_fuel_gallons=result["ai_summary"].get("estimated_fuel_gallons"),
                    estimated_fuel_cost=result["ai_summary"].get("estimated_fuel_cost"),
                    fuel_stops_count=result["ai_summary"].get("fuel_stops", 0),
                    rest_breaks_count=result["ai_summary"].get("rest_breaks", 0),
                    resets_required=result["ai_summary"].get("resets_required", 0),
                    remaining_driving_hours=result["remaining_driving_hours"],
                    remaining_cycle_hours=result["remaining_cycle_hours"],
                    remaining_duty_window=result["remaining_duty_window"],
                    route_source=route_data["source"],
                    status='Scheduled'
                )

                # Store the exact API response for perfect trip hydration later
                response_payload['trip']['id'] = trip.id
                trip.set_full_response(response_payload)
                trip.save()

                for log_data in result["daily_logs"]:
                    dlog = DriverLog.objects.create(
                        trip=trip,
                        date=log_data["date"],
                        day_number=log_data["day_number"],
                        off_duty_hours=log_data["totals"]["off_duty"],
                        sleeper_hours=log_data["totals"]["sleeper"],
                        driving_hours=log_data["totals"]["driving"],
                        on_duty_hours=log_data["totals"]["on_duty"],
                        total_miles=log_data["total_miles"],
                        violation_status='None' if trip.is_legal else 'Warning'
                    )
                    
                    # We could also save individual TripEvents here if needed,
                    # but since we store full_response_json, we can rely on that for hydration.

            return Response(response_payload, status=status.HTTP_200_OK)

        except ValueError as exc:
            return Response(
                {
                    "error":  "Location or routing error",
                    "detail": str(exc),
                    "code":   "LOCATION_NOT_FOUND",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        except Exception as exc:
            traceback.print_exc()
            return Response(
                {
                    "error":  "Internal server error",
                    "detail": str(exc),
                    "code":   "INTERNAL_ERROR",
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class TripCSVExportView(APIView):
    def get(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="trips_export.csv"'
        
        writer = csv.writer(response)
        writer.writerow(['Trip ID', 'Status', 'Driver', 'Vehicle', 'Origin', 'Destination', 'Distance (mi)', 'Duration (hrs)', 'Priority', 'Created At'])
        
        trips = Trip.objects.all().order_by('-created_at')
        for trip in trips:
            writer.writerow([
                trip.id,
                trip.status,
                trip.driver.name if trip.driver else trip.driver_name,
                trip.vehicle.truck_number if trip.vehicle else trip.truck_number,
                trip.origin,
                trip.dropoff_location,
                trip.distance_miles,
                trip.duration_hours,
                trip.priority,
                trip.created_at.strftime('%Y-%m-%d %H:%M')
            ])
            
        return response


class DriverLogCSVExportView(APIView):
    def get(self, request, trip_id):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="driver_logs_trip_{trip_id}.csv"'
        
        writer = csv.writer(response)
        writer.writerow(['Date', 'Day Number', 'Driving Hours', 'On Duty Hours', 'Off Duty Hours', 'Sleeper Hours', 'Violations'])
        
        logs = DriverLog.objects.filter(trip_id=trip_id).order_by('date')
        for log in logs:
            writer.writerow([
                log.date,
                log.day_number,
                log.driving_hours,
                log.on_duty_hours,
                log.off_duty_hours,
                log.sleeper_hours,
                log.violation_status or 'None'
            ])
            
        return response
