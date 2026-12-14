import { findPropertyById } from "@/lib/mock/property-repository";
import { renderPropertyImageSvg } from "@/lib/mock/property-image";

/** GET /api/properties/:id/image — generated fallback SVG for a seeded property (used if its photo fails to load). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const property = findPropertyById(id);

  if (!property) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(renderPropertyImageSvg(property), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      // Seed data never changes at runtime, so the browser can cache images for a day.
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
}