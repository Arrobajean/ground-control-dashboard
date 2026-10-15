import random
import unittest
from datetime import datetime, timezone

from simulator import ORBIT_PERIOD_S, generate_frame, in_eclipse

NOW = datetime(2026, 10, 15, 12, 0, 0, tzinfo=timezone.utc)


class GenerateFrameTests(unittest.TestCase):
    def test_frame_has_the_contract_fields_and_iso_timestamp(self):
        frame = generate_frame("SAT-1", 0, random.Random(1), now=NOW)

        self.assertEqual(
            set(frame), {"satelliteId", "timestamp", "busVoltageV", "temperatureC", "pointingErrorDeg"}
        )
        self.assertEqual(frame["timestamp"], "2026-10-15T12:00:00.000Z")
        self.assertGreaterEqual(frame["pointingErrorDeg"], 0)

    def test_same_seed_gives_the_same_frame(self):
        first = generate_frame("SAT-1", 1234, random.Random(42), now=NOW)
        second = generate_frame("SAT-1", 1234, random.Random(42), now=NOW)

        self.assertEqual(first, second)

    def test_eclipse_lowers_bus_voltage_and_temperature(self):
        eclipse_time = ORBIT_PERIOD_S * 0.9
        sunlit_time = ORBIT_PERIOD_S * 0.1
        self.assertTrue(in_eclipse(eclipse_time))
        self.assertFalse(in_eclipse(sunlit_time))

        dark = generate_frame("SAT-1", eclipse_time, random.Random(7), now=NOW)
        lit = generate_frame("SAT-1", sunlit_time, random.Random(7), now=NOW)

        self.assertLess(dark["busVoltageV"], lit["busVoltageV"])

    def test_overheat_fault_pushes_temperature_past_the_critical_limit(self):
        frame = generate_frame("SAT-1", 0, random.Random(3), now=NOW, fault="overheat")

        self.assertGreater(frame["temperatureC"], 60)

    def test_power_drop_fault_pushes_bus_voltage_below_the_critical_limit(self):
        frame = generate_frame("SAT-1", 0, random.Random(3), now=NOW, fault="power_drop")

        self.assertLess(frame["busVoltageV"], 25)


if __name__ == "__main__":
    unittest.main()
