
import { describe, it, expect } from "vitest";
import { Check } from "../src/models/Check.js";

describe("Check model", () => {
  it("expires check records after 30 days", () => {
    const indexes = Check.schema.indexes();

    const ttlIndex = indexes.find(
      ([fields, options]) =>
        fields.createdAt === 1 &&
        options.expireAfterSeconds === 30 * 24 * 60 * 60,
    );

    expect(ttlIndex).toBeDefined();
  });
});
