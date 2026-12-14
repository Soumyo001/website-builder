import { describe, expect, it } from "vitest";
import { isSafeHref, isSafeImageSrc } from "./safe-url";

describe("isSafeHref", () => {
  it.each(["", "#", "#stays", "/about", "https://example.com", "http://x.y", "mailto:a@b.c", "tel:+880"])(
    "accepts %s",
    (value) => expect(isSafeHref(value)).toBe(true),
  );

  it.each(["javascript:alert(1)", "JavaScript:alert(1)", "data:text/html,x", "//evil.com", "ftp://x"])(
    "rejects %s",
    (value) => expect(isSafeHref(value)).toBe(false),
  );
});

describe("isSafeImageSrc", () => {
  it("accepts empty, app paths and http(s) URLs only", () => {
    expect(isSafeImageSrc("")).toBe(true);
    expect(isSafeImageSrc("/images/hero-default.svg")).toBe(true);
    expect(isSafeImageSrc("https://cdn.example.com/a.jpg")).toBe(true);
    expect(isSafeImageSrc("javascript:alert(1)")).toBe(false);
    expect(isSafeImageSrc("mailto:a@b.c")).toBe(false);
  });
});