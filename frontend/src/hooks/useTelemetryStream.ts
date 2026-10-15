import { useEffect, useReducer, useState } from "react";
import { initialStreamState, reduceStream } from "../lib/telemetry-state";
import type { StreamMessage } from "../lib/telemetry-types";

export type ConnectionStatus = "connecting" | "live" | "reconnecting";

const MAX_RETRY_DELAY_MS = 10_000;

/**
 * Keeps a WebSocket open to the backend and folds every message into the stream state.
 * Reconnects with exponential backoff; the UI only reads `state` and `status`.
 */
export function useTelemetryStream(url: string) {
  const [state, dispatch] = useReducer(reduceStream, initialStreamState);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");

  useEffect(() => {
    let socket: WebSocket | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;
    let disposed = false;

    const connect = () => {
      socket = new WebSocket(url);

      socket.onopen = () => {
        attempt = 0;
        setStatus("live");
      };

      socket.onmessage = (event: MessageEvent<string>) => {
        try {
          dispatch(JSON.parse(event.data) as StreamMessage);
        } catch {
          // A malformed message is dropped; the next one still updates the screen.
        }
      };

      socket.onclose = () => {
        if (disposed) return;
        setStatus("reconnecting");
        const delay = Math.min(1000 * 2 ** attempt, MAX_RETRY_DELAY_MS);
        attempt += 1;
        retryTimer = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      disposed = true;
      clearTimeout(retryTimer);
      socket?.close();
    };
  }, [url]);

  return { state, status };
}
