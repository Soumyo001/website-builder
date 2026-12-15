import { describe, expect, it } from "vitest";
import { formatPrice, pluralize } from "./format";

describe("format helpers", () => {
  it("formats nightly prices in whole US dollars", () => {
    expect(formatPrice(145)).toBe("$145");
    expect(formatPrice(1250)).toBe("$1,250");
  });

  it("pluralizes counts", () => {
    expect(pluralize(1, "bed")).toBe("1 bed");
    expect(pluralize(3, "bed")).toBe("3 beds");
    expect(pluralize(2, "property", "properties")).toBe("2 properties");
  });
});