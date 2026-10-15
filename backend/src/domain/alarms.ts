import type { Parameter, TelemetryFrame } from "./telemetry.js";

export type Severity = "WARNING" | "CRITICAL";

export interface Alarm {
  satelliteId: string;
  timestamp: string;
  parameter: Parameter;
  severity: Severity;
  value: number;
}

export interface Thresholds {
  warningBelow?: number;
  warningAbove?: number;
  criticalBelow?: number;
  criticalAbove?: number;
}

/**
 * Illustrative limits for a demo. A real mission takes them from the
 * spacecraft's limit database, not from code.
 */
export const THRESHOLDS: Record<Parameter, Thresholds> = {
  busVoltageV: { warningBelow: 27, warningAbove: 32, criticalBelow: 25, criticalAbove: 33 },
  temperatureC: { warningAbove: 45, criticalAbove: 60 },
  pointingErrorDeg: { warningAbove: 0.5, criticalAbove: 2 },
};

/** Returns the most severe limit a value violates, or null when it is nominal. */
export function severityOf(value: number, thresholds: Thresholds): Severity | null {
  const { criticalBelow, criticalAbove, warningBelow, warningAbove } = thresholds;
  if ((criticalBelow !== undefined && value < criticalBelow) || (criticalAbove !== undefined && value > criticalAbove)) {
    return "CRITICAL";
  }
  if ((warningBelow !== undefined && value < warningBelow) || (warningAbove !== undefined && value > warningAbove)) {
    return "WARNING";
  }
  return null;
}

export function evaluateAlarms(frame: TelemetryFrame): Alarm[] {
  const parameters = Object.keys(THRESHOLDS) as Parameter[];
  return parameters.flatMap((parameter) => {
    const value = frame[parameter];
    const severity = severityOf(value, THRESHOLDS[parameter]);
    if (severity === null) return [];
    return [{ satelliteId: frame.satelliteId, timestamp: frame.timestamp, parameter, severity, value }];
  });
}
