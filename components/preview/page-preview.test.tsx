import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDefaultPropertyTilesSettings } from "@/components/sections/property-tiles/schema";
import { saveLayout } from "@/lib/persistence/layout-storage";
import { createSection } from "@/lib/registry/section-registry";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import type { Section } from "@/lib/types/section";
import { mockPropertiesApi } from "@/test/mock-properties-api";
import { columnsWith } from "@/test/columns";
import { renderWithProviders } from "@/test/render";
import { PagePreview } from "./page-preview";

function heroWithHeading(heading: string): Section<"hero-banner"> {
  const hero = createSection("hero-banner");
  return { ...hero, settings: { ...hero.settings, heading } };
}

function configuredTiles(location: string): Section<"property-tiles"> {
  return {
    ...createSection("property-tiles"),
    settings: { ...createDefaultPropertyTilesSettings(), location, totalTiles: 2 },
  };
}

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
  mockPropertiesApi();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Preview", () => {
  it("shows the page with no editor controls: no panel, top bar, toolbars or selection outlines", async () => {
    const tiles = configuredTiles("Destin");
    useEditorStore.getState().loadLayout([heroWithHeading("Welcome"), tiles], null);
    useEditorStore.getState().selectSection(tiles.id); // selected in the editor…
    renderWithProviders(<PagePreview />);

    expect(screen.getByRole("heading", { level: 1, name: "Welcome" })).toBeInTheDocument();
    expect(await screen.findAllByRole("article")).toHaveLength(2);

    // …but nothing from the editor is drawn here.
    expect(screen.queryByRole("complementary", { name: "Add Element" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Desktop view" })).not.toBeInTheDocument();
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: / section$/ })).not.toBeInTheDocument(); // section frames
    expect(screen.queryByRole("list", { name: "Applied preferences" })).not.toBeInTheDocument();
    expect(document.querySelector("[data-selected]")).toBeNull();
  });

  it("renders sections in page order and leaves out hidden ones", () => {
    const first = heroWithHeading("First");
    const hidden = { ...heroWithHeading("Hidden one"), hidden: true };
    const last = heroWithHeading("Last");
    useEditorStore.getState().loadLayout([first, hidden, last], null);
    renderWithProviders(<PagePreview />);

    const headings = screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent);
    expect(headings).toEqual(["First", "Last"]);
    expect(screen.queryByText("Hidden one")).not.toBeInTheDocument();
    // Hidden sections are still part of the page in the editor.
    expect(useEditorStore.getState().sections).toHaveLength(3);
  });

  it("has a way back to the editor", () => {
    useEditorStore.getState().loadLayout([heroWithHeading("Welcome")], null);
    renderWithProviders(<PagePreview />);

    const controls = screen.getByRole("region", { name: "Preview controls" });
    expect(within(controls).getByRole("link", { name: "Back to editor" })).toHaveAttribute("href", "/");
  });

  it("opened directly (or refreshed), shows the saved page", () => {
    saveLayout([heroWithHeading("Saved page"), { ...heroWithHeading("Saved but hidden"), hidden: true }]);
    renderWithProviders(<PagePreview />);

    expect(screen.getByRole("heading", { level: 1, name: "Saved page" })).toBeInTheDocument();
    expect(screen.queryByText("Saved but hidden")).not.toBeInTheDocument();
  });

  it("shows unsaved edits and says so", () => {
    useEditorStore.getState().loadLayout([], null);
    useEditorStore.getState().insertSection(heroWithHeading("Not saved yet"));
    renderWithProviders(<PagePreview />);

    expect(screen.getByRole("heading", { level: 1, name: "Not saved yet" })).toBeInTheDocument();
    expect(screen.getByText("Includes unsaved changes")).toBeInTheDocument();
  });

  it("does not show a Property Tiles section that was never configured", () => {
    useEditorStore.getState().loadLayout([heroWithHeading("Welcome"), createSection("property-tiles")], null);
    renderWithProviders(<PagePreview />);

    expect(screen.queryByText("Set preferences")).not.toBeInTheDocument();
    expect(screen.queryByText(/Stays in/)).not.toBeInTheDocument();
  });

  it("explains an empty page", () => {
    renderWithProviders(<PagePreview />);
    expect(screen.getByRole("heading", { name: "This page is empty" })).toBeInTheDocument();
  });

  it("explains a page whose sections are all hidden", () => {
    useEditorStore.getState().loadLayout([{ ...heroWithHeading("Hidden"), hidden: true }], null);
    renderWithProviders(<PagePreview />);
    expect(screen.getByRole("heading", { name: "Every section is hidden" })).toBeInTheDocument();
  });

  it("shows the visible sections inside columns, side by side, without editor drop areas", () => {
    const columns = columnsWith("two-columns", [
      [heroWithHeading("Left"), { ...heroWithHeading("Hidden inside"), hidden: true }],
      [heroWithHeading("Right")],
    ]);
    useEditorStore.getState().loadLayout([columns], null);
    renderWithProviders(<PagePreview />);

    const grid = screen.getByTestId("columns-grid");
    expect(within(grid).getByRole("heading", { name: "Left" })).toBeInTheDocument();
    expect(within(grid).getByRole("heading", { name: "Right" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Hidden inside" })).not.toBeInTheDocument();
    expect(screen.queryByText("Drop elements here")).not.toBeInTheDocument();
    expect(screen.queryByTestId("column")).not.toBeInTheDocument();
  });

  it("leaves out Columns sections with nothing visible inside", () => {
    const empty = createSection("three-columns");
    const onlyHidden = columnsWith("two-columns", [[{ ...heroWithHeading("Hidden"), hidden: true }], []]);
    useEditorStore.getState().loadLayout([empty, onlyHidden, heroWithHeading("Shown")], null);
    renderWithProviders(<PagePreview />);
    expect(screen.queryByTestId("columns-grid")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Shown" })).toBeInTheDocument();
  });

  it("explains a page whose only content is hidden inside columns", () => {
    useEditorStore
      .getState()
      .loadLayout([columnsWith("two-columns", [[{ ...heroWithHeading("Hidden"), hidden: true }], []])], null);
    renderWithProviders(<PagePreview />);
    expect(screen.getByRole("heading", { name: "Every section is hidden" })).toBeInTheDocument();
  });
});