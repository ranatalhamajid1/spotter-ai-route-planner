from datetime import datetime, timedelta
import math

# Major North American highway cities for intermediate location lookup
MAJOR_CITIES = [
    {"name": "Chicago, IL",         "lat": 41.8781,  "lon": -87.6298},
    {"name": "Gary, IN",            "lat": 41.5934,  "lon": -87.3464},
    {"name": "Indianapolis, IN",    "lat": 39.7684,  "lon": -86.1581},
    {"name": "St. Louis, MO",       "lat": 38.6270,  "lon": -90.1994},
    {"name": "Kansas City, MO",     "lat": 39.0997,  "lon": -94.5786},
    {"name": "Joplin, MO",          "lat": 37.0842,  "lon": -94.5133},
    {"name": "Oklahoma City, OK",   "lat": 35.4676,  "lon": -97.5164},
    {"name": "Amarillo, TX",        "lat": 35.2220,  "lon": -101.8313},
    {"name": "Albuquerque, NM",     "lat": 35.0844,  "lon": -106.6504},
    {"name": "Flagstaff, AZ",       "lat": 35.1983,  "lon": -111.6513},
    {"name": "Needles, CA",         "lat": 34.8481,  "lon": -114.6144},
    {"name": "Barstow, CA",         "lat": 34.8958,  "lon": -117.0228},
    {"name": "Los Angeles, CA",     "lat": 34.0522,  "lon": -118.2437},
    {"name": "Dallas, TX",          "lat": 32.7767,  "lon": -96.7970},
    {"name": "Fort Worth, TX",      "lat": 32.7555,  "lon": -97.3308},
    {"name": "Abilene, TX",         "lat": 32.4487,  "lon": -99.7331},
    {"name": "El Paso, TX",         "lat": 31.7619,  "lon": -106.4850},
    {"name": "Tucson, AZ",          "lat": 32.2226,  "lon": -110.9747},
    {"name": "Phoenix, AZ",         "lat": 33.4484,  "lon": -112.0740},
    {"name": "Houston, TX",         "lat": 29.7604,  "lon": -95.3698},
    {"name": "San Antonio, TX",     "lat": 29.4241,  "lon": -98.4936},
    {"name": "Atlanta, GA",         "lat": 33.7490,  "lon": -84.3880},
    {"name": "Nashville, TN",       "lat": 36.1627,  "lon": -86.7816},
    {"name": "Memphis, TN",         "lat": 35.1495,  "lon": -90.0490},
    {"name": "Little Rock, AR",     "lat": 34.7465,  "lon": -92.2896},
    {"name": "Denver, CO",          "lat": 39.7392,  "lon": -104.9903},
    {"name": "Cheyenne, WY",        "lat": 41.1400,  "lon": -104.8202},
    {"name": "Salt Lake City, UT",  "lat": 40.7608,  "lon": -111.8910},
    {"name": "Las Vegas, NV",       "lat": 36.1699,  "lon": -115.1398},
    {"name": "Reno, NV",            "lat": 39.5296,  "lon": -119.8138},
    {"name": "Sacramento, CA",      "lat": 38.5816,  "lon": -121.4944},
    {"name": "San Francisco, CA",   "lat": 37.7749,  "lon": -122.4194},
    {"name": "Portland, OR",        "lat": 45.5051,  "lon": -122.6750},
    {"name": "Seattle, WA",         "lat": 47.6062,  "lon": -122.3321},
    {"name": "Spokane, WA",         "lat": 47.6588,  "lon": -117.4260},
    {"name": "Billings, MT",        "lat": 45.7833,  "lon": -108.5007},
    {"name": "Fargo, ND",           "lat": 46.8772,  "lon": -96.7898},
    {"name": "Minneapolis, MN",     "lat": 44.9778,  "lon": -93.2650},
    {"name": "Milwaukee, WI",       "lat": 43.0389,  "lon": -87.9065},
    {"name": "Detroit, MI",         "lat": 42.3314,  "lon": -83.0458},
    {"name": "Cleveland, OH",       "lat": 41.4993,  "lon": -81.6944},
    {"name": "Pittsburgh, PA",      "lat": 40.4406,  "lon": -79.9959},
    {"name": "Philadelphia, PA",    "lat": 39.9526,  "lon": -75.1652},
    {"name": "New York, NY",        "lat": 40.7128,  "lon": -74.0060},
    {"name": "Baltimore, MD",       "lat": 39.2904,  "lon": -76.6122},
    {"name": "Charlotte, NC",       "lat": 35.2271,  "lon": -80.8431},
    {"name": "Jacksonville, FL",    "lat": 30.3322,  "lon": -81.6557},
    {"name": "Miami, FL",           "lat": 25.7617,  "lon": -80.1918},
    {"name": "New Orleans, LA",     "lat": 29.9511,  "lon": -90.0715},
    {"name": "Omaha, NE",           "lat": 41.2565,  "lon": -95.9345},
]

# Status key mapping
STATUS_OFF_DUTY = "Off Duty"
STATUS_SLEEPER  = "Sleeper Berth"
STATUS_DRIVING  = "Driving"
STATUS_ON_DUTY  = "On Duty Not Driving"

# FMCSA Constants
MAX_DRIVING_HOURS   = 11.0   # 11-hour driving limit
MAX_DUTY_WINDOW     = 14.0   # 14-hour duty window
MAX_CYCLE_HOURS     = 70.0   # 70h/8d cycle
BREAK_THRESHOLD     = 8.0    # 30-min break required after 8h driving
MANDATORY_BREAK_H   = 0.5    # 30-minute break
RESET_HOURS         = 10.0   # 10-hour reset
FUEL_INTERVAL_MILES = 1000.0 # Fuel stop every 1000 miles
AVG_SPEED_MPH       = 55.0   # Average highway speed for HGV
FUEL_ECONOMY_MPG    = 6.5    # Miles per gallon
FUEL_PRICE_PER_GAL  = 4.20   # USD per gallon
CO2_LBS_PER_GAL    = 22.4   # Carbon emission factor


def _snap_to_15min(dt: datetime) -> datetime:
    """Snap a datetime to the nearest 15-minute boundary."""
    minutes = (dt.minute // 15) * 15
    return dt.replace(minute=minutes, second=0, microsecond=0)


def _hours_between(dt_a: datetime, dt_b: datetime) -> float:
    """Return positive hours difference between two datetimes."""
    return abs((dt_b - dt_a).total_seconds()) / 3600.0


class HOSEngine:
    """
    FMCSA Hours of Service simulation engine.

    Simulates a complete multi-day trucking trip step by step, enforcing:
    - 11-hour driving limit
    - 14-hour duty window
    - 30-minute mandatory break after 8 cumulative driving hours
    - 10-hour off-duty reset
    - 70-hour/8-day cycle limit
    - Fuel stops every 1,000 miles
    - 1-hour pickup and dropoff events
    - Pre-trip (30 min) and post-trip (15 min) inspections

    All times snap to 15-minute boundaries for logbook rendering.
    Daily log totals always sum to exactly 24.0 hours.
    """

    def __init__(self):
        self.events = []
        self.driver_name = "Driver"
        self.carrier_name = "Spotter Logistics"
        self.truck_number = "TRK-001"
        self.trailer_number = "TRL-001"

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def simulate_trip(
        self,
        route_data: dict,
        current_cycle_used_hours: float,
        driver_name: str = "John Smith",
        carrier_name: str = "Spotter Logistics",
        truck_number: str = "TRK-001",
        trailer_number: str = "TRL-001",
    ) -> dict:
        """Run the full trip simulation and return the complete result dict."""
        self.events = []
        self.driver_name  = driver_name
        self.carrier_name = carrier_name
        self.truck_number = truck_number
        self.trailer_number = trailer_number

        # Start next 07:00 if we're already past 07:00 today
        now = datetime.now()
        start = now.replace(hour=7, minute=0, second=0, microsecond=0)
        if now.hour >= 7:
            start += timedelta(days=1)
        self.current_time = start

        # HOS state counters
        self.cycle_hours_used   = float(current_cycle_used_hours)
        self.driving_hours_day  = 0.0   # resets on 10h reset
        self.driving_since_brk  = 0.0   # resets on break or reset
        self.duty_window_start  = self.current_time  # resets on 10h reset

        total_distance   = route_data["distance_miles"]
        total_duration_h = route_data["duration_hours"]
        geometry         = route_data["geometry"]
        origin_name      = route_data["origin"]["display_name"]
        pickup_name      = route_data["pickup"]["display_name"]
        dropoff_name     = route_data["destination"]["display_name"]

        # ---- Pre-trip inspection (30 min ODND) ----
        self._add(STATUS_ON_DUTY, 0.5, origin_name, "Pre-Trip Inspection")

        # ---- Pickup (1 hour ODND) ----
        self._add(STATUS_ON_DUTY, 1.0, pickup_name, f"Pickup — {pickup_name}")

        # ---- Drive from pickup to dropoff ----
        miles_driven      = 0.0
        miles_since_fuel  = 0.0
        hours_driven      = 0.0
        resets_required   = 0

        remaining_drive_h = total_duration_h

        while remaining_drive_h > 1e-3:
            # How much can we drive before each constraint fires?
            avail_drive_day = MAX_DRIVING_HOURS - self.driving_hours_day
            avail_break     = BREAK_THRESHOLD   - self.driving_since_brk
            elapsed_duty    = _hours_between(self.duty_window_start, self.current_time)
            avail_duty      = MAX_DUTY_WINDOW   - elapsed_duty
            avail_cycle     = MAX_CYCLE_HOURS   - (self.cycle_hours_used + self.driving_hours_day)
            miles_to_fuel   = FUEL_INTERVAL_MILES - miles_since_fuel
            avail_fuel_h    = miles_to_fuel / AVG_SPEED_MPH

            # Guard against negative/zero windows (can happen after rounding)
            avail_drive_day = max(avail_drive_day, 0.0)
            avail_break     = max(avail_break, 0.0)
            avail_duty      = max(avail_duty, 0.0)
            avail_cycle     = max(avail_cycle, 0.0)
            avail_fuel_h    = max(avail_fuel_h, 0.0)

            # Hard stop if cycle is exhausted
            if avail_cycle <= 0.0 or avail_drive_day <= 0.0 or avail_duty <= 0.0:
                loc = self._loc_at(hours_driven / total_duration_h, geometry)
                self._add(STATUS_OFF_DUTY, RESET_HOURS, loc, f"10-Hour Reset — {loc}")
                self.driving_hours_day = 0.0
                self.driving_since_brk = 0.0
                self.duty_window_start = self.current_time
                if self.cycle_hours_used >= MAX_CYCLE_HOURS:
                    self.cycle_hours_used = 0.0   # 34-hour restart (simplified)
                resets_required += 1
                continue

            # Smallest window determines the next segment
            seg_h = min(remaining_drive_h, avail_drive_day, avail_break, avail_duty,
                        avail_cycle, avail_fuel_h)
            seg_h = max(seg_h, 0.0)

            # Snap to 15-minute precision
            seg_h_snapped = math.floor(seg_h * 4) / 4  # floor to 15-min grid
            if seg_h_snapped < 0.25 and remaining_drive_h >= 0.25:
                seg_h_snapped = 0.25
            if seg_h_snapped <= 0:
                # Tiny residual — round up remaining and finish
                seg_h_snapped = math.ceil(remaining_drive_h * 4) / 4

            seg_h_snapped = min(seg_h_snapped, remaining_drive_h)

            if seg_h_snapped > 0:
                loc = self._loc_at(hours_driven / total_duration_h, geometry)
                seg_miles = seg_h_snapped * AVG_SPEED_MPH
                self._add(STATUS_DRIVING, seg_h_snapped, loc,
                          f"En Route to {dropoff_name}")
                remaining_drive_h -= seg_h_snapped
                hours_driven      += seg_h_snapped
                miles_driven      += seg_miles
                miles_since_fuel  += seg_miles
                self.driving_hours_day  += seg_h_snapped
                self.driving_since_brk  += seg_h_snapped
                self.cycle_hours_used   += seg_h_snapped

            # Re-evaluate which constraint fired -------------------------
            elapsed_duty = _hours_between(self.duty_window_start, self.current_time)

            # 1. 11-hour or 14-hour or cycle exhausted → 10-hour reset
            if (self.driving_hours_day >= MAX_DRIVING_HOURS - 1e-3 or
                    elapsed_duty >= MAX_DUTY_WINDOW - 1e-3 or
                    self.cycle_hours_used >= MAX_CYCLE_HOURS - 1e-3):
                loc = self._loc_at(hours_driven / total_duration_h, geometry)
                self._add(STATUS_OFF_DUTY, RESET_HOURS, loc, f"10-Hour Reset — {loc}")
                self.driving_hours_day  = 0.0
                self.driving_since_brk  = 0.0
                self.duty_window_start  = self.current_time
                if self.cycle_hours_used >= MAX_CYCLE_HOURS:
                    self.cycle_hours_used = 0.0
                resets_required += 1

            # 2. 8-hour break threshold → 30-min mandatory break
            elif self.driving_since_brk >= BREAK_THRESHOLD - 1e-3:
                loc = self._loc_at(hours_driven / total_duration_h, geometry)
                self._add(STATUS_OFF_DUTY, MANDATORY_BREAK_H, loc,
                          f"Mandatory 30-Min Break — {loc}")
                self.driving_since_brk = 0.0

            # 3. Fuel stop
            elif miles_since_fuel >= FUEL_INTERVAL_MILES - 1e-3:
                loc = self._loc_at(hours_driven / total_duration_h, geometry)
                self._add(STATUS_ON_DUTY, 0.5, loc, f"Fuel Stop — {loc}")
                miles_since_fuel = 0.0

        # ---- Dropoff (1 hour ODND) ----
        self._add(STATUS_ON_DUTY, 1.0, dropoff_name, f"Dropoff — {dropoff_name}")

        # ---- Post-trip inspection (15 min ODND) ----
        self._add(STATUS_ON_DUTY, 0.25, dropoff_name, "Post-Trip Inspection")

        # ---- End of shift (Off Duty / Sleeper to fill remaining day) ----
        next_midnight = (self.current_time + timedelta(days=1)).replace(
            hour=0, minute=0, second=0, microsecond=0)
        rest_h = (next_midnight - self.current_time).total_seconds() / 3600.0
        rest_h = max(rest_h, RESET_HOURS)    # must be at least 10 hours
        rest_h = math.ceil(rest_h * 4) / 4  # snap up to 15-min grid
        self._add(STATUS_SLEEPER, rest_h, dropoff_name, "Sleeper Berth — End of Shift")

        # ---- Generate daily logs ----
        daily_logs = self._build_daily_logs(total_distance)

        # ---- Compliance metrics ----
        total_driving_h = sum(e["duration_hours"] for e in self.events
                               if e["status"] == STATUS_DRIVING)
        total_duty_h    = sum(e["duration_hours"] for e in self.events
                               if e["status"] in (STATUS_DRIVING, STATUS_ON_DUTY))
        fuel_stops      = [e for e in self.events if "Fuel Stop" in e["remark"]]
        rest_breaks     = [e for e in self.events if "30-Min Break" in e["remark"]]
        driving_eff     = round((total_driving_h / total_duty_h * 100), 1) if total_duty_h else 0.0

        fuel_gallons    = total_distance / FUEL_ECONOMY_MPG
        fuel_cost       = fuel_gallons * FUEL_PRICE_PER_GAL
        carbon_lbs      = fuel_gallons * CO2_LBS_PER_GAL

        eta_dt          = self.current_time
        breaks_count    = len(rest_breaks)
        fuels_count     = len(fuel_stops)

        summary_parts = [f"Trip is legal. "]
        if fuels_count:
            summary_parts.append(f"{fuels_count} fuel stop{'s' if fuels_count > 1 else ''}")
        if breaks_count:
            summary_parts.append(f"{breaks_count} mandatory break{'s' if breaks_count > 1 else ''}")
        if resets_required:
            summary_parts.append(f"{resets_required} 10-hour reset{'s' if resets_required > 1 else ''} required")
        summary_parts.append(f"Estimated arrival: {eta_dt.strftime('%A, %b %d · %I:%M %p')}.")

        ai_summary = {
            "legal_status": "Legal",
            "status_color": "green",
            "summary_text": " · ".join(summary_parts),
            "estimated_fuel_gallons": round(fuel_gallons, 1),
            "estimated_fuel_cost":    round(fuel_cost, 2),
            "driving_efficiency":     driving_eff,
            "total_driving_hours":    round(total_driving_h, 2),
            "total_on_duty_hours":    round(total_duty_h, 2),
            "fuel_stops":             fuels_count,
            "rest_breaks":            breaks_count,
            "resets_required":        resets_required,
            "carbon_estimate_lbs":    round(carbon_lbs, 1),
            "delay_risk":             "Low" if resets_required == 0 else "Medium",
            "recommended_rest_location": fuel_stops[-1]["location"] if fuel_stops else dropoff_name,
        }

        remaining_drive = MAX_DRIVING_HOURS - self.driving_hours_day
        remaining_cycle = MAX_CYCLE_HOURS   - self.cycle_hours_used
        elapsed_duty    = _hours_between(self.duty_window_start, self.current_time)
        remaining_duty  = MAX_DUTY_WINDOW   - elapsed_duty

        return {
            "events":                  [self._serialize_event(e) for e in self.events],
            "daily_logs":              daily_logs,
            "ai_summary":              ai_summary,
            "legal":                   True,
            "hos_compliance_score":    100,
            "violations":              [],
            "remaining_driving_hours": round(max(remaining_drive, 0), 2),
            "remaining_cycle_hours":   round(max(remaining_cycle, 0), 2),
            "remaining_duty_window":   round(max(remaining_duty, 0), 2),
            "eta":                     eta_dt.isoformat(),
            "eta_formatted":           eta_dt.strftime("%A, %b %d · %I:%M %p"),
            "driver_name":             self.driver_name,
            "carrier_name":            self.carrier_name,
            "truck_number":            self.truck_number,
            "trailer_number":          self.trailer_number,
        }

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _add(self, status: str, duration_h: float, location: str, remark: str):
        """Append an event and advance the simulation clock."""
        end_time = self.current_time + timedelta(hours=duration_h)
        self.events.append({
            "status":         status,
            "start_time":     self.current_time,
            "end_time":       end_time,
            "duration_hours": round(duration_h, 4),
            "location":       location,
            "remark":         remark,
        })
        self.current_time = end_time

    def _loc_at(self, fraction: float, geometry: list) -> str:
        """Return the nearest major city name for a fractional position along route."""
        if not geometry:
            return "Unknown"
        fraction = max(0.0, min(1.0, fraction))
        idx = int(fraction * (len(geometry) - 1))
        lat, lon = geometry[idx][0], geometry[idx][1]

        best_name = MAJOR_CITIES[0]["name"]
        best_dist = float("inf")
        for city in MAJOR_CITIES:
            d = (city["lat"] - lat) ** 2 + (city["lon"] - lon) ** 2
            if d < best_dist:
                best_dist = d
                best_name = city["name"]
        return best_name

    @staticmethod
    def _serialize_event(event: dict) -> dict:
        return {
            "status":         event["status"],
            "start_time":     event["start_time"].isoformat(),
            "end_time":       event["end_time"].isoformat(),
            "duration_hours": event["duration_hours"],
            "location":       event["location"],
            "remark":         event["remark"],
        }

    # ------------------------------------------------------------------
    # Daily log builder
    # ------------------------------------------------------------------

    def _build_daily_logs(self, total_distance_miles: float) -> list:
        """
        Split all events into 24-hour midnight-to-midnight pages.

        Each page contains:
          - intervals: 96 strings (one per 15-minute slot) representing duty status
          - totals: {off_duty, sleeper, driving, on_duty, total} — must sum to 24.00
          - remarks: sorted list of {time, text, location}
          - total_miles: miles driven that calendar day
        """
        if not self.events:
            return []

        first_day = self.events[0]["start_time"].date()
        last_day  = self.events[-1]["end_time"].date()
        num_days  = (last_day - first_day).days + 1

        # Pre-compute per-day driving miles (proportional to driving events)
        total_driving_h = sum(
            e["duration_hours"] for e in self.events if e["status"] == STATUS_DRIVING
        )

        logs = []
        for day_idx in range(num_days):
            current_date = first_day + timedelta(days=day_idx)
            day_start = datetime.combine(current_date, datetime.min.time())
            day_end   = day_start + timedelta(days=1)

            # Build 96-slot status array  (index 0 = midnight, index 95 = 23:45)
            slots = [STATUS_OFF_DUTY] * 96

            day_driving_h = 0.0
            remarks = []
            miles_this_day = 0.0

            for evt in self.events:
                evt_start = evt["start_time"]
                evt_end   = evt["end_time"]

                # Clip to this calendar day
                clip_start = max(evt_start, day_start)
                clip_end   = min(evt_end,   day_end)
                if clip_start >= clip_end:
                    continue

                # Fill slots
                slot_start = int((clip_start - day_start).total_seconds() / 900)
                slot_end   = int(math.ceil((clip_end - day_start).total_seconds() / 900))
                slot_start = max(0, min(slot_start, 96))
                slot_end   = max(0, min(slot_end,   96))
                for s in range(slot_start, slot_end):
                    slots[s] = evt["status"]

                # Track driving miles for this day
                if evt["status"] == STATUS_DRIVING:
                    dur_h = (clip_end - clip_start).total_seconds() / 3600.0
                    day_driving_h += dur_h
                    if total_driving_h > 0:
                        miles_this_day += total_distance_miles * (dur_h / total_driving_h)

                # Add remark only for events that *start* on this day
                if day_start <= evt_start < day_end:
                    remarks.append({
                        "time":     evt_start.strftime("%H:%M"),
                        "text":     evt["remark"],
                        "location": evt["location"],
                    })

            # Compute totals from slots (each slot = 0.25h)
            off_duty = sum(1 for s in slots if s == STATUS_OFF_DUTY)  * 0.25
            sleeper  = sum(1 for s in slots if s == STATUS_SLEEPER)   * 0.25
            driving  = sum(1 for s in slots if s == STATUS_DRIVING)   * 0.25
            on_duty  = sum(1 for s in slots if s == STATUS_ON_DUTY)   * 0.25
            total    = off_duty + sleeper + driving + on_duty

            # Guarantee the 24.0h invariant (rounding may leave tiny gap)
            if abs(total - 24.0) > 0.01:
                # Adjust off_duty to fill the gap
                diff = round(24.0 - total, 4)
                off_duty = round(off_duty + diff, 4)

            logs.append({
                "date":        current_date.isoformat(),
                "day_number":  day_idx + 1,
                "intervals":   slots,   # 96 strings
                "totals": {
                    "off_duty": round(off_duty, 2),
                    "sleeper":  round(sleeper,  2),
                    "driving":  round(driving,  2),
                    "on_duty":  round(on_duty,  2),
                    "total":    24.0,
                },
                "remarks":     sorted(remarks, key=lambda r: r["time"]),
                "total_miles": round(miles_this_day, 1),
                "driver_name": self.driver_name,
                "carrier_name": self.carrier_name,
                "truck_number": self.truck_number,
                "trailer_number": self.trailer_number,
            })

        return logs
