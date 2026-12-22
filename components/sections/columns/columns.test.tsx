import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { EditorDashboard } from "@/components/editor/editor-dashboard";
import { createSection } from "@/lib/registry/section-registry";
import { findSection, getList } from "@/lib/section-tree";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import type { Section } from "@/lib/types/section";
import { columnsWith } from "@/test/columns";
import { renderWithProviders } from "@/test/render";

const store = () => useEditorStore.getState();

function setup(sections: Section[]) {
  store().loadLayout(sections, null);
  const user = userEvent.setup();
  renderWithProviders(<EditorDashboard />);
  return user;
}

function textWith(text: string): Section<"text"> {
  const section = createSection("text");
  return { ...section, settings: { ...section.settings, text } };
}

const canvas = () => screen.getByTestId("canvas");
const columnsFrame = (name = "2 Columns section") => within(canvas()).getByRole("group", { name });

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
});

describe("Columns section in the editor", () => {
  it("shows an empty drop area for every column", () => {
    setup([createSection("three-columns")]);
    const columns = within(columnsFrame("3 Columns section")).getAllByRole("region", { name: /^Column \d$/ });
    expect(columns).toHaveLength(3);
    for (const column of columns) expect(column).toHaveTextContent("Drop elements here");
  });

  it("selects a section inside a column on its own, with its own toolbar", async () => {
    const first = textWith("First");
    const second = textWith("Second");
    const user = setup([columnsWith("two-columns", [[first, second], []])]);

    const inner = within(columnsFrame()).getAllByRole("group", { name: "Text section" });
    await user.click(inner[0]!);

    expect(store().selectedId).toBe(first.id);
    const toolbar = within(inner[0]!).getByRole("toolbar", { name: "Text actions" });
    expect(within(toolbar).getByRole("button", { name: "Move up" })).toBeDisabled();
    expect(within(toolbar).getByRole("button", { name: "Move down" })).toBeEnabled();

    await user.click(within(toolbar).getByRole("button", { name: "Move down" }));
    const parent = store().sections[0]!;
    expect(getList(store().sections, { parentId: parent.id, column: 0 }).map((s) => s.id)).toEqual([second.id, first.id]);
  });

  it("edits a section inside a column through its settings", async () => {
    const text = textWith("Old text");
    const user = setup([columnsWith("two-columns", [[], [text]])]);

    const inner = within(columnsFrame()).getByRole("group", { name: "Text section" });
    await user.click(inner);
    await user.click(within(inner).getByRole("button", { name: "Edit settings" }));

    const dialog = await screen.findByRole("dialog", { name: "Text settings" });
    const field = within(dialog).getByLabelText(/^Text/);
    await user.clear(field);
    await user.type(field, "New text");
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));

    expect(findSection(store().sections, text.id)).toMatchObject({ settings: { text: "New text" } });
    expect(within(columnsFrame()).getByText("New text")).toBeInTheDocument();
  });

  it("changes the gap and alignment and keeps the sections inside", async () => {
    const text = textWith("Stays here");
    const user = setup([columnsWith("two-columns", [[text], []])]);

    await user.click(within(columnsFrame()).getAllByRole("region")[1]!);
    expect(store().selectedId).toBe(store().sections[0]!.id);
    await user.click(within(columnsFrame()).getByRole("button", { name: "Edit settings" }));

    const dialog = await screen.findByRole("dialog", { name: "Columns settings" });
    await user.selectOptions(within(dialog).getByLabelText("Gap"), "Large");
    await user.click(within(dialog).getByRole("radio", { name: "Middle" }));
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));

    const columns = store().sections[0]!;
    expect(columns).toMatchObject({ settings: { gap: "lg", align: "center", columns: [[text], []] } });
    const grid = screen.getByTestId("columns-grid");
    expect(grid).toHaveClass("gap-10");
    expect(grid.firstElementChild).toHaveClass("justify-center");
  });

  it("says how many sections are deleted with a Columns section", async () => {
    const user = setup([columnsWith("two-columns", [[textWith("A")], [textWith("B")]])]);
    await user.click(within(columnsFrame()).getAllByRole("region")[0]!);
    await user.click(within(columnsFrame()).getByRole("button", { name: "Delete" }));

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("The 2 Columns section and the 2 sections inside it will be removed");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(store().sections).toEqual([]);
  });

  it("shows hidden sections inside a column in the editor, marked as hidden", () => {
    setup([columnsWith("two-columns", [[{ ...textWith("Secret"), hidden: true }], []])]);
    const inner = within(columnsFrame()).getByRole("group", { name: "Text section" });
    expect(within(inner).getByText("Hidden in preview")).toBeInTheDocument();
    expect(within(inner).getByText("Secret")).toBeInTheDocument();
  });
});