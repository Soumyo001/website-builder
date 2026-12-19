import { describe, expect, it } from "vitest";
import {
  combineSuggestions,
  matchPopularDestinations,
  MAX_SUGGESTIONS,
  normalizeSearchText,
  POPULAR_DESTINATIONS,
} from "./location-suggestions";

const names = (list: { name: string }[]) => list.map((place) => place.name);

describe("normalizeSearchText", () => {
  it("ignores case, accents, punctuation and extra spaces", () => {
    expect(normalizeSearchText("  Cox's   BAZAR ")).toBe("coxs bazar");
    expect(normalizeSearchText("Île-de-France")).toBe("iledefrance");
  });
});

describe("matchPopularDestinations", () => {
  it("returns every popular destination for empty text", () => {
    expect(matchPopularDestinations("  ")).toEqual(POPULAR_DESTINATIONS);
  });

  it("matches the start of any word in the place's full name", () => {
    expect(names(matchPopularDestinations("d"))).toEqual(["Destin", "Dhaka"]);
    expect(names(matchPopularDestinations("DHA"))).toEqual(["Dhaka"]);
    expect(names(matchPopularDestinations("flo"))).toEqual(["Destin", "Miami"]);
    expect(names(matchPopularDestinations("ban"))).toEqual(["Dhaka", "Bangladesh"]);
    expect(names(matchPopularDestinations("new y"))).toEqual(["New York"]);
  });

  it("doesn't match the middle of a word", () => {
    expect(matchPopularDestinations("ami")).toEqual([]);
    expect(matchPopularDestinations("kyoto")).toEqual([]);
  });
});

describe("combineSuggestions", () => {
  const paris = { name: "Paris", label: "Paris, Île-de-France, France", hasListings: false };

  it("puts the TravelAPI's match first", () => {
    expect(names(combineSuggestions([paris], matchPopularDestinations("d")))).toEqual(["Paris", "Destin", "Dhaka"]);
  });

  it("doesn't show the same place twice", () => {
    const dhaka = { name: "dhaka", label: "Dhaka, Dhaka Division, Bangladesh", hasListings: true };
    expect(names(combineSuggestions([dhaka], matchPopularDestinations("dhaka")))).toEqual(["dhaka"]);
  });

  it("shows at most MAX_SUGGESTIONS", () => {
    expect(combineSuggestions([paris], POPULAR_DESTINATIONS)).toHaveLength(MAX_SUGGESTIONS);
  });
});