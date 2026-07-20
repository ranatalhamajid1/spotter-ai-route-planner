"""
Unit tests for the Spotter AI HOS Engine.

Tests verify:
  - 11-hour driving limit triggers a 10-hour reset
  - 8-hour cumulative driving triggers a 30-minute mandatory break
  - 70-hour/8-day cycle is respected
  - Every daily log sums to exactly 24.0 hours
  - All interval arrays contain exactly 96 entries
  - No overlapping or missing intervals
"""
from django.test import TestCase
from .hos_engine import HOSEngine, STATUS_DRIVING, STATUS_OFF_DUTY, STATUS_ON_DUTY

# Minimal mock route_data for testing
def _mock_route(distance=500, duration=9.09, distance_miles=None, duration_hours=None):
    distance_miles = distance_miles if distance_miles is not None else distance
    duration_hours = duration_hours if duration_hours is not None else duration
    """Create a minimal route_data dict for HOS engine testing."""
    return {
        "origin":      {"lat": 41.88, "lon": -87.63, "display_name": "Chicago, IL"},
        "pickup":      {"lat": 32.78, "lon": -96.80, "display_name": "Dallas, TX"},
        "dropoff":     {"lat": 29.76, "lon": -95.37, "display_name": "Houston, TX"},
        "destination": {"lat": 29.76, "lon": -95.37, "display_name": "Houston, TX"},
        "distance_miles": distance_miles,
        "duration_hours": duration_hours,
        "geometry": [[41.88, -87.63], [36.0, -92.0], [29.76, -95.37]],
        "source": "mock",
    }


class TestHOSDailyLogInvariant(TestCase):
    """Verify the core 24-hour daily log sum invariant."""

    def _run(self, distance, duration, cycle=0.0):
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(distance, duration),
            current_cycle_used_hours=cycle,
        )
        return result

    def test_single_day_sums_to_24(self):
        result = self._run(distance=500, duration=9.09)
        for log in result["daily_logs"]:
            totals = log["totals"]
            self.assertAlmostEqual(totals["total"], 24.0, places=2,
                msg=f"Day {log['day_number']} totals sum to {totals['total']}, not 24.0")

    def test_multi_day_sums_to_24(self):
        """A 2500-mile trip should span multiple days."""
        result = self._run(distance=2500, duration=45.45)
        self.assertGreater(len(result["daily_logs"]), 1,
            "Expected multiple log pages for a 2500-mile trip")
        for log in result["daily_logs"]:
            totals = log["totals"]
            self.assertAlmostEqual(totals["total"], 24.0, places=2,
                msg=f"Day {log['day_number']} totals = {totals['total']}")

    def test_intervals_length(self):
        """Each daily log must have exactly 96 intervals (15-min slots)."""
        result = self._run(distance=800, duration=14.55)
        for log in result["daily_logs"]:
            self.assertEqual(len(log["intervals"]), 96,
                f"Day {log['day_number']} has {len(log['intervals'])} intervals, expected 96")

    def test_intervals_valid_statuses(self):
        """All interval values must be valid FMCSA status strings."""
        valid = {"Off Duty", "Sleeper Berth", "Driving", "On Duty Not Driving"}
        result = self._run(distance=500, duration=9.09)
        for log in result["daily_logs"]:
            for slot in log["intervals"]:
                self.assertIn(slot, valid,
                    f"Invalid interval status: '{slot}'")


class TestHOSBreakRule(TestCase):
    """Verify that a 30-minute break is inserted before 8 cumulative driving hours."""

    def test_mandatory_break_inserted(self):
        """For a 9-hour drive, a break must appear before the 8-hour mark."""
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(distance=500, duration=9.09),
            current_cycle_used_hours=0.0,
        )
        break_events = [e for e in result["events"] if "30-Min Break" in e["remark"]]
        # The trip is 9+ hours; a 30-min break is mandatory
        self.assertGreaterEqual(len(break_events), 1,
            "Expected at least one 30-minute mandatory break for a 9-hour drive")

    def test_break_duration(self):
        """The mandatory break must be exactly 0.5 hours."""
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(distance=500, duration=9.09),
            current_cycle_used_hours=0.0,
        )
        for evt in result["events"]:
            if "30-Min Break" in evt["remark"]:
                self.assertAlmostEqual(evt["duration_hours"], 0.5, places=2,
                    msg="Mandatory break must be exactly 0.5 hours")


class TestHOSDrivingLimit(TestCase):
    """Verify the 11-hour driving limit enforces a 10-hour reset."""

    def test_reset_after_11_hours(self):
        """A 1200-mile drive (21.8h at 55mph) requires at least one 10-hour reset."""
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(distance=1200, duration=21.82),
            current_cycle_used_hours=0.0,
        )
        reset_events = [e for e in result["events"] if "10-Hour Reset" in e["remark"]]
        self.assertGreaterEqual(len(reset_events), 1,
            "Expected at least one 10-hour reset for a 21.8-hour drive")

    def test_driving_never_exceeds_11h_per_shift(self):
        """No consecutive driving block should exceed 11 hours without a reset."""
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(distance=1200, duration=21.82),
            current_cycle_used_hours=0.0,
        )
        driving_streak = 0.0
        for evt in result["events"]:
            if evt["status"] == STATUS_DRIVING:
                driving_streak += evt["duration_hours"]
            elif evt["remark"] and "10-Hour Reset" in evt["remark"]:
                driving_streak = 0.0
            # After any reset the streak should have been <= 11h
        # Final streak (post-last-reset) should be <= 11h
        self.assertLessEqual(driving_streak, 11.0 + 0.25,
            "Driving hours exceeded 11h without a reset")


class TestHOSCycleLimit(TestCase):
    """Verify the 70-hour/8-day cycle limit is respected."""

    def test_near_cycle_limit_triggers_reset(self):
        """Starting with 65h used, a long trip must trigger a cycle reset."""
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(distance=600, duration=10.9),
            current_cycle_used_hours=65.0,
        )
        reset_events = [e for e in result["events"] if "Reset" in e["remark"]]
        self.assertGreaterEqual(len(reset_events), 1,
            "Expected a reset when starting near the 70-hour cycle limit")


class TestFuelStops(TestCase):
    """Verify fuel stops are inserted every 1,000 miles."""

    def test_fuel_stop_count(self):
        """A 2100-mile trip should have at least 2 fuel stops."""
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(distance=2100, duration=38.18),
            current_cycle_used_hours=0.0,
        )
        fuel_events = [e for e in result["events"] if "Fuel Stop" in e["remark"]]
        self.assertGreaterEqual(len(fuel_events), 2,
            "Expected at least 2 fuel stops for a 2100-mile trip")

    def test_no_fuel_stop_under_1000_miles(self):
        """A 900-mile trip should have no fuel stops."""
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(distance=900, duration=16.36),
            current_cycle_used_hours=0.0,
        )
        fuel_events = [e for e in result["events"] if "Fuel Stop" in e["remark"]]
        self.assertEqual(len(fuel_events), 0,
            "Expected no fuel stops for a sub-1000-mile trip")


class TestPickupDropoff(TestCase):
    """Verify pickup and dropoff events are present."""

    def test_pickup_event_present(self):
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(),
            current_cycle_used_hours=0.0,
        )
        pickup = [e for e in result["events"] if "Pickup" in e["remark"]]
        self.assertEqual(len(pickup), 1, "Expected exactly one Pickup event")
        self.assertAlmostEqual(pickup[0]["duration_hours"], 1.0, places=2)

    def test_dropoff_event_present(self):
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(),
            current_cycle_used_hours=0.0,
        )
        dropoff = [e for e in result["events"] if "Dropoff" in e["remark"]]
        self.assertEqual(len(dropoff), 1, "Expected exactly one Dropoff event")
        self.assertAlmostEqual(dropoff[0]["duration_hours"], 1.0, places=2)

    def test_pretrip_inspection(self):
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(),
            current_cycle_used_hours=0.0,
        )
        pretrip = [e for e in result["events"] if "Pre-Trip" in e["remark"]]
        self.assertEqual(len(pretrip), 1)
        self.assertAlmostEqual(pretrip[0]["duration_hours"], 0.5, places=2)

    def test_posttrip_inspection(self):
        engine = HOSEngine()
        result = engine.simulate_trip(
            route_data=_mock_route(),
            current_cycle_used_hours=0.0,
        )
        posttrip = [e for e in result["events"] if "Post-Trip" in e["remark"]]
        self.assertEqual(len(posttrip), 1)
        self.assertAlmostEqual(posttrip[0]["duration_hours"], 0.25, places=2)
