import { describe, it, expect } from "vitest";
import { Monitor } from "../src/models/Monitor.js";

describe("Monitor model", () => {
  it("requires a URL", () => {
    const urlField = Monitor.schema.path("url");

    expect(urlField.isRequired).toBe(true);
  });

  it("sets monitoring as active by default", () => {
    const monitor = new Monitor({
      url: "https://example.com",
    });

    expect(monitor.isActive).toBe(true);
  });

  it("creates a unique index for URLs", () => {
    const indexes = Monitor.schema.indexes();

    const uniqueUrlIndex = indexes.find(
      ([fields, options]) =>
        fields.url === 1 && options.unique === true,
    );

    expect(uniqueUrlIndex).toBeDefined();
  });
});