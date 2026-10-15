import { IngestTelemetry } from "./application/ingest-telemetry.js";
import { MemoryTelemetryStore } from "./adapters/memory-store.js";
import { createServer } from "./adapters/http-server.js";
import { WebSocketBroadcaster } from "./adapters/ws-broadcaster.js";

// Composition root: the only place that knows which adapters are used.
const store = new MemoryTelemetryStore();
const broadcaster = new WebSocketBroadcaster();
const ingest = new IngestTelemetry(store, broadcaster);
const app = createServer({ ingest, store, broadcaster });

const port = Number(process.env.PORT ?? 4000);
await app.listen({ port, host: "0.0.0.0" });
console.log(`ground-control backend listening on :${port} (stream at /stream)`);
