import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { LAYOUT_STORAGE_KEY } from "@/lib/persistence/layout-storage";
import { createSection } from "@/lib/registry/section-registry";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import { EditorDashboard } from "./editor-dashboard";

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
});

function getPanel() {
  return screen.getByRole("complementary", { name: "Add Element" });
}

describe("top bar", () => {
  it("has Save, Preview and the three device buttons", () => {
    render(<EditorDashboard />);
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Preview" })).toHaveAttribute("href", "/preview");
    for (const name of ["Desktop view", "Tablet view", "Mobile view"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("changes the canvas width with the device switch", async () => {
    const user = userEvent.setup();
    render(<EditorDashboard />);
    const canvas = screen.getByTestId("canvas-viewport");
    expect(canvas).toHaveStyle({ maxWidth: "100%" });

    await user.click(screen.getByRole("button", { name: "Tablet view" }));
    expect(canvas).toHaveStyle({ maxWidth: "768px" });
    expect(screen.getByRole("button", { name: "Tablet view" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Mobile view" }));
    expect(canvas).toHaveStyle({ maxWidth: "390px" });
    expect(useEditorStore.getState().device).toBe("mobile");
  });

  it("saves the layout to localStorage and reports it", async () => {
    const user = userEvent.setup();
    render(<EditorDashboard />);
    act(() => useEditorStore.getState().insertSection(createSection("hero-banner")));
    expect(screen.getByTestId("save-status")).toHaveTextContent("Unsaved changes");

    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(window.localStorage.getItem(LAYOUT_STORAGE_KEY)).toContain("hero-banner");
    expect(useEditorStore.getState().isDirty).toBe(false);
    expect(screen.getByTestId("save-status")).toHaveTextContent(/Saved at/);
  });
});

describe("Add Element panel", () => {
  it("shows the Basic, Layout and Property & Travel groups", () => {
    render(<EditorDashboard />);
    const panel = getPanel();
    for (const name of ["Basic", "Layout", "Property & Travel"]) {
      expect(within(panel).getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("shows each element with an icon and a label", () => {
    render(<EditorDashboard />);
    for (const label of ["Hero Banner", "Search Bar", "Property Tiles"]) {
      const tile = within(getPanel()).getByTitle(label);
      expect(tile).toHaveTextContent(label);
      expect(tile.querySelector("svg")).not.toBeNull();
    }
  });

  it("marks out-of-scope elements as disabled", () => {
    render(<EditorDashboard />);
    expect(within(getPanel()).getByTitle("Text (coming soon)")).toHaveAttribute("aria-disabled", "true");
    expect(within(getPanel()).getByTitle("Property Tiles")).not.toHaveAttribute("aria-disabled", "true");
  });

  it("collapses and expands a group", async () => {
    const user = userEvent.setup();
    render(<EditorDashboard />);
    const toggle = within(getPanel()).getByRole("button", { name: "Property & Travel" });
    const tile = within(getPanel()).getByTitle("Property Tiles");

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(tile).toBeVisible();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(tile).not.toBeVisible();

    await user.click(toggle);
    expect(tile).toBeVisible();
  });

  it("closes from its X button and reopens from the rail", async () => {
    const user = userEvent.setup();
    render(<EditorDashboard />);

    await user.click(screen.getByRole("button", { name: "Close Add Element panel" }));
    expect(screen.queryByRole("complementary", { name: "Add Element" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add Element" }));
    expect(getPanel()).toBeInTheDocument();
  });
});