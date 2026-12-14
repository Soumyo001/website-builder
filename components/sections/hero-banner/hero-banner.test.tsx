import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { HeroBannerSection } from "./hero-banner-section";
import { createDefaultHeroBannerSettings, heroBannerSettingsSchema } from "./schema";

describe("HeroBannerSection", () => {
  const section = {
    ...createSection("hero-banner"),
    settings: {
      heading: "Stay by the sea",
      subheading: "Beach houses in Cox's Bazar",
      backgroundImage: "/images/hero-coast.svg",
      ctaLabel: "Browse",
      ctaHref: "/stays",
    },
  };

  it("renders heading, subheading, background image and CTA", () => {
    const { container } = render(<HeroBannerSection section={section} mode="preview" />);
    expect(screen.getByRole("heading", { level: 1, name: "Stay by the sea" })).toBeInTheDocument();
    expect(screen.getByText("Beach houses in Cox's Bazar")).toBeInTheDocument();
    expect(container.querySelector("img")).toHaveAttribute("src", "/images/hero-coast.svg");
    expect(screen.getByRole("link", { name: "Browse" })).toHaveAttribute("href", "/stays");
  });

  it("does not render a navigable link inside the editor", () => {
    render(<HeroBannerSection section={section} mode="editor" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Browse")).toBeInTheDocument();
  });

  it("omits the image when no background is set", () => {
    const { container } = render(
      <HeroBannerSection section={{ ...section, settings: { ...section.settings, backgroundImage: "" } }} mode="preview" />,
    );
    expect(container.querySelector("img")).toBeNull();
  });
});

describe("hero banner settings schema", () => {
  const valid = createDefaultHeroBannerSettings();

  it("accepts the defaults", () => {
    expect(heroBannerSettingsSchema.safeParse(valid).success).toBe(true);
  });

  it("requires a heading and a button label", () => {
    expect(heroBannerSettingsSchema.safeParse({ ...valid, heading: "  " }).success).toBe(false);
    expect(heroBannerSettingsSchema.safeParse({ ...valid, ctaLabel: "" }).success).toBe(false);
  });

  it("rejects unsafe links and image sources", () => {
    expect(heroBannerSettingsSchema.safeParse({ ...valid, ctaHref: "javascript:alert(1)" }).success).toBe(false);
    expect(heroBannerSettingsSchema.safeParse({ ...valid, backgroundImage: "javascript:x" }).success).toBe(false);
  });
});