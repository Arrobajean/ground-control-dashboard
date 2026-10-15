import { describe, expect, it } from "vitest";
import {
  ALARM_LIMIT,
  HISTORY_LENGTH,
  initialStreamState,
  reduceStream,
  satelliteIds,
  severitiesForFrame,
} from "./telemetry-state";
import type { Alarm, TelemetryFrame } from "./telemetry-types";

const frame = (overrides: Partial<TelemetryFrame> = {}): TelemetryFrame => ({
  satelliteId: "SAT-1",
  timestamp: "2026-10-15T12:00:00.000Z",
  busVoltageV: 28,
  temperatureC: 22,
  pointingErrorDeg: 0.1,
  ...overrides,
});

const alarm = (overrides: Partial<Alarm> = {}): Alarm => ({
  satelliteId: "SAT-1",
  timestamp: "2026-10-15T12:00:00.000Z",
  parameter: "temperatureC",
  severity: "CRITICAL",
  value: 70,
  ...overrides,
});

describe("reduceStream", () => {
  it("keeps the latest frame per satellite and a temperature history", () => {
    const state = reduceStream(initialStreamState, { type: "frame", frame: frame({ temperatureC: 20 }) });
    const next = reduceStream(state, { type: "frame", frame: frame({ temperatureC: 21 }) });

    expect(next.satellites["SAT-1"].latest.temperatureC).toBe(21);
    expect(next.satellites["SAT-1"].temperatureHistory).toEqual([20, 21]);
  });

  it("caps the temperature history to the most recent samples", () => {
    let state = initialStreamState;
    for (let i = 0; i < HISTORY_LENGTH + 5; i += 1) {
      state = reduceStream(state, { type: "frame", frame: frame({ temperatureC: i }) });
    }

    const history = state.satellites["SAT-1"].temperatureHistory;
    expect(history).toHaveLength(HISTORY_LENGTH);
    expect(history[history.length - 1]).toBe(HISTORY_LENGTH + 4);
  });

  it("lists alarms newest first and caps them", () => {
    let state = initialStreamState;
    for (let i = 0; i < ALARM_LIMIT + 3; i += 1) {
      state = reduceStream(state, { type: "alarm", alarm: alarm({ value: i }) });
    }

    expect(state.alarms).toHaveLength(ALARM_LIMIT);
    expect(state.alarms[0].value).toBe(ALARM_LIMIT + 2);
  });

  it("does not mutate the previous state", () => {
    const before = reduceStream(initialStreamState, { type: "frame", frame: frame() });
    const snapshot = JSON.stringify(before);

    reduceStream(before, { type: "frame", frame: frame({ satelliteId: "SAT-2" }) });

    expect(JSON.stringify(before)).toBe(snapshot);
  });
});

describe("satelliteIds", () => {
  it("returns satellites sorted by id", () => {
    let state = initialStreamState;
    state = reduceStream(state, { type: "frame", frame: frame({ satelliteId: "SAT-9" }) });
    state = reduceStream(state, { type: "frame", frame: frame({ satelliteId: "SAT-2" }) });

    expect(satelliteIds(state)).toEqual(["SAT-2", "SAT-9"]);
  });
});

describe("severitiesForFrame", () => {
  it("returns only the alarms that belong to the same frame", () => {
    const current = frame({ temperatureC: 70 });
    const alarms = [
      alarm({ parameter: "temperatureC", severity: "CRITICAL" }),
      alarm({ parameter: "busVoltageV", timestamp: "2026-10-15T11:59:00.000Z", severity: "WARNING" }),
      alarm({ satelliteId: "SAT-2", parameter: "pointingErrorDeg", severity: "WARNING" }),
    ];

    expect(severitiesForFrame(alarms, current)).toEqual({ temperatureC: "CRITICAL" });
  });
});
