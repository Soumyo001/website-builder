import { act, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import type { RenderMode } from "@/lib/registry/types";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import { PROPERTY_PLACEHOLDER_IMAGE } from "@/lib/types/property";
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

// Data: trimmed real TravelAPI responses: "Destin" (12 properties) and "Dhaka" (8); anything else is unknown.
describe("PropertyTilesSection: data", () => {
  it("shows a loading state, then the matching properties", async () => {
    mockPropertiesApi();
    renderTiles({ location: "Dhaka" });

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(await cards()).toHaveLength(8);
    expect(screen.getByText("Showing 8 of 8 stays")).toBeInTheDocument();
  });

  it("never renders more than Total Tiles, and reports how many were available", async () => {
    mockPropertiesApi();
    renderTiles({ location: "Destin", totalTiles: 4 });

    expect(await cards()).toHaveLength(4);
    expect(screen.getByText("Showing 4 of 12 stays")).toBeInTheDocument();
  });

  it("asks our API for the section's location, sort and limit", async () => {
    const fetchMock = mockPropertiesApi();
    renderTiles({ location: "Destin", sort: "price-asc", totalTiles: 3 });
    await cards();

    expect(fetchMock).toHaveBeenCalledWith("/api/properties?location=Destin&sort=price-asc&limit=3", expect.anything());
    const prices = screen.getAllByText(/^\$\d+$/).map((el) => Number(el.textContent?.slice(1)));
    expect(prices).toEqual([128, 207, 245]);
  });

  it("shows each property's details the way rentbyowner.com does", async () => {
    mockPropertiesApi();
    renderTiles({ location: "Destin" });
    const card = (await cards()).find((c) => within(c).queryByRole("heading", { name: "St. Lucia 802" }))!;

    expect(within(card).getByRole("img", { name: "3-star property" })).toBeInTheDocument();
    expect(card).toHaveTextContent("House");
    expect(card).toHaveTextContent("Fort Walton Beach - Destin·Destin");
    expect(card).toHaveTextContent("1.96 km to center");
    expect(card).toHaveTextContent("10.0 out of 10Exceptional(17 Reviews)");
    expect(card).toHaveTextContent("2 Bedrooms•2 Baths•6 Guests•1367 ft²");
    expect(within(card).getByRole("list", { name: "Amenities" })).toHaveTextContent("Hot TubParking");
    expect(card).toHaveTextContent("$292/night");
    expect(card).toHaveTextContent("7 nights - $2,041");
    expect(within(card).getByRole("img", { name: "Booking.com" })).toBeInTheDocument();
    expect(within(card).getByRole("img", { name: "St. Lucia 802" })).toHaveAttribute(
      "src",
      "https://images.test/640x417/st-lucia-802-us-destin-bc-2478298-0.jpg",
    );
  });

  it("leaves out the review score and any facts the service doesn't send", async () => {
    mockPropertiesApi();
    renderTiles({ location: "Destin", totalTiles: 1 });
    const [card] = await cards();

    expect(card).not.toHaveTextContent(/Reviews?\)|out of 10/);
    expect(card).toHaveTextContent("1 Bedroom•1 Bath");
    expect(card).not.toHaveTextContent(/Guest|ft²/);
    expect(within(card!).queryByRole("button", { name: "More amenities" })).not.toBeInTheDocument(); // only 2
  });

  it("shows the photo badge, the New tag and every amenity behind the … button", async () => {
    mockPropertiesApi();
    const user = userEvent.setup();
    renderTiles({ location: "Destin" });
    const all = await cards();
    const byTitle = (title: string) => all.find((c) => within(c).queryByRole("heading", { name: title }))!;

    expect(byTitle("Cozy Coastal Studio | Near Pool & Beach")).toHaveTextContent("Highly Rated");
    expect(within(byTitle("Latitude! New! 8 Bed! Beach!")).getByText("New", { exact: true })).toBeInTheDocument();

    const card = byTitle("St. Lucia 802");
    await user.click(within(card).getByRole("button", { name: "More amenities" }));
    expect(within(card).getByRole("list", { name: "All amenities" })).toHaveTextContent("Hot TubParkingPoolView");
  });

  it("saves a property to favourites with the heart button", async () => {
    mockPropertiesApi();
    const user = userEvent.setup();
    renderTiles({ location: "Destin", totalTiles: 1 });
    const [card] = await cards();

    const heart = within(card!).getByRole("button", { name: /^Add .* to favourites$/ });
    expect(heart).toHaveAttribute("aria-pressed", "false");
    await user.click(heart);
    expect(within(card!).getByRole("button", { name: /^Remove .* from favourites$/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("links the card to the listing for visitors, but not in the editor", async () => {
    mockPropertiesApi();
    const { unmount } = renderTiles({ location: "Destin", totalTiles: 1 }, "preview");
    const [card] = await cards();
    const deal = within(card!).getByRole("link", { name: /^View Deal/ });
    expect(deal).toHaveAttribute("href", "https://www.vrbo.com/search?selected=&regionId=6023392");
    expect(deal).toHaveAttribute("target", "_blank");
    expect(within(card!).getByRole("link", { name: /^Remodeled/ })).toHaveAttribute("rel", "noopener noreferrer");
    unmount();

    renderTiles({ location: "Destin", totalTiles: 1 }, "editor");
    const [editorCard] = await cards();
    expect(within(editorCard!).queryAllByRole("link")).toHaveLength(0);
    expect(editorCard).toHaveTextContent("View Deal");
  });

  it("uses the service's name for the place in the heading", async () => {
    mockPropertiesApi();
    renderTiles({ location: "DESTIN" });

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Stays in DESTIN");
    await cards();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Stays in Destin");
  });

  it("shows a placeholder when a photo fails to load", async () => {
    mockPropertiesApi();
    renderTiles({ location: "Destin", totalTiles: 1 });
    const image = within((await cards())[0]!).getByRole("img", { name: /^Remodeled/ });

    fireEvent.error(image);

    expect(image).toHaveAttribute("src", PROPERTY_PLACEHOLDER_IMAGE);
  });
});

describe("PropertyTilesSection: empty and error states", () => {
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
    expect(await cards()).toHaveLength(8);
  });
});

describe("PropertyTilesSection: views", () => {
  it("Row View: a grid whose columns come from Tiles Per Row", async () => {
    mockPropertiesApi();
    const { container } = renderTiles({ viewType: "row", tilesPerRow: 3 });
    expect(await cards()).toHaveLength(8);

    const grid = container.querySelector<HTMLElement>('[data-view="row"]')!;
    expect(grid.tagName).toBe("UL");
    expect(within(grid).getAllByRole("article")).toHaveLength(8);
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
    expect(within(carousel).getAllByRole("group")[0]).toHaveAttribute("aria-label", "1 of 8");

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

describe("PropertyTilesSection: editor vs preview", () => {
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