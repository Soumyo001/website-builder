import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { createSection } from "@/lib/registry/section-registry";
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

describe("SearchBarSection", () => {
  it("renders location, date and guests fields and the search button", () => {
    render(<SearchBarSection section={section} mode="preview" />);
    expect(screen.getByLabelText("Location")).toHaveAttribute("placeholder", "Where to?");
    expect(screen.getByLabelText("Date")).toHaveAttribute("placeholder", "When?");
    expect(screen.getByLabelText("Guests")).toHaveDisplayValue("How many?");
    expect(screen.getByRole("button", { name: "FIND" })).toBeInTheDocument();
  });

  it("switches the date field to a date picker while focused", async () => {
    const user = userEvent.setup();
    render(<SearchBarSection section={section} mode="preview" />);
    const date = screen.getByLabelText("Date");
    expect(date).toHaveAttribute("type", "text");
    await user.click(date);
    expect(date).toHaveAttribute("type", "date");
    await user.tab();
    expect(date).toHaveAttribute("type", "text");
  });

  it("handles a search in preview without leaving the page", async () => {
    const user = userEvent.setup();
    render(<SearchBarSection section={section} mode="preview" />);
    await user.type(screen.getByLabelText("Location"), "Sylhet");
    await user.click(screen.getByRole("button", { name: "FIND" }));
    expect(screen.getByRole("status")).toHaveTextContent("Searching stays in Sylhet");
  });

  it("is inert inside the editor", () => {
    render(<SearchBarSection section={section} mode="editor" />);
    expect(screen.getByRole("search", { hidden: true })).toHaveAttribute("inert");
  });
});