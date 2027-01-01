
import express from "express";
import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

const mocks = vi.hoisted(() => ({
  find: vi.fn(),
}));

vi.mock("../src/models/Check.js", () => ({
  Check: {
    find: mocks.find,
  },
}));

vi.mock("../src/models/Monitor.js", () => ({
  Monitor: {},
}));

vi.mock("../src/services/monitoringService.js", () => ({
  runCheck: vi.fn(),
}));

import monitoringRoutes from "../src/routes/monitoringRoutes.js";

const app = express();

app.use(express.json());
app.use("/api/monitoring", monitoringRoutes);

describe("GET /api/monitoring/:url", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null uptimePercent when there are no checks", async () => {
    mocks.find.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue([]),
        }),
      }),
    });

    const response = await request(app)
      .get("/api/monitoring/https%3A%2F%2Fexample.com");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      url: "https://example.com",
      totalChecks: 0,
      uptimePercent: null,
      checks: [],
    });
  });
});
