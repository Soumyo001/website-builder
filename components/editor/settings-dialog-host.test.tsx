import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { initialEditorState, useEditorStore } from "@/lib/store/editor-store";
import type { Section } from "@/lib/types/section";
import { EditorDashboard } from "./editor-dashboard";

const store = () => useEditorStore.getState();

function setup(sections: Section[]) {
  useEditorStore.getState().loadLayout(sections, null);
  const user = userEvent.setup();
  render(<EditorDashboard />);
  return user;
}

function frames(name: string) {
  return within(screen.getByTestId("canvas")).getAllByRole("group", { name });
}

async function openSettings(user: ReturnType<typeof userEvent.setup>, frame: HTMLElement) {
  await user.click(frame);
  await user.click(within(frame).getByRole("button", { name: "Edit settings" }));
  return screen.findByRole("dialog");
}

beforeEach(() => {
  useEditorStore.setState(initialEditorState);
});

describe("section settings", () => {
  it("opens the Hero Banner settings with the section's current values and applies changes", async () => {
    const user = setup([createSection("hero-banner")]);
    const [hero] = frames("Hero Banner section");

    const dialog = await openSettings(user, hero!);
    expect(within(dialog).getByRole("heading", { name: "Hero Banner settings" })).toBeInTheDocument();
    const heading = within(dialog).getByLabelText(/Heading/);
    expect(heading).toHaveValue("Find your next perfect stay");

    await user.clear(heading);
    await user.type(heading, "Weekend escapes");
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(hero!).getByRole("heading", { level: 1 })).toHaveTextContent("Weekend escapes");
    expect(store().isDirty).toBe(true);
  });

  it("keeps Apply disabled and shows an error while the form is invalid", async () => {
    const user = setup([createSection("hero-banner")]);
    const dialog = await openSettings(user, frames("Hero Banner section")[0]!);

    await user.clear(within(dialog).getByLabelText(/Heading/));

    expect(within(dialog).getByRole("button", { name: "Apply" })).toBeDisabled();
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Heading is required");
  });

  it("discards edits on Close", async () => {
    const user = setup([createSection("hero-banner")]);
    const dialog = await openSettings(user, frames("Hero Banner section")[0]!);

    await user.type(within(dialog).getByLabelText(/Heading/), " CHANGED");
    await user.click(within(dialog).getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(store().sections[0]?.settings).toEqual(createSection("hero-banner").settings);
  });

  it("closes on Escape without clearing the selection", async () => {
    const user = setup([createSection("search-bar")]);
    const [frame] = frames("Search Bar section");
    await openSettings(user, frame!);

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(store().selectedId).toBe(store().sections[0]?.id);
  });

  it("picks a background preset", async () => {
    const user = setup([createSection("hero-banner")]);
    const dialog = await openSettings(user, frames("Hero Banner section")[0]!);

    await user.click(within(dialog).getByRole("button", { name: "City" }));
    expect(within(dialog).getByLabelText("Image URL")).toHaveValue("/images/hero-city.svg");
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));

    const hero = store().sections[0];
    expect(hero?.type === "hero-banner" && hero.settings.backgroundImage).toBe("/images/hero-city.svg");
  });

  it("edits only the chosen section when two of the same type exist", async () => {
    const user = setup([createSection("search-bar"), createSection("search-bar")]);
    const [, second] = frames("Search Bar section");

    const dialog = await openSettings(user, second!);
    const label = within(dialog).getByLabelText(/Button label/);
    await user.clear(label);
    await user.type(label, "GO");
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));

    const [a, b] = store().sections;
    expect(a?.type === "search-bar" && a.settings.buttonLabel).toBe("SEARCH");
    expect(b?.type === "search-bar" && b.settings.buttonLabel).toBe("GO");
  });

  it("reopens with the values that were last applied", async () => {
    const user = setup([createSection("search-bar")]);
    const [frame] = frames("Search Bar section");

    let dialog = await openSettings(user, frame!);
    await user.clear(within(dialog).getByLabelText("Location placeholder"));
    await user.type(within(dialog).getByLabelText("Location placeholder"), "City or area");
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));

    dialog = await openSettings(user, frame!);
    expect(within(dialog).getByLabelText("Location placeholder")).toHaveValue("City or area");
  });
});