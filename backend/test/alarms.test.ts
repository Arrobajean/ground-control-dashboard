import { describe, expect, it } from "vitest";
import { evaluateAlarms, severityOf, THRESHOLDS } from "../src/domain/alarms.js";
import type { TelemetryFrame } from "../src/domain/telemetry.js";

const nominal: TelemetryFrame = {
  satelliteId: "SAT-1",
  timestamp: "2026-10-15T12:00:00.000Z",
  busVoltageV: 28.4,
  temperatureC: 21.5,
  pointingErrorDeg: 0.1,
};

describe("severityOf", () => {
  it("treats the warning limit itself as nominal (limits are strict)", () => {
    expect(severityOf(32, THRESHOLDS.busVoltageV)).toBeNull();
  });

  it("returns WARNING just beyond a warning limit", () => {
    expect(severityOf(32.1, THRESHOLDS.busVoltageV)).toBe("WARNING");
  });

  it("returns CRITICAL when the critical limit is crossed", () => {
    expect(severityOf(33.1, THRESHOLDS.busVoltageV)).toBe("CRITICAL");
    expect(severityOf(24.9, THRESHOLDS.busVoltageV)).toBe("CRITICAL");
  });

  it("checks the low side of a band as well as the high side", () => {
    expect(severityOf(26.5, THRESHOLDS.busVoltageV)).toBe("WARNING");
  });
});

describe("evaluateAlarms", () => {
  it("raises nothing for a nominal frame", () => {
    expect(evaluateAlarms(nominal)).toEqual([]);
  });

  it("raises one alarm per violated parameter, keeping the frame identity", () => {
    const alarms = evaluateAlarms({ ...nominal, temperatureC: 61, pointingErrorDeg: 0.7 });

    expect(alarms).toEqual([
      { satelliteId: "SAT-1", timestamp: nominal.timestamp, parameter: "temperatureC", severity: "CRITICAL", value: 61 },
      { satelliteId: "SAT-1", timestamp: nominal.timestamp, parameter: "pointingErrorDeg", severity: "WARNING", value: 0.7 },
    ]);
  });
});
