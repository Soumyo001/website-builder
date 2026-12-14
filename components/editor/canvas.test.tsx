import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import { EditorDashboard } from "./editor-dashboard";

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
});

function sectionFrames() {
  return within(screen.getByTestId("canvas")).getAllByRole("button", { name: / section$/ });
}

describe("canvas", () => {
  it("shows a clear drop area with instructions when empty", () => {
    render(<EditorDashboard />);
    const empty = screen.getByTestId("canvas-empty");
    expect(empty).toHaveTextContent("Drop elements here");
    expect(empty).toHaveTextContent(/Drag a .* from the Add Element panel/);
  });

  it("renders sections in store order and hides the empty state", () => {
    const hero = createSection("hero-banner");
    const tiles = createSection("property-tiles");
    useEditorStore.getState().loadLayout([tiles, hero], null);
    render(<EditorDashboard />);

    expect(screen.queryByTestId("canvas-empty")).not.toBeInTheDocument();
    expect(sectionFrames().map((el) => el.getAttribute("aria-label"))).toEqual([
      "Property Tiles section",
      "Hero Banner section",
    ]);
  });

  it("selects a section on click with a visible selected state, and clears it", async () => {
    const user = userEvent.setup();
    useEditorStore.getState().loadLayout([createSection("hero-banner"), createSection("search-bar")], null);
    render(<EditorDashboard />);
    const [hero, search] = sectionFrames();

    await user.click(hero!);
    expect(hero).toHaveAttribute("data-selected", "true");
    expect(search).not.toHaveAttribute("data-selected");

    await user.click(search!);
    expect(hero).not.toHaveAttribute("data-selected");
    expect(search).toHaveAttribute("data-selected", "true");

    await user.keyboard("{Escape}");
    expect(search).not.toHaveAttribute("data-selected");
    expect(useEditorStore.getState().selectedId).toBeNull();
  });

  it("marks hidden sections but keeps them in the editor", () => {
    const hero = { ...createSection("hero-banner"), hidden: true };
    useEditorStore.getState().loadLayout([hero], null);
    render(<EditorDashboard />);
    expect(sectionFrames()).toHaveLength(1);
    expect(screen.getByText("Hidden in preview")).toBeInTheDocument();
  });

  it("adds a section from the palette (double-click alternative to dragging)", async () => {
    const user = userEvent.setup();
    render(<EditorDashboard />);

    await user.dblClick(screen.getByTitle("Search Bar"));

    expect(screen.queryByTestId("canvas-empty")).not.toBeInTheDocument();
    expect(sectionFrames()[0]).toHaveAttribute("aria-label", "Search Bar section");
    expect(sectionFrames()[0]).toHaveAttribute("data-selected", "true");
  });

  it("makes palette sections draggable and leaves placeholders inert", () => {
    render(<EditorDashboard />);
    expect(screen.getByTitle("Property Tiles")).toHaveAttribute("aria-roledescription", "draggable");
    expect(screen.getByTitle("Text (coming soon)")).not.toHaveAttribute("aria-roledescription");
  });
});