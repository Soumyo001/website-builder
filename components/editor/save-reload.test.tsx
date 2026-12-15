import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDefaultPropertyTilesSettings } from "@/components/sections/property-tiles/schema";
import { LAYOUT_STORAGE_KEY } from "@/lib/persistence/layout-storage";
import { createSection } from "@/lib/registry/section-registry";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import type { Section } from "@/lib/types/section";
import { mockPropertiesApi } from "@/test/mock-properties-api";
import { renderWithProviders } from "@/test/render";
import { EditorDashboard } from "./editor-dashboard";

/** A browser refresh: the page's JavaScript (and so the in-memory store) starts from scratch. */
function simulateRefresh(unmount: () => void) {
  unmount();
  useEditorStore.setState(initialEditorState);
}

function canvasSections() {
  return within(screen.getByTestId("canvas")).getAllByRole("group", { name: / section$/ });
}

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
  mockPropertiesApi();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("save and reload", () => {
  it("restores every section's type, id, settings, order and visibility after a refresh", async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(<EditorDashboard />);

    // Build a page: hero, two differently configured Property Tiles, and a hidden search bar.
    const hero = createSection("hero-banner");
    const bali: Section<"property-tiles"> = {
      ...createSection("property-tiles"),
      settings: { ...createDefaultPropertyTilesSettings(), location: "Bali", viewType: "slider", totalTiles: 3 },
    };
    const kyoto: Section<"property-tiles"> = {
      ...createSection("property-tiles"),
      settings: { ...createDefaultPropertyTilesSettings(), location: "Kyoto", sort: "price-asc", viewType: "list" },
    };
    const search = createSection("search-bar");
    act(() => {
      const store = useEditorStore.getState();
      for (const section of [hero, bali, kyoto, search]) store.insertSection(section);
      store.moveSection(kyoto.id, "up"); // order: hero, kyoto, bali, search
      store.toggleHidden(search.id);
    });
    const before = useEditorStore.getState().sections;

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(localStorage.getItem(LAYOUT_STORAGE_KEY)).not.toBeNull();

    simulateRefresh(unmount);
    renderWithProviders(<EditorDashboard />);

    const after = useEditorStore.getState().sections;
    expect(after).toEqual(before);
    expect(after.map((s) => s.type)).toEqual(["hero-banner", "property-tiles", "property-tiles", "search-bar"]);
    expect(after.map((s) => s.id)).toEqual([hero.id, kyoto.id, bali.id, search.id]);
    expect(after[3]?.hidden).toBe(true);

    expect(canvasSections()).toHaveLength(4);
    expect(screen.getByText("Hidden in preview")).toBeInTheDocument();
    expect(screen.getByTestId("save-status")).toHaveTextContent(/Saved at/);
    expect(useEditorStore.getState().isDirty).toBe(false);
  });

  it("loses changes that were not saved when the page is refreshed", async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(<EditorDashboard />);

    act(() => useEditorStore.getState().insertSection(createSection("hero-banner")));
    await user.click(screen.getByRole("button", { name: "Save" }));
    act(() => useEditorStore.getState().insertSection(createSection("search-bar"))); // not saved

    simulateRefresh(unmount);
    renderWithProviders(<EditorDashboard />);

    expect(useEditorStore.getState().sections.map((s) => s.type)).toEqual(["hero-banner"]);
  });

  it("starts with an empty canvas when nothing has been saved", () => {
    renderWithProviders(<EditorDashboard />);
    expect(screen.getByTestId("canvas-empty")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  it("keeps unsaved changes when returning from Preview (no reload in between)", () => {
    const { unmount } = renderWithProviders(<EditorDashboard />);
    const hero = createSection("hero-banner");
    act(() => useEditorStore.getState().insertSection(hero));

    unmount(); // the editor unmounts while Preview is open; the store stays in memory
    renderWithProviders(<EditorDashboard />);

    expect(useEditorStore.getState().sections.map((s) => s.id)).toEqual([hero.id]);
    expect(screen.getByTestId("save-status")).toHaveTextContent("Unsaved changes");
  });

  it("asks before a refresh would throw away unsaved changes", () => {
    renderWithProviders(<EditorDashboard />);

    const clean = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(clean);
    expect(clean.defaultPrevented).toBe(false);

    act(() => useEditorStore.getState().insertSection(createSection("hero-banner")));
    const dirty = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(dirty);
    expect(dirty.defaultPrevented).toBe(true);
  });
});