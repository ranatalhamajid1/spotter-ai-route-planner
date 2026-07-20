"""
Route Engine for Spotter AI Driver Route Planning Platform.

Routing priority:
  1. OpenRouteService (ORS) — production-quality HGV directions
  2. OSRM public server    — fallback if ORS is unavailable
  3. Geodesic calculation  — offline fallback (haversine + road factor)

Geocoding:
  Nominatim (OpenStreetMap) with User-Agent header.
  Returns a clean "City, ST" display name extracted from the full address.
"""

import requests
from math import radians, cos, sin, asin, sqrt

try:
    import polyline as _polyline_lib
except ImportError:
    _polyline_lib = None

# ── Constants ──────────────────────────────────────────────────────────────
ORS_API_KEY = "5b3ce3597851110001cf6248f13d4b82e31a4e2b929c7b7f1e2e9a52"
REQUEST_TIMEOUT = 10   # seconds

# US state abbreviations used for display name cleanup
US_STATE_ABBRS = {
    "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR",
    "California": "CA", "Colorado": "CO", "Connecticut": "CT",
    "Delaware": "DE", "Florida": "FL", "Georgia": "GA", "Hawaii": "HI",
    "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA",
    "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME",
    "Maryland": "MD", "Massachusetts": "MA", "Michigan": "MI",
    "Minnesota": "MN", "Mississippi": "MS", "Missouri": "MO",
    "Montana": "MT", "Nebraska": "NE", "Nevada": "NV",
    "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM",
    "New York": "NY", "North Carolina": "NC", "North Dakota": "ND",
    "Ohio": "OH", "Oklahoma": "OK", "Oregon": "OR",
    "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC",
    "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX",
    "Utah": "UT", "Vermont": "VT", "Virginia": "VA",
    "Washington": "WA", "West Virginia": "WV", "Wisconsin": "WI",
    "Wyoming": "WY", "District of Columbia": "DC",
    # Canadian provinces
    "Ontario": "ON", "Quebec": "QC", "British Columbia": "BC",
    "Alberta": "AB", "Manitoba": "MB", "Saskatchewan": "SK",
}


def _clean_display_name(raw: str) -> str:
    """
    Convert Nominatim verbose address to a compact 'City, ST' string.

    Example:
      "Chicago, Cook County, Illinois, United States" → "Chicago, IL"
    """
    parts = [p.strip() for p in raw.split(",")]
    if len(parts) < 2:
        return raw

    city = parts[0]

    # Find first part that matches a known state name → abbreviate it
    for part in parts[1:]:
        part_clean = part.strip()
        if part_clean in US_STATE_ABBRS:
            return f"{city}, {US_STATE_ABBRS[part_clean]}"
        # Already an abbreviation (2 uppercase letters)?
        if len(part_clean) == 2 and part_clean.isupper():
            return f"{city}, {part_clean}"

    # Fallback: city + second token
    return f"{city}, {parts[1].strip()}"


class RouteEngine:
    """Handles geocoding and route calculation with graceful fallbacks."""

    # ------------------------------------------------------------------
    # Public entry point
    # ------------------------------------------------------------------

    def get_route(self, origin_text: str, destination_text: str) -> dict:
        """
        Return a route dict between two location strings.

        Returns:
            {
                'origin':         {'lat', 'lon', 'display_name'},
                'destination':    {'lat', 'lon', 'display_name'},
                'distance_miles': float,
                'duration_hours': float,
                'geometry':       [[lat, lon], ...],
                'source':         'ORS' | 'OSRM' | 'geodesic'
            }

        Raises:
            ValueError: if either location cannot be geocoded.
        """
        origin      = self._geocode(origin_text)
        destination = self._geocode(destination_text)

        # ORS → OSRM → Geodesic
        for method in (self._route_ors, self._route_osrm):
            try:
                return method(origin, destination)
            except Exception as exc:
                print(f"[RouteEngine] {method.__name__} failed: {exc}")

        return self._route_geodesic(origin, destination)

    # ------------------------------------------------------------------
    # Geocoding
    # ------------------------------------------------------------------

    def _geocode(self, query: str) -> dict:
        url     = "https://nominatim.openstreetmap.org/search"
        headers = {"User-Agent": "SpotterAI-RoutePlanner/1.0"}
        params  = {"q": query, "format": "json", "limit": 1, "addressdetails": 0}

        try:
            resp = requests.get(url, headers=headers, params=params,
                                timeout=REQUEST_TIMEOUT)
            resp.raise_for_status()
            results = resp.json()
        except requests.RequestException as exc:
            raise ValueError(
                f"Geocoding service unavailable for '{query}': {exc}"
            ) from exc

        if not results:
            raise ValueError(
                f"Location not found: '{query}'. "
                "Please use a format like 'Chicago, IL' or 'Dallas, Texas'."
            )

        data = results[0]
        return {
            "lat":          float(data["lat"]),
            "lon":          float(data["lon"]),
            "display_name": _clean_display_name(data["display_name"]),
        }

    # ------------------------------------------------------------------
    # Routing backends
    # ------------------------------------------------------------------

    def _route_ors(self, origin: dict, destination: dict) -> dict:
        """Query OpenRouteService Directions API (HGV profile)."""
        url = "https://api.openrouteservice.org/v2/directions/driving-hgv"
        headers = {
            "Authorization": ORS_API_KEY,
            "Content-Type":  "application/json",
        }
        body = {
            "coordinates": [
                [origin["lon"],      origin["lat"]],
                [destination["lon"], destination["lat"]],
            ]
        }
        resp = requests.post(url, headers=headers, json=body, timeout=REQUEST_TIMEOUT)
        resp.raise_for_status()
        data = resp.json()

        if "routes" not in data or not data["routes"]:
            raise ValueError("ORS returned no routes.")

        route    = data["routes"][0]
        dist_m   = route["summary"]["distance"]
        dur_s    = route["summary"]["duration"]
        enc_geom = route["geometry"]

        if _polyline_lib:
            geom = _polyline_lib.decode(enc_geom)          # [(lat, lon), ...]
            geom = [[pt[0], pt[1]] for pt in geom]
        else:
            # Minimal fallback if polyline library not installed
            geom = [
                [origin["lat"],      origin["lon"]],
                [destination["lat"], destination["lon"]],
            ]

        return {
            "origin":         origin,
            "destination":    destination,
            "distance_miles": dist_m / 1609.344,
            "duration_hours": dur_s  / 3600.0,
            "geometry":       geom,
            "source":         "ORS",
        }

    def _route_osrm(self, origin: dict, destination: dict) -> dict:
        """Query OSRM public routing server."""
        url = (
            f"http://router.project-osrm.org/route/v1/driving/"
            f"{origin['lon']},{origin['lat']};"
            f"{destination['lon']},{destination['lat']}"
            f"?overview=full&geometries=geojson"
        )
        resp = requests.get(url, timeout=REQUEST_TIMEOUT)
        resp.raise_for_status()
        data = resp.json()

        if data.get("code") != "Ok" or not data.get("routes"):
            raise ValueError(f"OSRM error: {data.get('message', 'Unknown error')}")

        route   = data["routes"][0]
        dist_m  = route["distance"]
        dur_s   = route["duration"]
        coords  = route["geometry"]["coordinates"]   # [[lon, lat], ...]

        return {
            "origin":         origin,
            "destination":    destination,
            "distance_miles": dist_m / 1609.344,
            "duration_hours": dur_s  / 3600.0,
            "geometry":       [[lat, lon] for lon, lat in coords],
            "source":         "OSRM",
        }

    def _route_geodesic(self, origin: dict, destination: dict) -> dict:
        """
        Haversine straight-line distance with 1.3× road factor.
        Generates 30 smooth intermediate waypoints for the map.
        """
        lat1, lon1 = origin["lat"],      origin["lon"]
        lat2, lon2 = destination["lat"], destination["lon"]

        dlat = radians(lat2 - lat1)
        dlon = radians(lon2 - lon1)
        a = (sin(dlat / 2) ** 2
             + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2)
        straight_miles   = 3958.8 * 2 * asin(sqrt(a))
        distance_miles   = straight_miles * 1.3
        duration_hours   = distance_miles / 55.0

        n_points = 30
        geometry = [
            [lat1 + (lat2 - lat1) * i / (n_points - 1),
             lon1 + (lon2 - lon1) * i / (n_points - 1)]
            for i in range(n_points)
        ]

        return {
            "origin":         origin,
            "destination":    destination,
            "distance_miles": distance_miles,
            "duration_hours": duration_hours,
            "geometry":       geometry,
            "source":         "geodesic",
        }
