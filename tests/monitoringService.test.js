
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/models/Check.js", () => ({
  Check: {
    find: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock("../src/services/checker.js", () => ({
  checkUrl: vi.fn(),
}));

import { Check } from "../src/models/Check.js";
import { checkUrl } from "../src/services/checker.js";
import { runCheck } from "../src/services/monitoringService.js";

function mockPreviousChecks(checks) {
  const query = {
    sort: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(checks),
  };

  Check.find.mockReturnValue(query);
}

describe("runCheck alerts", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.spyOn(console, "warn").mockImplementation(() => {});

    Check.create.mockResolvedValue({ status: "down" });

    checkUrl.mockResolvedValue({
      status: "down",
      ms: 100,
      error: "Request timeout",
    });
  });

  it("does not alert on the first failure", async () => {
    mockPreviousChecks([]);

    await runCheck("https://example.com");

    expect(Check.create).toHaveBeenCalledOnce();
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("does not alert on the second consecutive failure", async () => {
    mockPreviousChecks([{ status: "down" }]);

    await runCheck("https://example.com");

    expect(console.warn).not.toHaveBeenCalled();
  });

  it("alerts on the third consecutive failure", async () => {
    mockPreviousChecks([
      { status: "down" },
      { status: "down" },
    ]);

    await runCheck("https://example.com");

    expect(console.warn).toHaveBeenCalledOnce();
  });

  it("does not repeat the alert on the fourth failure", async () => {
    mockPreviousChecks([
      { status: "down" },
      { status: "down" },
      { status: "down" },
    ]);

    await runCheck("https://example.com");

    expect(console.warn).not.toHaveBeenCalled();
  });

  it("does not alert when the current check is up", async () => {
    mockPreviousChecks([
      { status: "down" },
      { status: "down" },
    ]);

    checkUrl.mockResolvedValue({
      status: "up",
      ms: 100,
      error: null,
    });

    await runCheck("https://example.com");

    expect(console.warn).not.toHaveBeenCalled();
  });
});
