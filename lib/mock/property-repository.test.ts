import { describe, expect, it } from "vitest";
import { propertySchema } from "@/lib/types/property";
import { PROPERTIES } from "./properties.seed";
import { findPropertyById, listLocations, normalizeText, queryProperties } from "./property-repository";

describe("seed data", () => {
  it("has 30 valid properties with unique ids and every required field", () => {
    expect(PROPERTIES).toHaveLength(30);
    expect(new Set(PROPERTIES.map((p) => p.id)).size).toBe(30);
    for (const property of PROPERTIES) {
      expect(propertySchema.safeParse(property).success, property.id).toBe(true);
    }
  });

  it("gives every property its own Unsplash photo URL", () => {
    const images = PROPERTIES.map((p) => p.image);
    expect(new Set(images).size).toBe(30);
    for (const image of images) {
      expect(image).toMatch(/^https:\/\/images\.unsplash\.com\/photo-[\w-]+\?auto=format&fit=crop&w=800&q=75$/);
    }
  });

  it("covers six locations", () => {
    expect(listLocations()).toEqual(["Bali", "Cox's Bazar", "Dhaka", "Kyoto", "Lisbon", "Sylhet"]);
  });
});

describe("normalizeText", () => {
  it("ignores case, accents and punctuation", () => {
    expect(normalizeText("  Cox's   Bazar ")).toBe("coxs bazar");
    expect(normalizeText("Belém")).toBe("belem");
  });
});

describe("queryProperties", () => {
  it("filters by location: case-insensitive, partial and apostrophe-tolerant", () => {
    for (const location of ["Dhaka", "dhaka", "DHA", "coxs bazar", "Cox's", "cox"]) {
      const { items } = queryProperties({ location, sort: null, limit: 24 });
      expect(items.length, location).toBe(5);
    }
  });

  it("matches the country too", () => {
    expect(queryProperties({ location: "Bangladesh", sort: null, limit: 24 }).total).toBe(15);
    expect(queryProperties({ location: "japan", sort: null, limit: 24 }).items.every((p) => p.location === "Kyoto")).toBe(true);
  });

  it("returns everything for an empty location and nothing for an unknown one", () => {
    expect(queryProperties({ location: "", sort: null, limit: 24 }).total).toBe(30);
    expect(queryProperties({ location: "Atlantis", sort: null, limit: 24 })).toEqual({ items: [], total: 0 });
  });

  it("sorts by price low→high, high→low and by rating", () => {
    const asc = queryProperties({ location: "", sort: "price-asc", limit: 24 }).items.map((p) => p.price);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));

    const desc = queryProperties({ location: "", sort: "price-desc", limit: 24 }).items.map((p) => p.price);
    expect(desc).toEqual([...desc].sort((a, b) => b - a));

    const rating = queryProperties({ location: "", sort: "rating-desc", limit: 24 }).items.map((p) => p.rating);
    expect(rating).toEqual([...rating].sort((a, b) => b - a));
  });

  it("keeps the seed order when no sort is chosen", () => {
    const ids = queryProperties({ location: "Kyoto", sort: null, limit: 24 }).items.map((p) => p.id);
    expect(ids).toEqual(["p26", "p27", "p28", "p29", "p30"]);
  });

  it("limits results but reports the total number of matches", () => {
    const result = queryProperties({ location: "Bangladesh", sort: "price-asc", limit: 4 });
    expect(result.items).toHaveLength(4);
    expect(result.total).toBe(15);
    expect(result.items[0]?.price).toBe(38); // cheapest in Bangladesh
  });

  it("clamps the limit to 1–24", () => {
    expect(queryProperties({ location: "", sort: null, limit: 99 }).items).toHaveLength(24);
    expect(queryProperties({ location: "", sort: null, limit: 0 }).items).toHaveLength(1);
  });

  it("finds a property by id", () => {
    expect(findPropertyById("p16")?.title).toBe("Ubud Jungle Villa");
    expect(findPropertyById("nope")).toBeUndefined();
  });
});