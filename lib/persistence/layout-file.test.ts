import { describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { exportFileName, MAX_IMPORT_BYTES, parseLayoutFile, readLayoutFile, serializeLayout } from "./layout-file";

describe("layout files", () => {
  it("names the file after the local date", () => {
    expect(exportFileName(new Date(2026, 11, 7))).toBe("website-builder-page-2026-12-07.json");
  });

  it("round-trips a page: type, id, settings, order and visibility", () => {
    const hero = createSection("hero-banner");
    const tiles = { ...createSection("property-tiles"), hidden: true };

    const result = parseLayoutFile(serializeLayout([tiles, hero]));

    expect(result).toEqual({ ok: true, sections: [tiles, hero], skipped: 0 });
  });

  it("writes the same format as the saved page, readable by people", () => {
    const text = serializeLayout([], new Date("2026-12-17T05:00:00.000Z"));
    expect(JSON.parse(text)).toEqual({ version: 1, savedAt: "2026-12-17T05:00:00.000Z", sections: [] });
    expect(text).toContain('\n  "version": 1'); // indented
  });

  it("imports the valid sections and counts the ones it skipped", () => {
    const valid = createSection("search-bar");
    const text = JSON.stringify({
      version: 1,
      savedAt: "x",
      sections: [valid, { id: "y", type: "not-a-section", hidden: false, settings: {} }, valid],
    });

    expect(parseLayoutFile(text)).toEqual({ ok: true, sections: [valid], skipped: 2 });
  });

  it.each([
    ["{oops", "That file isn't valid JSON."],
    ['{"hello": "world"}', "That file isn't a Website Builder page."],
    ["[1, 2, 3]", "That file isn't a Website Builder page."],
    ['{"version": 2, "savedAt": "x", "sections": []}', "That page was made with a different version of the Website Builder."],
    [
      '{"version": 1, "savedAt": "x", "sections": [{"id": "a", "type": "nope", "hidden": false, "settings": {}}]}',
      "None of the sections in that file could be read.",
    ],
  ])("rejects %s", (text, error) => {
    expect(parseLayoutFile(text)).toEqual({ ok: false, error });
  });

  it("accepts an exported empty page", () => {
    expect(parseLayoutFile(serializeLayout([]))).toEqual({ ok: true, sections: [], skipped: 0 });
  });

  it("refuses files that are far too large without reading them", async () => {
    const big = new File(["x".repeat(MAX_IMPORT_BYTES + 1)], "huge.json", { type: "application/json" });
    await expect(readLayoutFile(big)).resolves.toEqual({ ok: false, error: "That file is too large to be a page layout." });

    const ok = new File([serializeLayout([])], "page.json", { type: "application/json" });
    await expect(readLayoutFile(ok)).resolves.toMatchObject({ ok: true });
  });
});