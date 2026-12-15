import { vi } from "vitest";
import { fakePropertiesResponse } from "./fixtures/places";

export { TEST_IMAGE_BASES, TEST_PLACES } from "./fixtures/places";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/**
 * Replaces fetch so /api/properties answers instantly from the fixtures: "destin" and "dhaka"
 * are known places; anything else is "not found".
 * `failures` = how many requests fail (with a 500) before requests start succeeding.
 */
export function mockPropertiesApi({ failures = 0 }: { failures?: number } = {}) {
  let remainingFailures = failures;
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    if (remainingFailures > 0) {
      remainingFailures -= 1;
      return json({ error: "The property service is unavailable (simulated)." }, 500);
    }
    return json(fakePropertiesResponse(new URL(String(input), "http://localhost").searchParams));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}