"""
Models for Spotter AI Driver Route Planning Platform.

Provides persistent storage for fleet vehicles, trailers, trip history,
driver logs, and trip events with full relational integrity.
"""
import json
from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator


class Driver(models.Model):
    """Fleet driver with credentials and assignment."""
    
    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('ON_ROUTE', 'On Route'),
        ('OFF_DUTY', 'Off Duty'),
        ('ON_LEAVE', 'On Leave'),
        ('INACTIVE', 'Inactive'),
    ]

    name = models.CharField(max_length=100)
    employee_id = models.CharField(max_length=50, unique=True)
    cdl_number = models.CharField(max_length=50, unique=True, verbose_name="CDL Number")
    license_expiry = models.DateField()
    phone = models.CharField(max_length=20)
    email = models.EmailField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='ACTIVE')
    photo = models.URLField(max_length=500, blank=True, help_text="URL to driver's photo")
    assigned_vehicle = models.ForeignKey('Vehicle', on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_drivers')
    notes = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.employee_id})"


class Vehicle(models.Model):
    """Fleet vehicle with detailed specifications."""

    MANUFACTURER_CHOICES = [
        ('Freightliner', 'Freightliner'),
        ('Volvo', 'Volvo'),
        ('Kenworth', 'Kenworth'),
        ('Peterbilt', 'Peterbilt'),
        ('International', 'International'),
        ('Mack', 'Mack'),
        ('Western Star', 'Western Star'),
    ]

    name = models.CharField(max_length=100, help_text="Display name (e.g. 'Cascadia 2024')")
    manufacturer = models.CharField(max_length=50, choices=MANUFACTURER_CHOICES)
    model = models.CharField(max_length=100, help_text="Model designation (e.g. 'Cascadia')")
    truck_number = models.CharField(max_length=20, unique=True, help_text="Fleet truck number (e.g. TRK-001)")
    license_plate = models.CharField(max_length=20, blank=True, default='')
    vin = models.CharField(max_length=17, blank=True, default='', verbose_name='VIN')
    current_odometer = models.PositiveIntegerField(default=0, help_text="Current odometer reading (miles)")
    empty_weight_lbs = models.PositiveIntegerField(help_text="Truck tare weight (lbs)")
    max_payload_lbs = models.PositiveIntegerField(help_text="Maximum payload capacity (lbs)")
    gvwr_lbs = models.PositiveIntegerField(help_text="Gross Vehicle Weight Rating (lbs)", verbose_name='GVWR (lbs)')
    fuel_tank_gallons = models.PositiveIntegerField(default=150, help_text="Fuel tank capacity (gallons)")
    mpg = models.DecimalField(max_digits=4, decimal_places=1, default=6.5, help_text="Fuel economy (miles per gallon)", verbose_name='MPG')
    horsepower = models.PositiveIntegerField(default=400)
    axles = models.PositiveSmallIntegerField(default=3)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['manufacturer', 'name']

    def __str__(self):
        return f"{self.manufacturer} {self.name} ({self.truck_number})"


class Trailer(models.Model):
    """Fleet trailer with type-specific specifications."""

    TYPE_CHOICES = [
        ('Dry Van', 'Dry Van'),
        ('Reefer', 'Reefer'),
        ('Flatbed', 'Flatbed'),
        ('Lowboy', 'Lowboy'),
        ('Step Deck', 'Step Deck'),
        ('Tanker', 'Tanker'),
    ]

    trailer_number = models.CharField(max_length=20, unique=True, help_text="Fleet trailer number (e.g. TRL-001)")
    trailer_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='Dry Van')
    max_payload_lbs = models.PositiveIntegerField(help_text="Maximum payload capacity (lbs)")
    empty_weight_lbs = models.PositiveIntegerField(help_text="Trailer tare weight (lbs)")
    length_ft = models.PositiveSmallIntegerField(default=53, help_text="Trailer length (feet)")
    max_pallets = models.PositiveSmallIntegerField(default=22, help_text="Maximum pallet capacity")
    temperature_controlled = models.BooleanField(default=False)
    min_temp_f = models.IntegerField(null=True, blank=True, help_text="Minimum temperature (°F), for Reefer only")
    max_temp_f = models.IntegerField(null=True, blank=True, help_text="Maximum temperature (°F), for Reefer only")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['trailer_type', 'trailer_number']

    def __str__(self):
        return f"{self.trailer_type} ({self.trailer_number})"


class Trip(models.Model):
    """A planned or completed route trip with full metadata."""

    STATUS_CHOICES = [
        ('Planning', 'Planning'),
        ('Scheduled', 'Scheduled'),
        ('On Route', 'On Route'),
        ('Completed', 'Completed'),
        ('Cancelled', 'Cancelled'),
    ]

    PRIORITY_CHOICES = [
        ('Standard', 'Standard'),
        ('High', 'High'),
        ('Critical', 'Critical'),
        ('Express', 'Express'),
    ]

    STRATEGY_CHOICES = [
        ('Fastest', 'Fastest'),
        ('Balanced', 'Balanced'),
        ('Fuel Efficient', 'Fuel Efficient'),
        ('Safest', 'Safest'),
    ]

    # Relationships
    vehicle = models.ForeignKey(Vehicle, on_delete=models.SET_NULL, null=True, blank=True, related_name='trips')
    trailer = models.ForeignKey(Trailer, on_delete=models.SET_NULL, null=True, blank=True, related_name='trips')

    # Route
    origin = models.CharField(max_length=200)
    pickup_location = models.CharField(max_length=200)
    dropoff_location = models.CharField(max_length=200)

    # Driver
    driver = models.ForeignKey(Driver, on_delete=models.SET_NULL, null=True, blank=True, related_name='trips')
    driver_name = models.CharField(max_length=100, default='John Smith', help_text="Legacy field, will be removed later")
    carrier_name = models.CharField(max_length=100, default='Spotter Logistics')
    truck_number = models.CharField(max_length=20, default='TRK-001')
    trailer_number = models.CharField(max_length=20, default='TRL-001')

    # Trip config
    current_cycle_used = models.FloatField(default=0.0, validators=[MinValueValidator(0), MaxValueValidator(70)])
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='Standard')
    route_strategy = models.CharField(max_length=20, choices=STRATEGY_CHOICES, default='Balanced')
    dispatcher_notes = models.TextField(blank=True, default='')

    # Cargo
    cargo_name = models.CharField(max_length=200, blank=True, default='General Freight')
    cargo_weight_lbs = models.PositiveIntegerField(default=0)
    cargo_pallets = models.PositiveSmallIntegerField(default=0)
    is_hazardous = models.BooleanField(default=False)
    is_fragile = models.BooleanField(default=False)
    temperature_required = models.BooleanField(default=False)

    # Calculated results (from backend engine)
    distance_miles = models.FloatField(null=True, blank=True)
    duration_hours = models.FloatField(null=True, blank=True)
    eta = models.DateTimeField(null=True, blank=True)
    eta_formatted = models.CharField(max_length=100, blank=True, default='')
    is_legal = models.BooleanField(default=True)
    hos_compliance_score = models.IntegerField(default=100)
    estimated_fuel_gallons = models.FloatField(null=True, blank=True)
    estimated_fuel_cost = models.FloatField(null=True, blank=True)
    fuel_stops_count = models.PositiveSmallIntegerField(default=0)
    rest_breaks_count = models.PositiveSmallIntegerField(default=0)
    resets_required = models.PositiveSmallIntegerField(default=0)
    remaining_driving_hours = models.FloatField(null=True, blank=True)
    remaining_cycle_hours = models.FloatField(null=True, blank=True)
    remaining_duty_window = models.FloatField(null=True, blank=True)
    route_source = models.CharField(max_length=20, blank=True, default='')

    # Status
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Planning')

    # Full response JSON (for trip details page hydration)
    full_response_json = models.TextField(blank=True, default='', help_text="Complete API response JSON for trip replay")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Trip #{self.pk}: {self.origin} → {self.dropoff_location} ({self.status})"

    def set_full_response(self, response_dict):
        """Serialize the full API response for later hydration."""
        self.full_response_json = json.dumps(response_dict, default=str)

    def get_full_response(self):
        """Deserialize the stored API response."""
        if self.full_response_json:
            return json.loads(self.full_response_json)
        return None


class DriverLog(models.Model):
    """Daily driver log record linked to a trip."""

    VIOLATION_CHOICES = [
        ('None', 'None'),
        ('Warning', 'Warning'),
        ('Critical', 'Critical'),
    ]

    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='driver_logs')
    date = models.DateField()
    day_number = models.PositiveSmallIntegerField(default=1)

    # Totals
    off_duty_hours = models.FloatField(default=0.0)
    sleeper_hours = models.FloatField(default=0.0)
    driving_hours = models.FloatField(default=0.0)
    on_duty_hours = models.FloatField(default=0.0)
    total_miles = models.FloatField(default=0.0)

    # Compliance
    violation_status = models.CharField(max_length=20, choices=VIOLATION_CHOICES, default='None')

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['trip', 'day_number']
        unique_together = ['trip', 'date']

    def __str__(self):
        return f"Log Day {self.day_number} ({self.date}) - Trip #{self.trip_id}"


class TripEvent(models.Model):
    """Individual event within a trip (driving, break, fuel stop, etc.)."""

    STATUS_CHOICES = [
        ('Off Duty', 'Off Duty'),
        ('Sleeper Berth', 'Sleeper Berth'),
        ('Driving', 'Driving'),
        ('On Duty Not Driving', 'On Duty Not Driving'),
    ]

    driver_log = models.ForeignKey(DriverLog, on_delete=models.CASCADE, related_name='events', null=True, blank=True)
    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='events')

    status = models.CharField(max_length=30, choices=STATUS_CHOICES)
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    duration_hours = models.FloatField()
    location = models.CharField(max_length=200)
    remark = models.CharField(max_length=200, blank=True, default='')

    class Meta:
        ordering = ['start_time']

    def __str__(self):
        return f"{self.status} at {self.location} ({self.duration_hours}h)"
