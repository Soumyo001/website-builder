import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { serializeLayout } from "@/lib/persistence/layout-file";
import { createSection } from "@/lib/registry/section-registry";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import { EditorDashboard } from "./editor-dashboard";

const sectionTypes = () => useEditorStore.getState().sections.map((s) => s.type);

function jsonFile(text: string, name = "page.json") {
  return new File([text], name, { type: "application/json" });
}

function setup() {
  const user = userEvent.setup();
  render(<EditorDashboard />);
  // Edit after mounting: the editor reads the saved page on mount.
  act(() => useEditorStore.getState().insertSection(createSection("hero-banner")));
  return user;
}

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("export and import", () => {
  it("exports the current page as a .json download", async () => {
    const user = setup();
    let exported: Blob | undefined;
    const createObjectURL = vi.fn((blob: Blob) => {
      exported = blob;
      return "blob:page";
    });
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    await user.click(screen.getByRole("button", { name: "Export page" }));

    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toMatch(/^website-builder-page-\d{4}-\d{2}-\d{2}\.json$/);
    expect(link.href).toBe("blob:page");
    const json = JSON.parse(await exported!.text());
    expect(json).toMatchObject({ version: 1, sections: [{ type: "hero-banner" }] });
    expect(screen.getByText(/^Exported website-builder-page-.*\.json$/)).toHaveAttribute("role", "status");
  });

  it("imports a page file, replacing the page, and can be undone", async () => {
    const user = setup();
    const file = jsonFile(serializeLayout([createSection("search-bar"), createSection("property-tiles")]));

    await user.upload(screen.getByLabelText("Page file to import"), file);

    expect(sectionTypes()).toEqual(["search-bar", "property-tiles"]);
    expect(await screen.findByText("Imported 2 sections. Undo brings back the previous page.")).toBeInTheDocument();
    expect(screen.getByTestId("save-status")).toHaveTextContent("Unsaved changes");

    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(sectionTypes()).toEqual(["hero-banner"]);
  });

  it("says how many sections were skipped", async () => {
    const user = setup();
    const valid = createSection("search-bar");
    const file = jsonFile(
      JSON.stringify({ version: 1, savedAt: "x", sections: [valid, { id: "z", type: "nope", hidden: false, settings: {} }] }),
    );

    await user.upload(screen.getByLabelText("Page file to import"), file);

    expect(await screen.findByText(/Imported 1 section\. 1 couldn't be read and was skipped\./)).toBeInTheDocument();
  });

  it("explains a rejected file and leaves the page as it was", async () => {
    const user = setup();

    await user.upload(screen.getByLabelText("Page file to import"), jsonFile('{"hello": "world"}', "notes.json"));

    expect(await screen.findByText("That file isn't a Website Builder page.")).toBeInTheDocument();
    expect(sectionTypes()).toEqual(["hero-banner"]);
  });

  it("opens the file picker from the Import button", async () => {
    const user = setup();
    const input = screen.getByLabelText<HTMLInputElement>("Page file to import");
    const click = vi.spyOn(input, "click");

    await user.click(screen.getByRole("button", { name: "Import page" }));

    expect(click).toHaveBeenCalled();
    expect(input).toHaveAttribute("accept", ".json,application/json");
    expect(within(screen.getByRole("banner")).getByRole("button", { name: "Export page" })).toBeEnabled();
  });
});