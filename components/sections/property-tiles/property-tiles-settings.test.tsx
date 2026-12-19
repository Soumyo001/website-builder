import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EditorDashboard } from "@/components/editor/editor-dashboard";
import { createSection } from "@/lib/registry/section-registry";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import type { Section } from "@/lib/types/section";
import { mockPropertiesApi } from "@/test/mock-properties-api";
import { renderWithProviders } from "@/test/render";

type User = ReturnType<typeof userEvent.setup>;

const store = () => useEditorStore.getState();

function tilesSettings(index = 0) {
  const section = store().sections.filter((s) => s.type === "property-tiles")[index];
  if (section?.type !== "property-tiles") throw new Error("no property tiles section");
  return section.settings;
}

function setup(sections: Section[] = []) {
  useEditorStore.getState().loadLayout(sections, null);
  const user = userEvent.setup();
  renderWithProviders(<EditorDashboard />);
  return user;
}

function dialog() {
  return screen.getByRole("dialog", { name: "Property Listing Preferences" });
}

function frames() {
  return within(screen.getByTestId("canvas")).getAllByRole("group", { name: "Property Tiles section" });
}

async function openFor(user: User, frame: HTMLElement) {
  await user.click(frame);
  await user.click(within(frame).getByRole("button", { name: "Edit settings" }));
  return screen.findByRole("dialog", { name: "Property Listing Preferences" });
}

async function fillNumber(user: User, field: HTMLElement, value: string) {
  await user.clear(field);
  if (value) await user.type(field, value);
}

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
  mockPropertiesApi();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Property Listing Preferences", () => {
  it("opens automatically when Property Tiles is added to the canvas", async () => {
    const user = setup();
    await user.dblClick(screen.getByTitle("Property Tiles"));

    expect(await screen.findByRole("dialog", { name: "Property Listing Preferences" })).toBeInTheDocument();
    expect(within(dialog()).getByText("Refine your property search by selecting your preferred features.")).toBeInTheDocument();
  });

  it("has the required fields, with sensible defaults", async () => {
    const user = setup([createSection("property-tiles")]);
    const modal = await openFor(user, frames()[0]!);

    expect(within(modal).getByLabelText(/Location/)).toHaveValue("");
    const filter = within(modal).getByLabelText("Filter");
    expect(within(filter).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Select",
      "Price: Low to High",
      "Price: High to Low",
      "Rating",
    ]);
    expect(within(modal).getByRole("radio", { name: "Row View" })).toBeChecked();
    expect(within(modal).getByRole("radio", { name: "Slider View" })).not.toBeChecked();
    expect(within(modal).getByRole("radio", { name: "List View" })).not.toBeChecked();
    expect(within(modal).getByLabelText("Tiles Per Row")).toHaveValue(4);
    expect(within(modal).getByLabelText("Total Tiles")).toHaveValue(12);
    expect(within(modal).getByRole("button", { name: "Close" })).toBeEnabled();
  });

  it("shows the unavailable controls as disabled placeholders", async () => {
    const user = setup([createSection("property-tiles")]);
    const modal = await openFor(user, frames()[0]!);

    expect(within(modal).getByRole("tab", { name: /With AI/ })).toBeDisabled();
    expect(within(modal).getByRole("button", { name: "Draw Area" })).toBeDisabled();
    for (const label of ["Type", "Features", "Mode"]) {
      expect(within(modal).getByRole("combobox", { name: label })).toBeDisabled();
    }
  });

  it("keeps Apply disabled until a location is entered", async () => {
    const user = setup([createSection("property-tiles")]);
    const modal = await openFor(user, frames()[0]!);
    const apply = within(modal).getByRole("button", { name: "Apply" });

    expect(apply).toBeDisabled();
    await user.type(within(modal).getByLabelText(/Location/), "   ");
    expect(apply).toBeDisabled();
    await user.clear(within(modal).getByLabelText(/Location/));
    await user.type(within(modal).getByLabelText(/Location/), "Dhaka");
    expect(apply).toBeEnabled();
  });

  it.each([
    ["Tiles Per Row", "0", "Must be at least 1"],
    ["Tiles Per Row", "7", "Must be at most 6"],
    ["Tiles Per Row", "", "Enter a number from 1 to 6"],
    ["Total Tiles", "25", "Must be at most 24"],
    ["Total Tiles", "0", "Must be at least 1"],
  ])("disables Apply when %s is %s", async (field, value, message) => {
    const user = setup([{ ...createSection("property-tiles"), settings: { ...createSection("property-tiles").settings, location: "Dhaka" } }]);
    const modal = await openFor(user, frames()[0]!);
    const apply = within(modal).getByRole("button", { name: "Apply" });
    expect(apply).toBeEnabled();

    await fillNumber(user, within(modal).getByLabelText(field), value);

    expect(apply).toBeDisabled();
    expect(within(modal).getByRole("alert")).toHaveTextContent(message);
  });

  it("saves every field to the section and shows the applied settings", async () => {
    const user = setup([createSection("property-tiles")]);
    const modal = await openFor(user, frames()[0]!);

    await user.type(within(modal).getByLabelText(/Location/), "Cox's Bazar");
    await user.selectOptions(within(modal).getByLabelText("Filter"), "Price: High to Low");
    await user.click(within(modal).getByRole("radio", { name: "Slider View" }));
    await fillNumber(user, within(modal).getByLabelText("Tiles Per Row"), "3");
    await fillNumber(user, within(modal).getByLabelText("Total Tiles"), "6");
    await user.click(within(modal).getByRole("button", { name: "Apply" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(tilesSettings()).toEqual({
      location: "Cox's Bazar",
      sort: "price-desc",
      viewType: "slider",
      tilesPerRow: 3,
      totalTiles: 6,
    });
    const frame = frames()[0]!;
    expect(within(frame).getByRole("heading", { name: /Stays in Cox's Bazar/ })).toBeInTheDocument();
    expect(within(frame).getByRole("list", { name: "Applied preferences" })).toHaveTextContent(/Price: High to Low.*Slider View.*Up to 6 properties/);
  });

  it("stores “Select” as no sort", async () => {
    const configured = {
      ...createSection("property-tiles"),
      settings: { ...createSection("property-tiles").settings, location: "Bali", sort: "rating-desc" as const },
    };
    const user = setup([configured]);
    const modal = await openFor(user, frames()[0]!);

    expect(within(modal).getByLabelText("Filter")).toHaveDisplayValue("Rating");
    await user.selectOptions(within(modal).getByLabelText("Filter"), "Select");
    await user.click(within(modal).getByRole("button", { name: "Apply" }));

    expect(tilesSettings().sort).toBeNull();
  });

  it("keeps two Property Tiles sections independent and reopens each with its own values", async () => {
    const user = setup([createSection("property-tiles"), createSection("property-tiles")]);

    let modal = await openFor(user, frames()[0]!);
    await user.type(within(modal).getByLabelText(/Location/), "Dhaka");
    await user.click(within(modal).getByRole("radio", { name: "List View" }));
    await user.click(within(modal).getByRole("button", { name: "Apply" }));

    modal = await openFor(user, frames()[1]!);
    expect(within(modal).getByLabelText(/Location/)).toHaveValue(""); // not the first section's values
    await user.type(within(modal).getByLabelText(/Location/), "Kyoto");
    await user.selectOptions(within(modal).getByLabelText("Filter"), "Rating");
    await user.click(within(modal).getByRole("button", { name: "Apply" }));

    expect(tilesSettings(0)).toMatchObject({ location: "Dhaka", viewType: "list", sort: null });
    expect(tilesSettings(1)).toMatchObject({ location: "Kyoto", viewType: "row", sort: "rating-desc" });

    modal = await openFor(user, frames()[0]!);
    expect(within(modal).getByLabelText(/Location/)).toHaveValue("Dhaka");
    expect(within(modal).getByRole("radio", { name: "List View" })).toBeChecked();
  });

  it("leaves a new section unconfigured when closed, with a way to reopen the form", async () => {
    const user = setup();
    await user.dblClick(screen.getByTitle("Property Tiles"));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(tilesSettings().location).toBe("");
    const frame = frames()[0]!;
    expect(within(frame).getByText("Choose a location to show matching properties.")).toBeInTheDocument();

    await user.click(within(frame).getByRole("button", { name: "Set preferences" }));
    expect(await screen.findByRole("dialog", { name: "Property Listing Preferences" })).toBeInTheDocument();
  });


  it("suggests locations while typing and saves the picked one", async () => {
    const user = setup([createSection("property-tiles")]);
    const modal = await openFor(user, frames()[0]!);
    const location = within(modal).getByRole("combobox", { name: /Location/ });

    await user.type(location, "dh");
    await user.click(within(modal).getByRole("option", { name: /^Dhaka/ }));
    expect(location).toHaveValue("Dhaka");

    await user.click(within(modal).getByRole("button", { name: "Apply" }));
    expect(tilesSettings().location).toBe("Dhaka");
  });

  it("closes the suggestions on Escape first, and the dialog on the next Escape", async () => {
    const user = setup([createSection("property-tiles")]);
    const modal = await openFor(user, frames()[0]!);
    await user.click(within(modal).getByRole("combobox", { name: /Location/ }));
    expect(within(modal).getByRole("listbox", { name: "Suggested places" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(within(modal).queryByRole("listbox")).not.toBeInTheDocument();
    expect(dialog()).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});