import { WebSocket } from "ws";
import type { StreamMessage, TelemetryBroadcaster } from "../application/ports.js";

/** WebSocket adapter: fans every message out to the connected operator screens. */
export class WebSocketBroadcaster implements TelemetryBroadcaster {
  private readonly clients = new Set<WebSocket>();

  addClient(client: WebSocket): void {
    this.clients.add(client);
    client.on("close", () => this.clients.delete(client));
  }

  get clientCount(): number {
    return this.clients.size;
  }

  publish(message: StreamMessage): void {
    const payload = JSON.stringify(message);
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }
}
