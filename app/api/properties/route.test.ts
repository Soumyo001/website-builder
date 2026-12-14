// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { propertiesResponseSchema } from "@/lib/types/property";
import { GET as getImage } from "./[id]/image/route";
import { GET } from "./route";

function request(query: string) {
  // delay=0 skips the simulated network latency in tests.
  return new NextRequest(`http://localhost/api/properties?delay=0&${query}`);
}

describe("GET /api/properties", () => {
  it("returns filtered, sorted and limited properties", async () => {
    const response = await GET(request("location=lisbon&sort=price-desc&limit=3"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");

    const body = propertiesResponseSchema.parse(await response.json());
    expect(body.total).toBe(5);
    expect(body.items.map((p) => p.price)).toEqual([238, 199, 118]);
    expect(body.items.every((p) => p.location === "Lisbon")).toBe(true);
  });

  it("defaults to 12 results and ignores empty parameters", async () => {
    const body = propertiesResponseSchema.parse(await (await GET(request("location=&sort="))).json());
    expect(body.items).toHaveLength(12);
    expect(body.total).toBe(30);
  });

  it("returns an empty list when nothing matches", async () => {
    const body = propertiesResponseSchema.parse(await (await GET(request("location=Atlantis"))).json());
    expect(body).toEqual({ items: [], total: 0 });
  });

  it.each(["limit=0", "limit=25", "limit=abc", "sort=cheapest"])("rejects an invalid query (%s) with 400", async (query) => {
    const response = await GET(request(query));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/Invalid query/);
  });

  it("can simulate a server error", async () => {
    const response = await GET(request("location=Dhaka&simulate=error"));
    expect(response.status).toBe(500);
    expect((await response.json()).error).toMatch(/unavailable/);
  });
});

describe("GET /api/properties/:id/image", () => {
  it("serves a generated SVG for a known property", async () => {
    const response = await getImage(new Request("http://localhost"), { params: Promise.resolve({ id: "p01" }) });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("image/svg+xml");
    expect(await response.text()).toContain('aria-label="Sea Breeze Villa"');
  });

  it("returns 404 for an unknown property", async () => {
    const response = await getImage(new Request("http://localhost"), { params: Promise.resolve({ id: "zzz" }) });
    expect(response.status).toBe(404);
  });
});