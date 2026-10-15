import type { ConnectionStatus } from "../hooks/useTelemetryStream";

const LABELS: Record<ConnectionStatus, string> = {
  connecting: "Connecting…",
  live: "Live",
  reconnecting: "Reconnecting…",
};

/** Presentational: tells the operator whether the screen is receiving data right now. */
export function ConnectionBadge({ status }: { status: ConnectionStatus }) {
  return <span className={`badge badge--${status}`}>{LABELS[status]}</span>;
}
