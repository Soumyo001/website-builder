import { describe, expect, it } from "vitest";
import { formatPrice, pluralize, ratingLabel } from "./format";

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


  it.each([
    [10, "Exceptional"],
    [9, "Exceptional"],
    [8.8, "Fabulous"],
    [8.3, "Excellent"],
    [7.2, "Very Good"],
    [7, "Very Good"],
    [6.5, "Good"],
    [3, "Average"],
    [2, "Average"],
  ])("labels a review score of %s as %s", (score, label) => {
    expect(ratingLabel(score)).toBe(label);
  });
});