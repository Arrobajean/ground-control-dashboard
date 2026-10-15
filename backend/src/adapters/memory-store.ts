import type { TelemetryFrame } from "../domain/telemetry.js";
import type { TelemetryStore } from "../application/ports.js";

/** In-memory adapter: keeps the last `capacity` frames per satellite. */
export class MemoryTelemetryStore implements TelemetryStore {
  private readonly framesBySatellite = new Map<string, TelemetryFrame[]>();

  constructor(private readonly capacity = 500) {}

  append(frame: TelemetryFrame): void {
    const frames = this.framesBySatellite.get(frame.satelliteId) ?? [];
    frames.push(frame);
    if (frames.length > this.capacity) {
      frames.splice(0, frames.length - this.capacity);
    }
    this.framesBySatellite.set(frame.satelliteId, frames);
  }

  recent(satelliteId: string, limit: number): TelemetryFrame[] {
    return (this.framesBySatellite.get(satelliteId) ?? []).slice(-limit);
  }
}
