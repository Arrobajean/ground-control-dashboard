import Fastify, { type FastifyInstance } from "fastify";
import { WebSocketServer } from "ws";
import { z } from "zod";
import type { IngestTelemetry } from "../application/ingest-telemetry.js";
import type { TelemetryStore } from "../application/ports.js";
import type { WebSocketBroadcaster } from "./ws-broadcaster.js";

const frameSchema = z.object({
  satelliteId: z.string().min(1).max(64),
  timestamp: z.iso.datetime(),
  busVoltageV: z.number(),
  temperatureC: z.number(),
  pointingErrorDeg: z.number().nonnegative(),
});

export interface Adapters {
  ingest: IngestTelemetry;
  store: TelemetryStore;
  broadcaster: WebSocketBroadcaster;
}

/** HTTP (ingestion and queries) and WebSocket (live stream) entry points. */
export function createServer({ ingest, store, broadcaster }: Adapters): FastifyInstance {
  const app = Fastify({ logger: false });

  app.get("/health", async () => ({ status: "ok" }));

  app.post("/telemetry", async (request, reply) => {
    const parsed = frameSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: "invalid_frame",
        issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      });
    }
    const alarms = ingest.execute(parsed.data);
    return reply.code(202).send({ alarms });
  });

  app.get<{ Params: { satelliteId: string }; Querystring: { limit?: string } }>(
    "/telemetry/:satelliteId",
    async (request) => {
      const limit = Math.min(Number(request.query.limit ?? 100) || 100, 500);
      return store.recent(request.params.satelliteId, limit);
    },
  );

  const wss = new WebSocketServer({ server: app.server, path: "/stream" });
  wss.on("connection", (socket) => broadcaster.addClient(socket));
  app.addHook("onClose", async () => new Promise<void>((resolve) => wss.close(() => resolve())));

  return app;
}
