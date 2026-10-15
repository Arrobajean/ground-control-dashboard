import { evaluateAlarms, type Alarm } from "../domain/alarms.js";
import type { TelemetryFrame } from "../domain/telemetry.js";
import type { TelemetryBroadcaster, TelemetryStore } from "./ports.js";

/** Use case: accept a frame, keep it, raise alarms and push everything to operators. */
export class IngestTelemetry {
  constructor(
    private readonly store: TelemetryStore,
    private readonly broadcaster: TelemetryBroadcaster,
  ) {}

  execute(frame: TelemetryFrame): Alarm[] {
    this.store.append(frame);
    this.broadcaster.publish({ type: "frame", frame });

    const alarms = evaluateAlarms(frame);
    for (const alarm of alarms) {
      this.broadcaster.publish({ type: "alarm", alarm });
    }
    return alarms;
  }
}
