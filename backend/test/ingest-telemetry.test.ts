import { describe, expect, it } from "vitest";
import { IngestTelemetry } from "../src/application/ingest-telemetry.js";
import type { StreamMessage, TelemetryBroadcaster, TelemetryStore } from "../src/application/ports.js";
import type { TelemetryFrame } from "../src/domain/telemetry.js";

// Test doubles for the outbound ports: the use case is tested without any framework.
class FakeStore implements TelemetryStore {
  frames: TelemetryFrame[] = [];
  append(frame: TelemetryFrame): void {
    this.frames.push(frame);
  }
  recent(): TelemetryFrame[] {
    return this.frames;
  }
}

class FakeBroadcaster implements TelemetryBroadcaster {
  messages: StreamMessage[] = [];
  publish(message: StreamMessage): void {
    this.messages.push(message);
  }
}

const frame: TelemetryFrame = {
  satelliteId: "SAT-2",
  timestamp: "2026-10-15T12:00:00.000Z",
  busVoltageV: 24,
  temperatureC: 20,
  pointingErrorDeg: 0.2,
};

describe("IngestTelemetry", () => {
  it("stores the frame and publishes it before any alarm", () => {
    const store = new FakeStore();
    const broadcaster = new FakeBroadcaster();

    new IngestTelemetry(store, broadcaster).execute(frame);

    expect(store.frames).toEqual([frame]);
    expect(broadcaster.messages[0]).toEqual({ type: "frame", frame });
    expect(broadcaster.messages[1]).toMatchObject({ type: "alarm", alarm: { parameter: "busVoltageV", severity: "CRITICAL" } });
  });

  it("publishes only the frame when everything is nominal", () => {
    const store = new FakeStore();
    const broadcaster = new FakeBroadcaster();

    const alarms = new IngestTelemetry(store, broadcaster).execute({ ...frame, busVoltageV: 28 });

    expect(alarms).toEqual([]);
    expect(broadcaster.messages).toEqual([{ type: "frame", frame: { ...frame, busVoltageV: 28 } }]);
  });
});
