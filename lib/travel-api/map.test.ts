import { describe, expect, it } from "vitest";
import destin from "@/test/fixtures/travel-api/category-destin.json";
import dhaka from "@/test/fixtures/travel-api/category-dhaka.json";
import { buildImageUrl, toPlaceListings, toProperty } from "./map";

const images = { file: "https://img.test/640x417", token: "https://img.test/jpg/640x417" };

function byId(listings: ReturnType<typeof toPlaceListings>, id: string) {
  return listings?.properties.find((p) => p.id === id);
}

describe("buildImageUrl", () => {
  it.each([
    ["st-lucia-802-us-destin-bc-2478298-0.jpg", "https://img.test/640x417/st-lucia-802-us-destin-bc-2478298-0.jpg"],
    ["PHOTO.JPG", "https://img.test/640x417/PHOTO.JPG"],
    ["AzRT8xsWDLc_MZ-8v6=", "https://img.test/jpg/640x417/AzRT8xsWDLc_MZ-8v6="],
    ["https://cdn.example/full/url.jpg", "https://cdn.example/full/url.jpg"],
  ])("builds the URL for %s", (name, expected) => {
    expect(buildImageUrl(name, images)).toBe(expected);
  });

  it("returns null when there is no image", () => {
    expect(buildImageUrl(undefined, images)).toBeNull();
    expect(buildImageUrl("   ", images)).toBeNull();
  });
});

describe("toPlaceListings", () => {
  it("uses the place's own name and converts every property", () => {
    const listings = toPlaceListings(destin, images);
    expect(listings?.place).toBe("Destin");
    expect(listings?.properties).toHaveLength(12);
  });

  it("maps a property's fields", () => {
    expect(byId(toPlaceListings(destin, images), "BC-2478298")).toEqual({
      id: "BC-2478298",
      title: "St. Lucia 802",
      location: "Destin",
      country: "USA",
      type: "House",
      price: 291.52,
      rating: 10,
      reviewCount: 17,
      image: "https://img.test/640x417/st-lucia-802-us-destin-bc-2478298-0.jpg",
      bedrooms: 2,
      baths: 2,
      guests: 6,
      areaSqFt: 1367,
      stars: 3,
      areas: ["Fort Walton Beach - Destin", "Destin"],
      distance: "1.96 km",
      highlight: null,
      isNew: false,
      amenities: [
        { id: "6", name: "Hot Tub" },
        { id: "10", name: "Parking" },
        { id: "12", name: "Pool" },
        { id: "15", name: "View" },
      ],
      provider: "booking",
      dealUrl: "https://www.booking.com/hotel/us/st-lucia-802.html?aid=affiliate_id",
    });
    expect(byId(toPlaceListings(destin, images), "EP-21978374")).toMatchObject({
      location: "Holiday Isle",
      rating: 9.4,
      highlight: { id: "3", label: "Highly Rated" },
      provider: "expedia",
      image: expect.stringMatching(/^https:\/\/img\.test\/jpg\/640x417\/AzRT8x/),
    });
  });

  it("keeps a property whose rating, reviews, guest count or size are missing", () => {
    expect(byId(toPlaceListings(destin, images), "HA-3213564637")).toMatchObject({
      rating: null,
      reviewCount: null,
      guests: null,
      areaSqFt: null,
      stars: null,
      highlight: null,
      bedrooms: 1,
      provider: "vrbo",
    });
  });

  it("shows a recently listed property as New instead of as a photo badge", () => {
    expect(byId(toPlaceListings(destin, images), "HA-3215128101")).toMatchObject({ isNew: true, highlight: null });
    expect(byId(toPlaceListings(dhaka, images), "HA-3215363555")).toMatchObject({
      isNew: false,
      highlight: { id: "5", label: "Price Dropped" },
    });
  });

  it("names the wider area and the neighbourhood, below country and state", () => {
    const listings = toPlaceListings(dhaka, images);
    expect(byId(listings, "HA-3214317206")?.areas).toEqual(["Dhaka", "Banani"]);
    expect(byId(listings, "HA-3213429296")?.areas).toEqual(["Dhaka"]); // no neighbourhood given
  });

  it("keeps only http(s) deal links and known booking sites", () => {
    const item = (Feed: number, URL: string) => ({ ID: "x", Feed, Property: { PropertyName: "A", Price: 10 }, Partner: { URL } });
    expect(toProperty(item(12, "https://www.vrbo.com/1"), images, null)).toMatchObject({ provider: "vrbo", dealUrl: "https://www.vrbo.com/1" });
    expect(toProperty(item(99, "javascript:alert(1)"), images, null)).toMatchObject({ provider: null, dealUrl: null });
  });

  it("takes the area from the tidy display name, not the raw city", () => {
    const listings = toPlaceListings(dhaka, images);
    expect(listings?.place).toBe("Dhaka");
    expect(byId(listings, "HA-3215363555")?.location).toBe("Mohammadpur"); // City is "DHAKA"
    expect(byId(listings, "HA-3213429296")?.location).toBe("Dhaka"); // City is "ঢাকা"
    expect(byId(listings, "HA-3214317206")).toMatchObject({ location: "Banani", country: "Bangladesh" });
  });

  it("skips items without a name or price, and duplicates", () => {
    const body = {
      GeoInfo: { ShortName: "Test" },
      Result: {
        Items: [
          { ID: "a", Property: { PropertyName: "Ok", Price: 50 } },
          { ID: "b", Property: { PropertyName: "No price" } },
          { ID: "c", Property: { Price: 70 } },
          { ID: "a", Property: { PropertyName: "Duplicate", Price: 60 } },
          "not an object",
        ],
      },
    };
    expect(toPlaceListings(body, images)?.properties.map((p) => p.title)).toEqual(["Ok"]);
  });

  it("treats malformed optional fields as missing", () => {
    const item = {
      ID: "x",
      GeoInfo: { City: "SYLHET" },
      Property: { PropertyName: "Hill View", Price: 40, ReviewScore: "great", Counts: { Bedroom: -1, Occupancy: 0 } },
    };
    expect(toProperty(item, images, "Sylhet")).toMatchObject({
      location: "Sylhet",
      type: "Stay",
      rating: null,
      bedrooms: null,
      baths: null,
      guests: null,
      image: null,
      areas: [],
      amenities: [],
      provider: null,
      dealUrl: null,
      isNew: false,
    });
  });

  it("returns null for a response that isn't a category", () => {
    expect(toPlaceListings(null, images)).toBeNull();
    expect(toPlaceListings("oops", images)).toBeNull();
    expect(toPlaceListings({}, images)).toEqual({ place: null, properties: [] });
  });
});