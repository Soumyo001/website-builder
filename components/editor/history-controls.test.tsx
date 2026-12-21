import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import { EditorDashboard } from "./editor-dashboard";

const sectionNames = () =>
  within(screen.getByTestId("canvas-viewport"))
    .queryAllByRole("group", { name: / section$/ })
    .map((frame) => frame.getAttribute("aria-label"));

function setup() {
  const user = userEvent.setup();
  render(<EditorDashboard />);
  // Edit after mounting: the editor reads the saved page on mount.
  act(() => {
    useEditorStore.getState().insertSection(createSection("hero-banner"));
    useEditorStore.getState().insertSection(createSection("search-bar"));
  });
  return user;
}

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
});

describe("undo and redo", () => {
  it("starts with both buttons disabled", () => {
    render(<EditorDashboard />);
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Redo" })).toBeDisabled();
  });

  it("undoes and redoes with the top bar buttons", async () => {
    const user = setup();
    expect(sectionNames()).toEqual(["Hero Banner section", "Search Bar section"]);

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(sectionNames()).toEqual(["Hero Banner section"]);
    expect(screen.getByRole("button", { name: "Redo" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(sectionNames()).toEqual([]);
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Redo" }));
    await user.click(screen.getByRole("button", { name: "Redo" }));
    expect(sectionNames()).toEqual(["Hero Banner section", "Search Bar section"]);
    expect(screen.getByRole("button", { name: "Redo" })).toBeDisabled();
  });

  it("undoes a toolbar action, such as Delete", async () => {
    const user = setup();
    const search = screen.getByRole("group", { name: "Search Bar section" });
    await user.click(search);
    await user.click(within(search).getByRole("button", { name: "Delete" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }));
    expect(sectionNames()).toEqual(["Hero Banner section"]);

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(sectionNames()).toEqual(["Hero Banner section", "Search Bar section"]);
  });

  it("supports Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y (⌘ on macOS)", async () => {
    const user = setup();

    await user.keyboard("{Control>}z{/Control}");
    expect(sectionNames()).toEqual(["Hero Banner section"]);
    await user.keyboard("{Control>}{Shift>}z{/Shift}{/Control}");
    expect(sectionNames()).toEqual(["Hero Banner section", "Search Bar section"]);

    await user.keyboard("{Meta>}z{/Meta}");
    expect(sectionNames()).toEqual(["Hero Banner section"]);
    await user.keyboard("{Control>}y{/Control}");
    expect(sectionNames()).toEqual(["Hero Banner section", "Search Bar section"]);
  });

  it("leaves Ctrl+Z to the text field while a settings dialog is open", async () => {
    const user = setup();
    const hero = screen.getByRole("group", { name: "Hero Banner section" });
    await user.click(hero);
    await user.click(within(hero).getByRole("button", { name: "Edit settings" }));
    await user.click(await screen.findByRole("textbox", { name: "Heading" }));

    await user.keyboard("{Control>}z{/Control}");

    // The modal hides the page from accessibility queries, so check the page itself.
    expect(useEditorStore.getState().sections.map((s) => s.type)).toEqual(["hero-banner", "search-bar"]);
  });

  it("ignores Ctrl+Z while the delete confirmation is open", async () => {
    const user = setup(); // history: Hero Banner added, then Search Bar added
    const search = screen.getByRole("group", { name: "Search Bar section" });
    await user.click(search);
    await user.click(within(search).getByRole("button", { name: "Delete" }));
    await screen.findByRole("alertdialog");

    await user.keyboard("{Control>}z{/Control}");

    expect(useEditorStore.getState().sections.map((s) => s.type)).toEqual(["hero-banner", "search-bar"]);
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("shows unsaved changes until undo returns to the saved page", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByTestId("save-status")).toHaveTextContent(/Saved at/);

    await user.click(screen.getByRole("group", { name: "Hero Banner section" }));
    await user.click(within(screen.getByRole("group", { name: "Hero Banner section" })).getByRole("button", { name: "Hide section" }));
    expect(screen.getByTestId("save-status")).toHaveTextContent("Unsaved changes");

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByTestId("save-status")).toHaveTextContent(/Saved at/);
  });
});