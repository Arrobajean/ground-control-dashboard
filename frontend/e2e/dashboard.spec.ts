import { expect, test } from "@playwright/test";

const BACKEND = "http://localhost:4000";

test("a frame posted to the backend appears live on the dashboard, with its alarm", async ({ page, request }) => {
  // Unique id per run, so reruns against the same backend do not clash.
  const satelliteId = `E2E-${Date.now()}`;

  await page.goto("/");
  await expect(page.getByText("Live")).toBeVisible();

  const response = await request.post(`${BACKEND}/telemetry`, {
    data: {
      satelliteId,
      timestamp: new Date().toISOString(),
      busVoltageV: 28,
      temperatureC: 70,
      pointingErrorDeg: 0.1,
    },
  });
  expect(response.status()).toBe(202);

  await expect(page.getByRole("heading", { name: satelliteId })).toBeVisible();
  await expect(page.getByRole("list", { name: "Active alarms" })).toContainText(`${satelliteId} · Temperature 70`);
});

test("an invalid frame is rejected with HTTP 400", async ({ request }) => {
  const response = await request.post(`${BACKEND}/telemetry`, {
    data: { satelliteId: "", timestamp: "yesterday" },
  });

  expect(response.status()).toBe(400);
});
