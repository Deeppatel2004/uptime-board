
import { describe, it, expect, vi, afterEach } from "vitest";
import { checkUrl } from "../src/services/checker.js";

describe("checkUrl", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns a timeout error when the request takes too long", async () => {
    const fetchMock = vi.fn((url, options) =>
      new Promise((resolve, reject) => {
        options.signal.addEventListener(
          "abort",
          () => reject(new DOMException("Request aborted", "AbortError")),
          { once: true },
        );

        setTimeout(() => resolve({ status: 200 }), 1000);
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    const result = await checkUrl("https://example.com", 50);

    expect(result.status).toBe("down");
    expect(result.ms).toBeGreaterThanOrEqual(0);
    expect(result.error).toMatch(/timeout/i);
  });

  it("returns up for HTTP 200", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ status: 200 }));

    const result = await checkUrl("https://example.com");

    expect(result.status).toBe("up");
    expect(result.error).toBeNull();
  });

  it("returns down for HTTP 500", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ status: 500 }));

    const result = await checkUrl("https://example.com");

    expect(result.status).toBe("down");
    expect(result.error).toBeNull();
  });

  it("follows redirects", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 200 });
    vi.stubGlobal("fetch", fetchMock);

    const result = await checkUrl("https://example.com");

    expect(result.status).toBe("up");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.com",
      expect.objectContaining({ redirect: "follow" }),
    );
  });

  it("returns down for network or DNS errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("fetch failed")),
    );

    const result = await checkUrl("https://invalid.example");

    expect(result.status).toBe("down");
    expect(result.error).toBe("fetch failed");
  });
});

it("rejects invalid URLs without calling fetch", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);

  const result = await checkUrl("not-a-valid-url");

  expect(result.status).toBe("down");
  expect(result.error).toBeTruthy();
  expect(fetchMock).not.toHaveBeenCalled();
});
