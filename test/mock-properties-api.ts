import { vi } from "vitest";
import { queryProperties } from "@/lib/mock/property-repository";
import { propertySortSchema } from "@/lib/types/property";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/**
 * Replaces fetch so /api/properties is answered by the real mock-backend logic, instantly.
 * `failures` = how many requests fail (with a 500) before requests start succeeding.
 */
export function mockPropertiesApi({ failures = 0 }: { failures?: number } = {}) {
  let remainingFailures = failures;
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input), "http://localhost");
    if (remainingFailures > 0) {
      remainingFailures -= 1;
      return json({ error: "The property service is unavailable (simulated)." }, 500);
    }
    const sort = propertySortSchema.safeParse(url.searchParams.get("sort"));
    return json(
      queryProperties({
        location: url.searchParams.get("location") ?? "",
        sort: sort.success ? sort.data : null,
        limit: Number(url.searchParams.get("limit") ?? 12),
      }),
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}