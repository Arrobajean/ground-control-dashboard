import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AlarmList } from "./AlarmList";
import type { Alarm } from "../lib/telemetry-types";

const alarms: Alarm[] = [
  { satelliteId: "SAT-1", timestamp: "2026-10-15T12:00:00.000Z", parameter: "temperatureC", severity: "CRITICAL", value: 70 },
  { satelliteId: "SAT-2", timestamp: "2026-10-15T12:00:01.000Z", parameter: "busVoltageV", severity: "WARNING", value: 26.5 },
];

describe("AlarmList", () => {
  it("shows an empty state when there are no alarms", () => {
    render(<AlarmList alarms={[]} />);

    expect(screen.getByText("No active alarms.")).toBeInTheDocument();
  });

  it("lists each alarm with its severity, satellite, parameter and value", () => {
    render(<AlarmList alarms={alarms} />);

    const list = screen.getByRole("list", { name: "Active alarms" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("CRITICAL");
    expect(items[0]).toHaveTextContent("SAT-1 · Temperature 70");
    expect(items[1]).toHaveTextContent("WARNING");
    expect(items[1]).toHaveTextContent("SAT-2 · Bus voltage 26.5");
  });
});
