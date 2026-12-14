import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import type { Section } from "@/lib/types/section";
import { EditorDashboard } from "./editor-dashboard";

const store = () => useEditorStore.getState();
const order = () => store().sections.map((s) => s.type);

function setup(sections: Section[]) {
  useEditorStore.getState().loadLayout(sections, null);
  const user = userEvent.setup();
  render(<EditorDashboard />);
  return user;
}

function frame(name: string) {
  return within(screen.getByTestId("canvas")).getByRole("group", { name });
}

function toolbar() {
  return screen.getByRole("toolbar");
}

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
});

describe("section toolbar", () => {
  it("appears only for the selected section, with all required actions", async () => {
    const user = setup([createSection("hero-banner"), createSection("search-bar")]);
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();

    await user.click(frame("Hero Banner section"));

    expect(screen.getAllByRole("toolbar")).toHaveLength(1);
    expect(within(frame("Hero Banner section")).getByRole("toolbar")).toBeInTheDocument();
    for (const name of ["Edit settings", "Move up", "Move down", "Duplicate", "Hide section", "Delete"]) {
      expect(within(toolbar()).getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("moves sections up and down, disabling moves past either end", async () => {
    const user = setup([createSection("hero-banner"), createSection("search-bar")]);

    await user.click(frame("Hero Banner section"));
    expect(within(toolbar()).getByRole("button", { name: "Move up" })).toBeDisabled();

    await user.click(within(toolbar()).getByRole("button", { name: "Move down" }));
    expect(order()).toEqual(["search-bar", "hero-banner"]);
    expect(store().selectedId).toBe(store().sections[1]?.id);
    expect(within(toolbar()).getByRole("button", { name: "Move down" })).toBeDisabled();

    await user.click(within(toolbar()).getByRole("button", { name: "Move up" }));
    expect(order()).toEqual(["hero-banner", "search-bar"]);
  });

  it("duplicates right after the original and selects the copy", async () => {
    const original = createSection("search-bar");
    const user = setup([original, createSection("hero-banner")]);

    await user.click(frame("Search Bar section"));
    await user.click(within(toolbar()).getByRole("button", { name: "Duplicate" }));

    expect(order()).toEqual(["search-bar", "search-bar", "hero-banner"]);
    const copy = store().sections[1];
    expect(copy?.id).not.toBe(original.id);
    expect(copy?.settings).toEqual(original.settings);
    expect(store().selectedId).toBe(copy?.id);
  });

  it("hides and shows a section, keeping it in the editor", async () => {
    const user = setup([createSection("hero-banner")]);

    await user.click(frame("Hero Banner section"));
    await user.click(within(toolbar()).getByRole("button", { name: "Hide section" }));

    expect(store().sections[0]?.hidden).toBe(true);
    expect(frame("Hero Banner section")).toHaveTextContent("Hidden in preview");

    await user.click(within(toolbar()).getByRole("button", { name: "Show section" }));
    expect(store().sections[0]?.hidden).toBe(false);
    expect(screen.queryByText("Hidden in preview")).not.toBeInTheDocument();
  });

  it("deletes a section and clears the selection", async () => {
    const user = setup([createSection("hero-banner")]);

    await user.click(frame("Hero Banner section"));
    await user.click(within(toolbar()).getByRole("button", { name: "Delete" }));

    expect(store().sections).toHaveLength(0);
    expect(store().selectedId).toBeNull();
    expect(screen.getByTestId("canvas-empty")).toBeInTheDocument();
  });

  it("marks the page as having unsaved changes after an action", async () => {
    const user = setup([createSection("hero-banner")]);
    expect(store().isDirty).toBe(false);

    await user.click(frame("Hero Banner section"));
    await user.click(within(toolbar()).getByRole("button", { name: "Duplicate" }));

    expect(screen.getByTestId("save-status")).toHaveTextContent("Unsaved changes");
  });
});