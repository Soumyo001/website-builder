import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLocationSuggestions, locationSuggestionsQueryKey, normalizeLocationQuery } from "./locations-client";

function respond(body: unknown, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("locations client", () => {
  it("normalizes the text, so equal searches share a cache key", () => {
    expect(normalizeLocationQuery("  New   York ")).toBe("new york");
    expect(locationSuggestionsQueryKey("New York")).toEqual(locationSuggestionsQueryKey(" new  york"));
  });

  it("calls /api/locations and returns the suggestions", async () => {
    const suggestion = { name: "Dhaka", label: "Dhaka, Dhaka Division, Bangladesh", hasListings: true };
    const fetchMock = respond({ suggestions: [suggestion] });

    await expect(fetchLocationSuggestions(" Dhaka ")).resolves.toEqual([suggestion]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/locations?q=dhaka");
  });

  it("throws on an error status or an unexpected body", async () => {
    respond({ error: "unavailable" }, 502);
    await expect(fetchLocationSuggestions("dhaka")).rejects.toThrow("status 502");

    respond({ suggestions: [{ name: "" }] });
    await expect(fetchLocationSuggestions("dhaka")).rejects.toThrow("unexpected response");
  });
});