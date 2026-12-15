import { act, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import type { RenderMode } from "@/lib/registry/types";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import { mockPropertiesApi } from "@/test/mock-properties-api";
import { renderWithProviders } from "@/test/render";
import { PropertyTilesSection } from "./property-tiles-section";
import { createDefaultPropertyTilesSettings, type PropertyTilesSettings } from "./schema";

function renderTiles(settings: Partial<PropertyTilesSettings>, mode: RenderMode = "preview") {
  const section = {
    ...createSection("property-tiles"),
    settings: { ...createDefaultPropertyTilesSettings(), location: "Dhaka", ...settings },
  };
  // The section also lives in the store, as it would in the editor (Edit preferences looks it up there).
  useEditorStore.getState().loadLayout([section], null);
  return { section, ...renderWithProviders(<PropertyTilesSection section={section} mode={mode} />) };
}

async function cards() {
  return screen.findAllByRole("article");
}

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PropertyTilesSection — data", () => {
  it("shows a loading state, then the matching properties", async () => {
    mockPropertiesApi();
    renderTiles({ location: "Dhaka" });

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(await cards()).toHaveLength(5);
    expect(screen.getByText("Showing 5 of 5 stays")).toBeInTheDocument();
  });

  it("never renders more than Total Tiles, and reports how many matched", async () => {
    mockPropertiesApi();
    renderTiles({ location: "Bangladesh", totalTiles: 4 });

    expect(await cards()).toHaveLength(4);
    expect(screen.getByText("Showing 4 of 15 stays")).toBeInTheDocument();
  });

  it("asks the backend for the section's location, sort and limit", async () => {
    const fetchMock = mockPropertiesApi();
    renderTiles({ location: "Bali", sort: "price-asc", totalTiles: 3 });
    await cards();

    expect(fetchMock).toHaveBeenCalledWith("/api/properties?location=Bali&sort=price-asc&limit=3", expect.anything());
    const prices = screen.getAllByText(/^\$\d+$/).map((el) => Number(el.textContent?.slice(1)));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it("shows each property's title, location, price, rating, image, bedrooms and guests", async () => {
    mockPropertiesApi();
    renderTiles({ location: "Kyoto", totalTiles: 1 });
    const [card] = await cards();

    expect(within(card!).getByRole("heading", { name: "Gion Machiya House" })).toBeInTheDocument();
    expect(card).toHaveTextContent("Kyoto, Japan");
    expect(card).toHaveTextContent("$172 / night");
    expect(card).toHaveTextContent("Rated 4.9 out of 5 from 344 reviews");
    expect(card).toHaveTextContent("2 bedrooms");
    expect(card).toHaveTextContent("5 guests");
    expect(within(card!).getByRole("img", { name: "Gion Machiya House" })).toHaveAttribute(
      "src",
      expect.stringContaining("images.unsplash.com"),
    );
  });

  it("uses the backend's spelling of the location in the heading", async () => {
    mockPropertiesApi();
    renderTiles({ location: "coxs" });

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Stays in Coxs");
    await cards();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Stays in Cox's Bazar");
  });

  it("capitalizes a typed location that spans several places", async () => {
    mockPropertiesApi();
    renderTiles({ location: "bangladesh" });
    await cards();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Stays in Bangladesh");
  });

  it("falls back to the generated image when a photo fails to load", async () => {
    mockPropertiesApi();
    renderTiles({ location: "Kyoto", totalTiles: 1 });
    const image = within((await cards())[0]!).getByRole("img");

    fireEvent.error(image);

    expect(image).toHaveAttribute("src", "/api/properties/p26/image");
  });
});

describe("PropertyTilesSection — empty and error states", () => {
  it("shows an empty state when nothing matches", async () => {
    mockPropertiesApi();
    renderTiles({ location: "atlantis" });

    expect(await screen.findByText("No properties found in Atlantis")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit preferences" })).not.toBeInTheDocument(); // visitors can't edit
  });

  it("offers Edit preferences on the empty state in the editor", async () => {
    mockPropertiesApi();
    const user = userEvent.setup();
    const { section } = renderTiles({ location: "atlantis" }, "editor");

    await user.click(await screen.findByRole("button", { name: "Edit preferences" }));
    expect(useEditorStore.getState().settingsSectionId).toBe(section.id);
  });

  it("shows the error and recovers with Try again", async () => {
    mockPropertiesApi({ failures: 1 });
    const user = userEvent.setup();
    renderTiles({ location: "Dhaka" });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Couldn't load properties");
    expect(alert).toHaveTextContent("The property service is unavailable (simulated).");

    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await cards()).toHaveLength(5);
  });
});

describe("PropertyTilesSection — views", () => {
  it("Row View: a grid whose columns come from Tiles Per Row", async () => {
    mockPropertiesApi();
    const { container } = renderTiles({ viewType: "row", tilesPerRow: 3 });
    expect(await cards()).toHaveLength(5);

    const grid = container.querySelector<HTMLElement>('[data-view="row"]')!;
    expect(grid.tagName).toBe("UL");
    expect(within(grid).getAllByRole("article")).toHaveLength(5);
    expect(grid.style.getPropertyValue("--cols-xl")).toBe("3");
    expect(grid.style.getPropertyValue("--cols-lg")).toBe("3");
    expect(grid.style.getPropertyValue("--cols-md")).toBe("2");
  });

  it("List View: stacked rows with the image beside the details", async () => {
    mockPropertiesApi();
    renderTiles({ viewType: "list" });
    const [first] = await cards();

    expect(first!.closest("ul")).toHaveAttribute("data-view", "list");
    expect(first!.className).toMatch(/\bflex\b/);
    expect(first!.className).not.toMatch(/flex-col/); // horizontal: image | details
    expect(first!.firstElementChild?.querySelector("img")).not.toBeNull();
  });

  it("Slider View: a carousel whose previous / next buttons scroll by one page", async () => {
    mockPropertiesApi();
    const user = userEvent.setup();
    renderTiles({ viewType: "slider", tilesPerRow: 2 });
    await cards();

    const carousel = screen.getByRole("region", { name: "Properties" });
    expect(carousel).toHaveAttribute("aria-roledescription", "carousel");
    expect(within(carousel).getAllByRole("group")[0]).toHaveAttribute("aria-label", "1 of 5");

    const track = within(carousel).getByRole("list", { name: /Property slides/ });
    const scrollBy = vi.fn();
    Object.assign(track, { scrollBy });
    Object.defineProperty(track, "clientWidth", { configurable: true, value: 600 });
    Object.defineProperty(track, "scrollWidth", { configurable: true, value: 1500 });

    const previous = within(carousel).getByRole("button", { name: "Previous properties" });
    const next = within(carousel).getByRole("button", { name: "Next properties" });
    expect(previous).toBeDisabled(); // at the start

    await user.click(next);
    expect(scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ left: 600 }));

    // Simulate having scrolled to the end.
    Object.defineProperty(track, "scrollLeft", { configurable: true, value: 900 });
    act(() => {
      fireEvent.scroll(track);
    });
    expect(next).toBeDisabled();
    expect(previous).toBeEnabled();

    await user.click(previous);
    expect(scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ left: -600 }));
  });
});

describe("PropertyTilesSection — editor vs preview", () => {
  it("shows the applied preferences only in the editor", async () => {
    mockPropertiesApi();
    const { unmount } = renderTiles({ sort: "rating-desc" }, "editor");
    await cards();
    expect(screen.getByRole("list", { name: "Applied preferences" })).toHaveTextContent("Rating");
    unmount();

    renderTiles({ sort: "rating-desc" }, "preview");
    await cards();
    expect(screen.queryByRole("list", { name: "Applied preferences" })).not.toBeInTheDocument();
    expect(screen.getByText(/Sorted by Rating/)).toBeInTheDocument();
  });

  it("renders nothing for an unconfigured section in preview", () => {
    mockPropertiesApi();
    const { container } = renderTiles({ location: "" }, "preview");
    expect(container).toBeEmptyDOMElement();
  });
});