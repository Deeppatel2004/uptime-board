import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  schedule: vi.fn(),
  find: vi.fn(),
  runCheck: vi.fn(),
}));

vi.mock("node-cron", () => ({
  default: {
    schedule: mocks.schedule,
  },
}));

vi.mock("../src/models/Monitor.js", () => ({
  Monitor: {
    find: mocks.find,
  },
}));

vi.mock("../src/services/monitoringService.js", () => ({
  runCheck: mocks.runCheck,
}));

import { startMonitoringScheduler } from "../src/services/scheduler.js";

describe("Monitoring scheduler", () => {
  let scheduledTask;

  beforeEach(() => {
    vi.clearAllMocks();

    scheduledTask = null;

    mocks.schedule.mockImplementation((expression, callback) => {
      scheduledTask = callback;
    });

    mocks.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([
        { url: "https://example.com" },
        { url: "https://google.com" },
      ]),
    });

    mocks.runCheck.mockResolvedValue({ status: "up" });
  });

  it("schedules checks every five minutes", () => {
    startMonitoringScheduler();

    expect(mocks.schedule).toHaveBeenCalledWith(
      "*/5 * * * *",
      expect.any(Function),
    );
  });

  it("checks every active website", async () => {
    startMonitoringScheduler();

    await scheduledTask();

    expect(mocks.find).toHaveBeenCalledWith({ isActive: true });

    expect(mocks.runCheck).toHaveBeenCalledTimes(2);
    expect(mocks.runCheck).toHaveBeenNthCalledWith(
      1,
      "https://example.com",
    );
    expect(mocks.runCheck).toHaveBeenNthCalledWith(
      2,
      "https://google.com",
    );
  });

  it("continues checking other websites when one check fails", async () => {
    mocks.runCheck
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({ status: "up" });

    startMonitoringScheduler();

    await scheduledTask();

    expect(mocks.runCheck).toHaveBeenCalledTimes(2);
  });
});