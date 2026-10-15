import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { createServer } from "../src/adapters/http-server.js";
import { MemoryTelemetryStore } from "../src/adapters/memory-store.js";
import { WebSocketBroadcaster } from "../src/adapters/ws-broadcaster.js";
import { IngestTelemetry } from "../src/application/ingest-telemetry.js";

const validFrame = {
  satelliteId: "SAT-3",
  timestamp: "2026-10-15T12:00:00.000Z",
  busVoltageV: 28,
  temperatureC: 70,
  pointingErrorDeg: 0.1,
};

describe("HTTP and WebSocket adapters (integration)", () => {
  let app: FastifyInstance;
  let broadcaster: WebSocketBroadcaster;

  beforeEach(() => {
    const store = new MemoryTelemetryStore();
    broadcaster = new WebSocketBroadcaster();
    app = createServer({ ingest: new IngestTelemetry(store, broadcaster), store, broadcaster });
  });

  afterEach(async () => {
    await app.close();
  });

  it("accepts a valid frame and returns the alarms it raised", async () => {
    const response = await app.inject({ method: "POST", url: "/telemetry", payload: validFrame });

    expect(response.statusCode).toBe(202);
    expect(response.json().alarms).toEqual([
      { satelliteId: "SAT-3", timestamp: validFrame.timestamp, parameter: "temperatureC", severity: "CRITICAL", value: 70 },
    ]);
  });

  it("rejects a malformed frame with the offending fields", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/telemetry",
      payload: { ...validFrame, timestamp: "not-a-date", pointingErrorDeg: -1 },
    });

    expect(response.statusCode).toBe(400);
    const paths = response.json().issues.map((issue: { path: string }) => issue.path);
    expect(paths).toEqual(expect.arrayContaining(["timestamp", "pointingErrorDeg"]));
  });

  it("returns the stored history of a satellite", async () => {
    await app.inject({ method: "POST", url: "/telemetry", payload: validFrame });

    const response = await app.inject({ method: "GET", url: "/telemetry/SAT-3?limit=10" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([validFrame]);
  });

  it("pushes accepted frames to connected WebSocket clients", async () => {
    const address = await app.listen({ port: 0, host: "127.0.0.1" });
    const client = new WebSocket(`${address.replace("http", "ws")}/stream`);
    await new Promise<void>((resolve, reject) => {
      client.once("open", () => resolve());
      client.once("error", reject);
    });

    const received = new Promise<unknown>((resolve) => client.once("message", (data) => resolve(JSON.parse(String(data)))));
    await fetch(`${address}/telemetry`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(validFrame),
    });

    expect(await received).toEqual({ type: "frame", frame: validFrame });
    client.close();
  });
});
