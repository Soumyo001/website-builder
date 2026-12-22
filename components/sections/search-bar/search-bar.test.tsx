import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
import { mockPropertiesApi } from "@/test/mock-properties-api";
import { renderWithProviders } from "@/test/render";
import { SearchBarSection } from "./search-bar-section";

const section = {
  ...createSection("search-bar"),
  settings: {
    locationPlaceholder: "Where to?",
    datePlaceholder: "When?",
    guestsPlaceholder: "How many?",
    buttonLabel: "FIND",
  },
};

function renderBar(mode: "editor" | "preview" = "preview") {
  const user = userEvent.setup();
  renderWithProviders(<SearchBarSection section={section} mode={mode} />);
  return user;
}

// Only Date is faked, so "today" is fixed without slowing down user events.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 21, 10, 0));
  mockPropertiesApi(); // answers the location lookups from the fixtures
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("SearchBarSection", () => {
  it("renders location, date and guests fields and the search button", () => {
    renderBar();
    expect(screen.getByLabelText("Location")).toHaveAttribute("placeholder", "Where to?");
    expect(screen.getByRole("button", { name: "Date: When?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guests: How many?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "FIND" })).toBeInTheDocument();
  });

  it("handles a search in preview without leaving the page", async () => {
    const user = renderBar();
    await user.type(screen.getByLabelText("Location"), "Sylhet");
    await user.click(screen.getByRole("button", { name: "FIND" }));
    expect(screen.getByRole("status")).toHaveTextContent("Searching stays in Sylhet");
  });

  it("is inert inside the editor", () => {
    renderBar("editor");
    expect(screen.getByRole("search", { hidden: true })).toHaveAttribute("inert");
  });
});

describe("SearchBarSection: location", () => {
  it("suggests places while typing, like the preferences form, and searches for the picked one", async () => {
    const user = renderBar();
    const location = screen.getByRole("combobox", { name: "Location" });
    expect(location).not.toHaveAttribute("aria-required", "true");

    // No name, and an autocomplete value Chrome doesn't know: its own saved entries stay hidden.
    expect(location).not.toHaveAttribute("name");
    expect(location).toHaveAttribute("autocomplete", "travel-destination-search");

    await user.click(location);
    expect(screen.getByText("Popular destinations")).toBeInTheDocument();

    await user.type(location, "dh");
    await user.click(within(screen.getByRole("listbox", { name: "Suggested places" })).getByRole("option", { name: /^Dhaka/ }));
    expect(location).toHaveValue("Dhaka");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "FIND" }));
    expect(screen.getByRole("status")).toHaveTextContent("Searching stays in Dhaka…");
  });

  it("keeps a plain field in the editor, with no suggestions", () => {
    renderBar("editor");
    expect(screen.queryByRole("combobox", { hidden: true })).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Location", hidden: true })).toHaveAttribute("placeholder", "Where to?");
  });
});

describe("SearchBarSection: guests", () => {
  it("counts guests with − and +, and fills the field on Save", async () => {
    const user = renderBar();
    await user.click(screen.getByRole("button", { name: "Guests: How many?" }));
    const popup = screen.getByRole("dialog", { name: "Guests" });
    const count = within(popup).getByRole("status", { name: "Guests" });

    expect(count).toHaveTextContent("0");
    expect(within(popup).getByRole("button", { name: "Fewer guests" })).toBeDisabled();
    await user.click(within(popup).getByRole("button", { name: "More guests" }));
    await user.click(within(popup).getByRole("button", { name: "More guests" }));
    await user.click(within(popup).getByRole("button", { name: "More guests" }));
    await user.click(within(popup).getByRole("button", { name: "Fewer guests" }));
    expect(count).toHaveTextContent("2");

    await user.click(within(popup).getByRole("button", { name: "Save" }));
    expect(screen.queryByRole("dialog", { name: "Guests" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guests: 2 Guests" })).toBeInTheDocument();
  });

  it("drops an unsaved change when closed, and Clear empties the field", async () => {
    const user = renderBar();
    await user.click(screen.getByRole("button", { name: "Guests: How many?" }));
    await user.click(screen.getByRole("button", { name: "More guests" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await user.click(screen.getByRole("button", { name: "Guests: 1 Guest" }));
    await user.click(screen.getByRole("button", { name: "More guests" }));
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Guests: 1 Guest" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Guests: 1 Guest" }));
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByRole("status", { name: "Guests" })).toHaveTextContent("0");
    expect(screen.getByRole("button", { name: "Guests: How many?" })).toBeInTheDocument();
  });
});

describe("SearchBarSection: dates", () => {
  async function openCalendar() {
    const user = renderBar();
    await user.click(screen.getByRole("button", { name: "Date: When?" }));
    return { user, calendar: screen.getByRole("dialog", { name: "When do you want to travel?" }) };
  }

  it("shows this month and the next side by side, with past days disabled", async () => {
    const { calendar } = await openCalendar();
    expect(within(calendar).getByRole("table", { name: "December 2026" })).toBeInTheDocument();
    expect(within(calendar).getByRole("table", { name: "January 2027" })).toBeInTheDocument();
    expect(within(calendar).getByRole("button", { name: "Sunday, December 20, 2026" })).toBeDisabled();
    expect(within(calendar).getByRole("button", { name: "Monday, December 21, 2026" })).toBeEnabled();
    expect(within(calendar).getByRole("button", { name: "Previous month" })).toBeDisabled();
  });

  it("shows each date once: the days of the next or previous month are left empty", async () => {
    const { calendar } = await openCalendar();
    const december = within(calendar).getByRole("table", { name: "December 2026" });
    const january = within(calendar).getByRole("table", { name: "January 2027" });
    expect(within(december).queryByRole("button", { name: /January 2, 2027/ })).not.toBeInTheDocument();
    expect(within(january).queryByRole("button", { name: /December 31, 2026/ })).not.toBeInTheDocument();
    expect(within(calendar).getAllByRole("button", { name: /January 2, 2027/ })).toHaveLength(1);
    expect(within(december).getAllByRole("button", { name: /December/ })).toHaveLength(31);
  });

  it("picks check-in and check-out, shows the nights, and fills the field on Continue", async () => {
    const { user, calendar } = await openCalendar();
    const continueButton = within(calendar).getByRole("button", { name: /^Continue/ });
    expect(continueButton).toBeDisabled();

    await user.click(within(calendar).getByRole("button", { name: "Friday, December 25, 2026" }));
    await user.click(within(calendar).getByRole("button", { name: "Thursday, December 31, 2026" }));
    expect(within(calendar).getByRole("button", { name: "Friday, December 25, 2026" })).toHaveAttribute("aria-pressed", "true");
    expect(continueButton).toHaveTextContent("Continue6 Nights");

    await user.click(continueButton);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Date: Dec 25 - Dec 31" })).toBeInTheDocument();

    await user.type(screen.getByLabelText("Location"), "Sylhet");
    await user.click(screen.getByRole("button", { name: "FIND" }));
    expect(screen.getByRole("status")).toHaveTextContent("Searching stays in Sylhet from 2026-12-25 to 2026-12-31…");
  });

  it("moves to later months and back, but not before this month", async () => {
    const { user, calendar } = await openCalendar();
    await user.click(within(calendar).getByRole("button", { name: "Next month" }));
    expect(within(calendar).getByRole("table", { name: "January 2027" })).toBeInTheDocument();
    expect(within(calendar).getByRole("table", { name: "February 2027" })).toBeInTheDocument();
    await user.click(within(calendar).getByRole("button", { name: "Previous month" }));
    expect(within(calendar).getByRole("table", { name: "December 2026" })).toBeInTheDocument();
  });

  it("clears the dates with Skip, and closes with the X button", async () => {
    const { user, calendar } = await openCalendar();
    await user.click(within(calendar).getByRole("button", { name: "Friday, December 25, 2026" }));
    await user.click(within(calendar).getByRole("button", { name: "Sunday, December 27, 2026" }));
    await user.click(within(calendar).getByRole("button", { name: /^Continue/ }));

    await user.click(screen.getByRole("button", { name: "Date: Dec 25 - Dec 27" }));
    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(screen.getByRole("button", { name: "Date: When?" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Date: When?" }));
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});