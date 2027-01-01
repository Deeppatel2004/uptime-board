
import {
  describe,
  it,
  expect,
  vi,
  afterEach,
  beforeEach,
} from "vitest";

const mocks = vi.hoisted(() => ({
  lookup: vi.fn(),
}));

vi.mock("node:dns/promises", () => ({
  lookup: mocks.lookup,
}));

vi.mock("undici", async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    fetch: (...args) => globalThis.fetch(...args),
  };
});

import { checkUrl } from "../src/services/checker.js";

describe("checkUrl", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.lookup.mockResolvedValue([
      { address: "93.184.216.34", family: 4 },
    ]);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns a timeout error when the request takes too long", async () => {
    const fetchMock = vi.fn((url, options) =>
      new Promise((resolve, reject) => {
        options.signal.addEventListener(
          "abort",
          () => reject(
            new DOMException("Request aborted", "AbortError"),
          ),
          { once: true },
        );
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    const result = await checkUrl("https://example.com", 50);

    expect(result.status).toBe("down");
    expect(result.error).toMatch(/timeout/i);
  });

  it("returns up for HTTP 200", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 200,
        headers: { get: () => null },
        body: null,
      }),
    );

    const result = await checkUrl("https://example.com");

    expect(result.status).toBe("up");
    expect(result.error).toBeNull();
  });

  it("returns down for HTTP 500", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 500,
        headers: { get: () => null },
        body: null,
      }),
    );

    const result = await checkUrl("https://example.com");

    expect(result.status).toBe("down");
    expect(result.error).toBeNull();
  });

  it("uses manual redirects", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      headers: { get: () => null },
      body: null,
    });

    vi.stubGlobal("fetch", fetchMock);

    const result = await checkUrl("https://example.com");

    expect(result.status).toBe("up");

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(URL),
      expect.objectContaining({
        redirect: "manual",
      }),
    );
  });

  it("rejects redirects to private IP addresses", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 302,
      headers: {
        get: () => "http://127.0.0.1",
      },
      body: null,
    });

    vi.stubGlobal("fetch", fetchMock);

    const result = await checkUrl("https://example.com");

    expect(result.status).toBe("down");
    expect(result.error).toMatch(/private|non-public/i);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects private IP addresses without making a request", async () => {
    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const result = await checkUrl("http://127.0.0.1");

    expect(result.status).toBe("down");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects hostnames resolving to private IP addresses", async () => {
    mocks.lookup.mockResolvedValue([
      { address: "93.184.216.34", family: 4 },
      { address: "10.0.0.1", family: 4 },
    ]);

    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const result = await checkUrl("https://mixed.example");

    expect(result.status).toBe("down");
    expect(result.error).toMatch(/private|non-public/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns down for network errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("fetch failed")),
    );

    const result = await checkUrl("https://example.com");

    expect(result.status).toBe("down");
    expect(result.error).toBe("fetch failed");
  });

  it("rejects invalid URLs without calling fetch", async () => {
    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const result = await checkUrl("not-a-valid-url");

    expect(result.status).toBe("down");
    expect(result.error).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
