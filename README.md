# 🚛 Spotter AI — Driver Route Planning Platform

> Enterprise-grade FMCSA Hours of Service route planning platform for North American trucking operations.

[![Django](https://img.shields.io/badge/Django-6.0-green?logo=django)](https://djangoproject.com)
[![React](https://img.shields.io/badge/React-18-blue?logo=react)](https://react.dev)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3.4-06B6D4?logo=tailwindcss)](https://tailwindcss.com)
[![FMCSA](https://img.shields.io/badge/FMCSA-HOS%20Compliant-success)](https://www.fmcsa.dot.gov/regulations/hours-service)
[![Tests](https://img.shields.io/badge/Tests-15%2F15%20Passing-brightgreen)]()

---

## ✨ Features

| Feature | Description |
|---|---|
| **Real HOS Engine** | Enforces all FMCSA 70h/8d rules with mathematical precision |
| **Live Route API** | OpenRouteService → OSRM → Geodesic fallback chain |
| **FMCSA Log Sheets** | Pixel-perfect 24-hour Driver Daily Log canvas rendering |
| **Multi-Day Planning** | Automatically splits trips across midnight boundaries |
| **AI Trip Summary** | Fuel cost, efficiency score, delay risk, carbon estimate |
| **Interactive Map** | Leaflet dark map with animated route, stops, and truck replay |
| **Trip Replay** | Synchronized truck animation, timeline, and log cursor |
| **PDF/PNG Export** | Download or print any daily log sheet |
| **Dark/Light Mode** | Seamless theme toggle |

---

## 🏗️ Architecture

```
d:/logistic 2/
├── backend/                    # Django REST Framework
│   ├── core/                   # Django project configuration
│   └── route_planner/          # Main application
│       ├── api/                # DRF serializers & views (POST /api/plan-route/)
│       ├── route_engine.py     # Geocoding + ORS/OSRM/Geodesic routing
│       ├── hos_engine.py       # FMCSA HOS simulation, log generator, compliance
│       └── tests.py            # 15 unit tests (all passing)
└── frontend/                   # React + Vite
    └── src/
        ├── components/
        │   ├── LandingPage.jsx     # Hero + planner form
        │   ├── DashboardLayout.jsx # 3-zone Tesla Fleet layout
        │   ├── SummaryCards.jsx    # 6 metric cards
        │   ├── RouteMap.jsx        # Leaflet interactive map
        │   ├── AIPanel.jsx         # AI insights panel
        │   ├── ShiftTimeline.jsx   # Vertical event timeline
        │   ├── LogBookView.jsx     # Daily log tabs + export
        │   ├── CanvasGrid.jsx      # FMCSA Form 395 canvas renderer
        │   └── TripReplay.jsx      # Play/Pause/Speed controls
        ├── services/api.js         # Axios API client
        └── hooks/usePlanRoute.js   # React Query mutation hook
```

---

## 📐 HOS Business Logic Pipeline

```
User Input (3 locations + cycle hours)
         ↓
Nominatim Geocoding (city → lat/lon)
         ↓
OpenRouteService → OSRM → Geodesic (distance, duration, geometry)
         ↓
HOS Simulation Engine
  ├─ Pre-Trip Inspection (0.5h ODND)
  ├─ Pickup (1.0h ODND)
  ├─ Driving segments (with automatic break/reset/fuel insertion)
  │   ├─ 30-min Off Duty break every 8h driving
  │   ├─ 10-hour reset when 11h drive or 14h duty window reached
  │   └─ Fuel stop (0.5h ODND) every 1,000 miles
  ├─ Dropoff (1.0h ODND)
  └─ Post-Trip Inspection (0.25h ODND)
         ↓
Daily Log Generator (splits into 24h midnight-to-midnight pages)
  └─ 96-slot interval array (15-min resolution)
  └─ Guaranteed: Off Duty + Sleeper + Driving + On Duty = 24.00h exactly
         ↓
Compliance Engine + Analytics Engine
         ↓
JSON Response → React Dashboard
```

---

## 📋 Assumptions

This platform is built for **Property Carrying Drivers** under the **70-Hour/8-Day cycle** with the following assumptions:

| Assumption | Value |
|---|---|
| HOS Cycle | 70-Hour / 8-Day |
| Maximum Driving per Shift | 11 hours |
| Maximum Duty Window | 14 hours |
| Mandatory Break | 30 minutes Off Duty after 8h cumulative driving |
| Reset Period | 10 hours Off Duty or Sleeper Berth |
| Pickup Time | 1 hour On Duty Not Driving |
| Dropoff Time | 1 hour On Duty Not Driving |
| Pre-Trip Inspection | 30 minutes On Duty Not Driving |
| Post-Trip Inspection | 15 minutes On Duty Not Driving |
| Fuel Interval | Every 1,000 miles |
| Fuel Stop Duration | 30 minutes On Duty Not Driving |
| Average Speed | 55 mph (HGV highway estimate) |
| Truck Fuel Economy | 6.5 MPG |
| Fuel Price | $4.20/gallon (national average estimate) |
| Carbon Factor | 22.4 lbs CO₂/gallon |
| Adverse Conditions | None assumed |
| Live Traffic | Not modeled |
| Log Time Resolution | 15-minute intervals (FMCSA minimum) |
| Driver Type | Property Carrying (not passenger) |

---

## 🔌 API Documentation

### `POST /api/plan-route/`

**Request Body:**
```json
{
  "current_location": "Chicago, IL",
  "pickup_location": "Oklahoma City, OK",
  "dropoff_location": "Los Angeles, CA",
  "current_cycle_used": 0,
  "driver_name": "John Smith",
  "carrier_name": "Spotter Logistics",
  "truck_number": "TRK-001",
  "trailer_number": "TRL-001"
}
```

**Response (200 OK):**
```json
{
  "trip": {
    "distance_miles": 1854.3,
    "duration_hours": 33.7,
    "eta": "2026-07-22T05:07:00",
    "eta_formatted": "Tuesday, Jul 22 · 05:07 AM",
    "legal": true,
    "hos_compliance_score": 100,
    "violations": [],
    "remaining_driving_hours": 4.5,
    "remaining_cycle_hours": 28.0,
    "remaining_duty_window": 6.0,
    "source": "ORS",
    "driver_name": "John Smith",
    "carrier_name": "Spotter Logistics",
    "truck_number": "TRK-001",
    "trailer_number": "TRL-001"
  },
  "route": {
    "geometry": [[41.88, -87.63], ["..."]],
    "origin":  {"lat": 41.88, "lon": -87.63, "display_name": "Chicago, IL"},
    "pickup":  {"lat": 35.47, "lon": -97.52, "display_name": "Oklahoma City, OK"},
    "dropoff": {"lat": 34.05, "lon": -118.24, "display_name": "Los Angeles, CA"}
  },
  "fuel_stops": [
    {"location": "Amarillo, TX", "lat": 35.22, "lon": -101.83,
     "estimated_time": "2026-07-21T14:30:00", "duration_hours": 0.5, "type": "Fuel Stop"}
  ],
  "rest_stops": [
    {"location": "Oklahoma City, OK", "lat": 35.47, "lon": -97.52,
     "estimated_time": "2026-07-21T16:00:00", "duration_hours": 0.5, "type": "30-Min Break"}
  ],
  "events": [
    {"status": "On Duty Not Driving", "start_time": "...", "end_time": "...",
     "duration_hours": 0.5, "location": "Chicago, IL", "remark": "Pre-Trip Inspection"}
  ],
  "daily_logs": [
    {
      "date": "2026-07-21",
      "day_number": 1,
      "intervals": ["Off Duty", "Off Duty", "...", "Driving", "..."],
      "totals": {"off_duty": 6.75, "sleeper": 0.0, "driving": 11.0, "on_duty": 6.25, "total": 24.0},
      "remarks": [{"time": "07:00", "text": "Pre-Trip Inspection", "location": "Chicago, IL"}],
      "total_miles": 605.0,
      "driver_name": "John Smith",
      "carrier_name": "Spotter Logistics",
      "truck_number": "TRK-001",
      "trailer_number": "TRL-001"
    }
  ],
  "ai_summary": {
    "legal_status": "Legal",
    "status_color": "green",
    "summary_text": "Trip is legal. · 2 fuel stops · 1 mandatory break · Estimated arrival: Tuesday, Jul 22 · 05:07 AM.",
    "estimated_fuel_gallons": 285.3,
    "estimated_fuel_cost": 1198.2,
    "driving_efficiency": 90.9,
    "total_driving_hours": 33.7,
    "total_on_duty_hours": 37.2,
    "fuel_stops": 2,
    "rest_breaks": 1,
    "resets_required": 1,
    "carbon_estimate_lbs": 6390.7,
    "delay_risk": "Medium",
    "recommended_rest_location": "Albuquerque, NM"
  }
}
```

**Error Responses:**
```json
{"error": "Location or routing error", "detail": "Location not found: 'XYZ'.", "code": "LOCATION_NOT_FOUND"}
{"error": "Invalid input", "detail": {...}, "code": "VALIDATION_ERROR"}
{"error": "Internal server error", "detail": "...", "code": "INTERNAL_ERROR"}
```

---

## 🚀 Installation & Running Locally

### Prerequisites
- Python 3.12+
- Node.js 20+
- npm 10+

### Backend

```bash
cd "d:/logistic 2/backend"
pip install -r requirements.txt
python manage.py migrate
python manage.py test route_planner  # All 15 tests must pass
python manage.py runserver 8000
```

### Frontend

```bash
cd "d:/logistic 2/frontend"
npm install
npm run dev
```

Open `http://localhost:5173`

---

## 🧪 Testing

```bash
cd "d:/logistic 2/backend"
python manage.py test route_planner --verbosity=2
```

**Test Coverage:**

| Test Suite | Tests | Status |
|---|---|---|
| `TestHOSDailyLogInvariant` | 4 | ✅ All Pass |
| `TestHOSBreakRule` | 2 | ✅ All Pass |
| `TestHOSDrivingLimit` | 2 | ✅ All Pass |
| `TestHOSCycleLimit` | 1 | ✅ All Pass |
| `TestFuelStops` | 2 | ✅ All Pass |
| `TestPickupDropoff` | 4 | ✅ All Pass |
| **Total** | **15** | **✅ 15/15** |

---

## 🌐 Deployment

### Backend → Render
1. Create a new **Web Service** on [render.com](https://render.com)
2. Connect your GitHub repository
3. Set **Root Directory**: `backend`
4. **Build Command**: `pip install -r requirements.txt`
5. **Start Command**: `gunicorn core.wsgi:application`
6. Add environment variables: `SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS=your-service.onrender.com`

### Frontend → Vercel
1. Import project on [vercel.com](https://vercel.com)
2. Set **Root Directory**: `frontend`
3. **Build Command**: `npm run build`
4. **Output Directory**: `dist`
5. Add environment variable: `VITE_API_URL=https://your-backend.onrender.com`

---

## 🔮 Future Improvements

- [ ] Real-time weather integration (weather API) for adverse conditions detection
- [ ] Live traffic data integration (TomTom/HERE)
- [ ] 34-hour restart window support
- [ ] Team driving / co-driver HOS support
- [ ] Shipper/Receiver integration via ELD API
- [ ] Multiple cargo type profiles (hazmat, refrigerated)
- [ ] Driver mobile app (React Native)
- [ ] Fleet dashboard (multi-driver, multi-truck)
- [ ] ELD (Electronic Logging Device) data import

---

## ⚠️ Known Limitations

- Routing uses average highway speed (55 mph). Actual travel time varies with traffic.
- Fuel prices are estimated at $4.20/gallon. Actual prices vary by region and date.
- Nominatim geocoding requires city names in English; ZIP codes may not resolve reliably.
- The OSRM public server and ORS free tier may be rate-limited under heavy traffic.
- Log sheets render using the Inter font via Google Fonts; offline environments may see fallback fonts.

---

## 📄 License

Built for the Spotter AI Assessment. Not for commercial distribution.

---

*Built by a senior engineering team with expertise in Django, React, FMCSA compliance, and enterprise SaaS design.*
