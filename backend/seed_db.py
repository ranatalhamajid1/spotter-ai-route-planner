import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from route_planner.models import Vehicle, Trailer
from django.contrib.auth.models import User

# Create superuser if not exists
if not User.objects.filter(username='admin').exists():
    User.objects.create_superuser('admin', 'admin@example.com', 'admin')
    print("Superuser 'admin' created with password 'admin'.")

# Seed Vehicles
vehicles = [
    {
        'name': 'Cascadia 2024', 'manufacturer': 'Freightliner', 'model': 'Cascadia', 'truck_number': 'TRK-001',
        'license_plate': 'XYZ-1234', 'vin': '1FUJGFDA3LL123456', 'current_odometer': 12500,
        'empty_weight_lbs': 17000, 'max_payload_lbs': 46000, 'gvwr_lbs': 80000,
        'fuel_tank_gallons': 240, 'mpg': 7.2, 'horsepower': 400, 'axles': 3
    },
    {
        'name': 'VNL 860', 'manufacturer': 'Volvo', 'model': 'VNL 860', 'truck_number': 'TRK-002',
        'license_plate': 'ABC-5678', 'vin': '4V4NC9EJ8KN654321', 'current_odometer': 45200,
        'empty_weight_lbs': 18500, 'max_payload_lbs': 45000, 'gvwr_lbs': 80000,
        'fuel_tank_gallons': 250, 'mpg': 6.8, 'horsepower': 455, 'axles': 3
    },
    {
        'name': 'T680', 'manufacturer': 'Kenworth', 'model': 'T680', 'truck_number': 'TRK-003',
        'license_plate': 'KWT-9999', 'vin': '1XKAD49XXMJ987654', 'current_odometer': 8900,
        'empty_weight_lbs': 16800, 'max_payload_lbs': 46500, 'gvwr_lbs': 80000,
        'fuel_tank_gallons': 200, 'mpg': 7.5, 'horsepower': 405, 'axles': 3
    },
    {
        'name': 'Model 579', 'manufacturer': 'Peterbilt', 'model': '579', 'truck_number': 'TRK-004',
        'license_plate': 'PBT-7777', 'vin': '1NPAL49X2LD112233', 'current_odometer': 62000,
        'empty_weight_lbs': 17200, 'max_payload_lbs': 46000, 'gvwr_lbs': 80000,
        'fuel_tank_gallons': 220, 'mpg': 6.9, 'horsepower': 450, 'axles': 3
    }
]

for v_data in vehicles:
    Vehicle.objects.update_or_create(truck_number=v_data['truck_number'], defaults=v_data)
print("Vehicles seeded.")

# Seed Trailers
trailers = [
    {
        'trailer_number': 'TRL-001', 'trailer_type': 'Dry Van', 'max_payload_lbs': 45000,
        'empty_weight_lbs': 13500, 'length_ft': 53, 'max_pallets': 26, 'temperature_controlled': False
    },
    {
        'trailer_number': 'TRL-002', 'trailer_type': 'Reefer', 'max_payload_lbs': 43500,
        'empty_weight_lbs': 15000, 'length_ft': 53, 'max_pallets': 24, 'temperature_controlled': True,
        'min_temp_f': -20, 'max_temp_f': 65
    },
    {
        'trailer_number': 'TRL-003', 'trailer_type': 'Flatbed', 'max_payload_lbs': 48000,
        'empty_weight_lbs': 10500, 'length_ft': 48, 'max_pallets': 24, 'temperature_controlled': False
    },
    {
        'trailer_number': 'TRL-004', 'trailer_type': 'Tanker', 'max_payload_lbs': 50000,
        'empty_weight_lbs': 9500, 'length_ft': 43, 'max_pallets': 0, 'temperature_controlled': False
    }
]

for t_data in trailers:
    Trailer.objects.update_or_create(trailer_number=t_data['trailer_number'], defaults=t_data)
print("Trailers seeded.")
