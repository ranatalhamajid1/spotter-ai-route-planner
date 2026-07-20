from rest_framework import serializers
from django.utils import timezone
from ..models import Vehicle, Trailer, Trip, DriverLog, TripEvent, Driver

class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = '__all__'

class DriverSerializer(serializers.ModelSerializer):
    class Meta:
        model = Driver
        fields = '__all__'

class TrailerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Trailer
        fields = '__all__'

class TripEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = TripEvent
        fields = '__all__'

class DriverLogSerializer(serializers.ModelSerializer):
    events = TripEventSerializer(many=True, read_only=True)
    class Meta:
        model = DriverLog
        fields = '__all__'

class TripSerializer(serializers.ModelSerializer):
    vehicle = VehicleSerializer(read_only=True)
    trailer = TrailerSerializer(read_only=True)
    driver = DriverSerializer(read_only=True)
    class Meta:
        model = Trip
        fields = '__all__'

class PlanRouteSerializer(serializers.Serializer):
    # Route
    current_location = serializers.CharField()
    pickup_location = serializers.CharField()
    dropoff_location = serializers.CharField()
    
    # Vehicle & Trailer & Driver
    vehicle_id = serializers.IntegerField(required=False, allow_null=True)
    trailer_id = serializers.IntegerField(required=False, allow_null=True)
    driver_id = serializers.IntegerField(required=False, allow_null=True)
    
    driver_name = serializers.CharField(required=False, default='John Smith')
    carrier_name = serializers.CharField(default='Spotter Logistics')
    
    # Config
    current_cycle_used = serializers.FloatField(min_value=0, max_value=70, default=0.0)
    priority = serializers.CharField(default='Standard')
    route_strategy = serializers.CharField(default='Balanced')
    dispatcher_notes = serializers.CharField(required=False, allow_blank=True, default='')
    
    # Cargo
    cargo_name = serializers.CharField(default='General Freight')
    cargo_weight_lbs = serializers.IntegerField(default=0)
    cargo_pallets = serializers.IntegerField(default=0)
    is_hazardous = serializers.BooleanField(default=False)
    is_fragile = serializers.BooleanField(default=False)
    temperature_required = serializers.BooleanField(default=False)

    def validate(self, data):
        driver_id = data.get('driver_id')
        vehicle_id = data.get('vehicle_id')
        trailer_id = data.get('trailer_id')
        cycle_used = data.get('current_cycle_used', 0.0)

        # 1. HOS Cycle Validation
        if cycle_used >= 70:
            raise serializers.ValidationError({"current_cycle_used": "Driver has exhausted their 70-hour HOS cycle."})

        active_statuses = ['Planning', 'Scheduled', 'On Route']

        # 2. Driver Validation
        if driver_id:
            driver = Driver.objects.filter(id=driver_id).first()
            if not driver:
                raise serializers.ValidationError({"driver_id": "Invalid driver ID."})
            
            if driver.license_expiry < timezone.now().date():
                raise serializers.ValidationError({"driver_id": "Driver's license is expired. Cannot assign."})
            
            # Check for active trips
            active_trips = Trip.objects.filter(driver=driver, status__in=active_statuses)
            if active_trips.exists():
                raise serializers.ValidationError({"driver_id": "Driver is currently assigned to another active trip."})

        # 3. Vehicle Validation
        if vehicle_id:
            vehicle = Vehicle.objects.filter(id=vehicle_id).first()
            if not vehicle:
                raise serializers.ValidationError({"vehicle_id": "Invalid vehicle ID."})
            
            active_trips = Trip.objects.filter(vehicle=vehicle, status__in=active_statuses)
            if active_trips.exists():
                raise serializers.ValidationError({"vehicle_id": "Vehicle is currently assigned to another active trip."})

        # 4. Trailer Validation
        if trailer_id:
            trailer = Trailer.objects.filter(id=trailer_id).first()
            if not trailer:
                raise serializers.ValidationError({"trailer_id": "Invalid trailer ID."})
            
            active_trips = Trip.objects.filter(trailer=trailer, status__in=active_statuses)
            if active_trips.exists():
                raise serializers.ValidationError({"trailer_id": "Trailer is currently assigned to another active trip."})

        return data

