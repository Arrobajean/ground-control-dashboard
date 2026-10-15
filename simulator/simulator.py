"""Telemetry simulator for ground-control-dashboard.

Generates synthetic telemetry for one or more satellites and posts each frame
to the backend. Uses only the standard library.

    python simulator.py --url http://127.0.0.1:4000 --satellites SAT-1,SAT-2
"""

from __future__ import annotations

import argparse
import json
import math
import random
import time
import urllib.request
from datetime import datetime, timezone
from typing import Optional

DEFAULT_BACKEND_URL = "http://127.0.0.1:4000"  # 127.0.0.1, not localhost: on Windows localhost tries IPv6 first (about 2 s per request)
ORBIT_PERIOD_S = 90 * 60  # low Earth orbit: about 90 minutes per revolution
ECLIPSE_FRACTION = 0.35  # share of the orbit spent in Earth's shadow


def in_eclipse(elapsed_s: float) -> bool:
    phase = (elapsed_s % ORBIT_PERIOD_S) / ORBIT_PERIOD_S
    return phase > 1 - ECLIPSE_FRACTION


def generate_frame(
    satellite_id: str,
    elapsed_s: float,
    rng: random.Random,
    now: Optional[datetime] = None,
    fault: Optional[str] = None,
) -> dict:
    """Builds one telemetry frame. `fault` can be "overheat" or "power_drop" to exercise alarms."""
    eclipse = in_eclipse(elapsed_s)
    phase = 2 * math.pi * (elapsed_s % ORBIT_PERIOD_S) / ORBIT_PERIOD_S

    bus_voltage = 28.2 + rng.uniform(-0.2, 0.2) - (1.5 if eclipse else 0.0)
    temperature = 22 + 8 * math.sin(phase) + rng.uniform(-0.5, 0.5) - (6 if eclipse else 0.0)
    pointing_error = abs(rng.gauss(0.05, 0.05))

    if fault == "overheat":
        temperature += 40
    elif fault == "power_drop":
        bus_voltage -= 4

    timestamp = (now or datetime.now(timezone.utc)).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    return {
        "satelliteId": satellite_id,
        "timestamp": timestamp,
        "busVoltageV": round(bus_voltage, 3),
        "temperatureC": round(temperature, 2),
        "pointingErrorDeg": round(pointing_error, 3),
    }


def post_frame(base_url: str, frame: dict, timeout_s: float = 5) -> dict:
    request = urllib.request.Request(
        f"{base_url.rstrip('/')}/telemetry",
        data=json.dumps(frame).encode("utf-8"),
        headers={"content-type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=timeout_s) as response:
        return json.loads(response.read().decode("utf-8"))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--url", default=DEFAULT_BACKEND_URL, help="backend base URL")
    parser.add_argument("--satellites", default="SAT-1", help="comma-separated satellite ids")
    parser.add_argument("--interval", type=float, default=1.0, help="seconds between frames")
    parser.add_argument("--seed", type=int, default=None, help="random seed for reproducible runs")
    parser.add_argument("--fault-every", type=int, default=0, help="inject a fault every N frames (0 = never)")
    args = parser.parse_args()

    rng = random.Random(args.seed)
    satellites = [s.strip() for s in args.satellites.split(",") if s.strip()]
    start = time.monotonic()
    count = 0

    print(f"Sending telemetry for {', '.join(satellites)} to {args.url} (Ctrl+C to stop)")
    while True:
        count += 1
        fault = None
        if args.fault_every and count % args.fault_every == 0:
            fault = rng.choice(["overheat", "power_drop"])
        for satellite in satellites:
            frame = generate_frame(satellite, time.monotonic() - start, rng, fault=fault)
            try:
                result = post_frame(args.url, frame)
                for alarm in result.get("alarms", []):
                    print(f"[{satellite}] {alarm['severity']} {alarm['parameter']}={alarm['value']}")
            except OSError as error:
                print(f"[{satellite}] backend unavailable: {error}")
        time.sleep(args.interval)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nStopped.")
