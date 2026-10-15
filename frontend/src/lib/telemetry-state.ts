import type { Alarm, Parameter, Severity, StreamMessage, TelemetryFrame } from "./telemetry-types";

export const HISTORY_LENGTH = 60;
export const ALARM_LIMIT = 20;

export interface SatelliteState {
  latest: TelemetryFrame;
  temperatureHistory: number[];
}

export interface StreamState {
  satellites: Record<string, SatelliteState>;
  /** Newest first. */
  alarms: Alarm[];
}

export const initialStreamState: StreamState = { satellites: {}, alarms: [] };

/** Pure reducer: no I/O, so the whole live-state logic is testable without a socket. */
export function reduceStream(state: StreamState, message: StreamMessage): StreamState {
  if (message.type === "alarm") {
    return { ...state, alarms: [message.alarm, ...state.alarms].slice(0, ALARM_LIMIT) };
  }

  const { frame } = message;
  const previous = state.satellites[frame.satelliteId];
  const temperatureHistory = [...(previous?.temperatureHistory ?? []), frame.temperatureC].slice(-HISTORY_LENGTH);

  return {
    ...state,
    satellites: {
      ...state.satellites,
      [frame.satelliteId]: { latest: frame, temperatureHistory },
    },
  };
}

export function satelliteIds(state: StreamState): string[] {
  return Object.keys(state.satellites).sort();
}

/**
 * Severity of each parameter in the latest frame of a satellite.
 * Only alarms that belong to that exact frame count, so an old alarm never colours a new reading.
 */
export function severitiesForFrame(alarms: Alarm[], frame: TelemetryFrame): Partial<Record<Parameter, Severity>> {
  const result: Partial<Record<Parameter, Severity>> = {};
  for (const alarm of alarms) {
    if (alarm.satelliteId === frame.satelliteId && alarm.timestamp === frame.timestamp) {
      result[alarm.parameter] = alarm.severity;
    }
  }
  return result;
}
