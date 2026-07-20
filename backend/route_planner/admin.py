"""
Django Admin configuration for Spotter AI fleet management models.

Provides rich admin panels for Vehicle, Trailer, Trip, DriverLog, and TripEvent
with search, filters, sorting, and inline displays for dispatch operations.
"""
from django.contrib import admin
from .models import Vehicle, Trailer, Trip, DriverLog, TripEvent, Driver


class TripEventInline(admin.TabularInline):
    """Inline display of trip events within a DriverLog."""
    model = TripEvent
    extra = 0
    readonly_fields = ('status', 'start_time', 'end_time', 'duration_hours', 'location', 'remark')
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


class DriverLogInline(admin.TabularInline):
    """Inline display of daily driver logs within a Trip."""
    model = DriverLog
    extra = 0
    readonly_fields = ('date', 'day_number', 'off_duty_hours', 'sleeper_hours',
                       'driving_hours', 'on_duty_hours', 'total_miles', 'violation_status')
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Driver)
class DriverAdmin(admin.ModelAdmin):
    list_display = (
        'name', 'employee_id', 'cdl_number', 'phone',
        'status', 'active_trips_count', 'total_trips_count', 'current_vehicle', 'last_trip_display', 'photo_display'
    )
    list_filter = ('status', 'license_expiry')
    search_fields = ('name', 'employee_id', 'cdl_number', 'phone', 'email')
    list_editable = ('status',)
    readonly_fields = ('created_at', 'updated_at', 'active_trips_count', 'total_trips_count', 'current_vehicle', 'last_trip_display')
    
    fieldsets = (
        ('Personal Info', {
            'fields': ('name', 'photo', 'phone', 'email')
        }),
        ('Employment', {
            'fields': ('employee_id', 'cdl_number', 'license_expiry', 'status')
        }),
        ('Assignment & Stats', {
            'fields': ('assigned_vehicle', 'current_vehicle', 'active_trips_count', 'total_trips_count', 'last_trip_display', 'notes')
        }),
        ('System', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    def photo_display(self, obj):
        if obj.photo:
            return "Yes"
        return "No"
    photo_display.short_description = "Photo"

    def active_trips_count(self, obj):
        return obj.trips.filter(status__in=['Planning', 'Scheduled', 'On Route']).count()
    active_trips_count.short_description = "Active Trips"

    def current_vehicle(self, obj):
        active_trip = obj.trips.filter(status__in=['Planning', 'Scheduled', 'On Route']).first()
        if active_trip and active_trip.vehicle:
            return f"{active_trip.vehicle.truck_number} ({active_trip.vehicle.name})"
        return "None"
    current_vehicle.short_description = "Current Vehicle"

    def total_trips_count(self, obj):
        return obj.trips.count()
    total_trips_count.short_description = "Total Trips"

    def last_trip_display(self, obj):
        last_trip = obj.trips.order_by('-created_at').first()
        if last_trip:
            return f"Trip #{last_trip.id} ({last_trip.get_status_display()})"
        return "None"
    last_trip_display.short_description = "Last Trip"


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = (
        'truck_number', 'manufacturer', 'name', 'model',
        'max_payload_lbs', 'gvwr_lbs', 'fuel_tank_gallons',
        'mpg', 'horsepower', 'is_active',
    )
    list_filter = ('manufacturer', 'is_active', 'axles')
    search_fields = ('name', 'manufacturer', 'model', 'truck_number', 'license_plate', 'vin')
    list_editable = ('is_active',)
    readonly_fields = ('created_at', 'updated_at')
    fieldsets = (
        ('Identification', {
            'fields': ('name', 'manufacturer', 'model', 'truck_number', 'license_plate', 'vin'),
        }),
        ('Specifications', {
            'fields': ('empty_weight_lbs', 'max_payload_lbs', 'gvwr_lbs',
                       'fuel_tank_gallons', 'mpg', 'horsepower', 'axles'),
        }),
        ('Status', {
            'fields': ('current_odometer', 'is_active', 'created_at', 'updated_at'),
        }),
    )


@admin.register(Trailer)
class TrailerAdmin(admin.ModelAdmin):
    list_display = (
        'trailer_number', 'trailer_type', 'max_payload_lbs',
        'empty_weight_lbs', 'length_ft', 'max_pallets',
        'temperature_controlled', 'is_active',
    )
    list_filter = ('trailer_type', 'temperature_controlled', 'is_active')
    search_fields = ('trailer_number', 'trailer_type')
    list_editable = ('is_active',)
    readonly_fields = ('created_at', 'updated_at')
    fieldsets = (
        ('Identification', {
            'fields': ('trailer_number', 'trailer_type'),
        }),
        ('Specifications', {
            'fields': ('max_payload_lbs', 'empty_weight_lbs', 'length_ft', 'max_pallets'),
        }),
        ('Temperature Control', {
            'fields': ('temperature_controlled', 'min_temp_f', 'max_temp_f'),
            'classes': ('collapse',),
        }),
        ('Status', {
            'fields': ('is_active', 'created_at', 'updated_at'),
        }),
    )


@admin.register(Trip)
class TripAdmin(admin.ModelAdmin):
    list_display = (
        'id', 'origin', 'pickup_location', 'dropoff_location',
        'driver', 'driver_name', 'distance_miles', 'duration_hours',
        'status', 'priority', 'is_legal', 'created_at',
    )
    list_filter = ('status', 'priority', 'route_strategy', 'is_legal', 'is_hazardous')
    search_fields = ('origin', 'pickup_location', 'dropoff_location', 'driver__name', 'driver_name', 'carrier_name')
    date_hierarchy = 'created_at'
    readonly_fields = (
        'distance_miles', 'duration_hours', 'eta', 'eta_formatted',
        'is_legal', 'hos_compliance_score', 'estimated_fuel_gallons',
        'estimated_fuel_cost', 'fuel_stops_count', 'rest_breaks_count',
        'resets_required', 'remaining_driving_hours', 'remaining_cycle_hours',
        'remaining_duty_window', 'route_source', 'created_at', 'updated_at',
    )
    inlines = [DriverLogInline]
    fieldsets = (
        ('Route Overview', {
            'fields': ('origin', 'pickup_location', 'dropoff_location', 'status', 'priority', 'route_strategy')
        }),
        ('Assignments', {
            'fields': ('driver', 'driver_name', 'carrier_name', 'vehicle', 'truck_number', 'trailer', 'trailer_number')
        }),
        ('Configuration', {
            'fields': ('current_cycle_used', 'dispatcher_notes'),
        }),
        ('Cargo', {
            'fields': ('cargo_name', 'cargo_weight_lbs', 'cargo_pallets', 'is_hazardous', 'is_fragile', 'temperature_required'),
        }),
        ('Calculated Results', {
            'fields': ('distance_miles', 'duration_hours', 'eta', 'eta_formatted',
                       'is_legal', 'hos_compliance_score', 'estimated_fuel_gallons',
                       'estimated_fuel_cost', 'fuel_stops_count', 'rest_breaks_count',
                       'resets_required', 'remaining_driving_hours', 'remaining_cycle_hours',
                       'remaining_duty_window', 'route_source'),
            'classes': ('collapse',),
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )


@admin.register(DriverLog)
class DriverLogAdmin(admin.ModelAdmin):
    list_display = (
        'id', 'trip', 'date', 'day_number',
        'driving_hours', 'on_duty_hours', 'off_duty_hours',
        'sleeper_hours', 'total_miles', 'violation_status',
    )
    list_filter = ('violation_status', 'date')
    search_fields = ('trip__driver_name', 'trip__origin', 'trip__dropoff_location')
    date_hierarchy = 'date'
    readonly_fields = ('created_at',)
    inlines = [TripEventInline]


@admin.register(TripEvent)
class TripEventAdmin(admin.ModelAdmin):
    list_display = (
        'id', 'trip', 'status', 'location',
        'start_time', 'end_time', 'duration_hours', 'remark',
    )
    list_filter = ('status',)
    search_fields = ('location', 'remark')
    readonly_fields = ('trip', 'driver_log', 'status', 'start_time', 'end_time',
                       'duration_hours', 'location', 'remark')


# Customize Admin site header
admin.site.site_header = 'Spotter AI — Fleet Management'
admin.site.site_title = 'Spotter AI Admin'
admin.site.index_title = 'Fleet Operations Dashboard'
