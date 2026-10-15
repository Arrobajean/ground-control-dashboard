import type { Alarm } from "../domain/alarms.js";
import type { TelemetryFrame } from "../domain/telemetry.js";

/** Outbound port: where accepted telemetry is kept. Adapters decide how (memory, database, ...). */
export interface TelemetryStore {
  append(frame: TelemetryFrame): void;
  recent(satelliteId: string, limit: number): TelemetryFrame[];
}

export type StreamMessage = { type: "frame"; frame: TelemetryFrame } | { type: "alarm"; alarm: Alarm };

/** Outbound port: how live updates reach operators' screens. */
export interface TelemetryBroadcaster {
  publish(message: StreamMessage): void;
}
