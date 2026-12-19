import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockPropertiesApi } from "@/test/mock-properties-api";
import { renderWithProviders } from "@/test/render";
import { LocationCombobox } from "./location-combobox";

function Harness({ initialValue = "", onKeyDown }: { initialValue?: string; onKeyDown?: () => void }) {
  const [value, setValue] = useState(initialValue);
  return (
    // The wrapper stands in for the dialog: it must not see the Escape that closes the list.
    <div onKeyDown={onKeyDown}>
      <label htmlFor="location">Location</label>
      <LocationCombobox id="location" value={value} onChange={setValue} onBlur={() => {}} />
      <button type="button">Elsewhere</button>
    </div>
  );
}

function setup(props: Parameters<typeof Harness>[0] = {}) {
  const user = userEvent.setup();
  renderWithProviders(<Harness {...props} />);
  return { user, input: screen.getByRole("combobox", { name: "Location" }) };
}

const optionNames = () =>
  within(screen.getByRole("listbox", { name: "Suggested places" }))
    .getAllByRole("option")
    .map((option) => option.textContent);

const locationCalls = (fetchMock: ReturnType<typeof mockPropertiesApi>) =>
  fetchMock.mock.calls.map(([input]) => String(input)).filter((url) => url.startsWith("/api/locations"));

let fetchMock: ReturnType<typeof mockPropertiesApi>;

beforeEach(() => {
  fetchMock = mockPropertiesApi();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LocationCombobox", () => {
  it("shows popular destinations when the empty field gets focus", async () => {
    const { user, input } = setup();
    expect(input).toHaveAttribute("aria-expanded", "false");

    await user.click(input);
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Popular destinations")).toBeInTheDocument();
    expect(optionNames()).toHaveLength(6);
  });

  it("narrows the list right away while typing", async () => {
    const { user, input } = setup();
    await user.type(input, "flo");
    expect(optionNames()).toEqual(["DestinDestin, Florida, United States", "MiamiMiami, Florida, United States"]);
    expect(screen.queryByText("Popular destinations")).not.toBeInTheDocument();
  });

  it("asks the TravelAPI once typing pauses, not on every keystroke", async () => {
    const { user, input } = setup();
    await user.type(input, "paris");

    expect(await screen.findByText("No stays listed here")).toBeInTheDocument();
    expect(optionNames()).toEqual(["ParisParis, Île-de-France, FranceNo stays listed here"]);
    expect(locationCalls(fetchMock)).toEqual(["/api/locations?q=paris"]);
  });

  it("picks a suggestion with the arrow keys and Enter", async () => {
    const { user, input } = setup();
    await user.type(input, "d");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(input).toHaveAttribute("aria-activedescendant", screen.getAllByRole("option")[1]!.id);
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{Enter}");
    expect(input).toHaveValue("Dhaka");
    expect(input).toHaveAttribute("aria-expanded", "false");
  });

  it("wraps around with ArrowUp", async () => {
    const { user, input } = setup();
    await user.type(input, "d");
    await user.keyboard("{ArrowUp}{Enter}");
    expect(input).toHaveValue("Dhaka");
  });

  it("picks a suggestion with the mouse", async () => {
    const { user, input } = setup();
    await user.click(input);
    await user.click(screen.getByRole("option", { name: /^Bali/ }));
    expect(input).toHaveValue("Bali");
    expect(input).toHaveFocus();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes the list on Escape without passing the key on; the next Escape is passed on", async () => {
    const onKeyDown = vi.fn();
    const { user, input } = setup({ onKeyDown });
    await user.click(input);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onKeyDown).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it("lets any text be typed when nothing matches", async () => {
    const { user, input } = setup();
    await user.type(input, "Kyoto");
    expect(await screen.findByText("No matching places yet. Try the full name, e.g. Dhaka.")).toBeInTheDocument();
    expect(input).toHaveValue("Kyoto");
  });

  it("still shows popular destinations when the lookup fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 502 })));
    const { user, input } = setup();
    await user.type(input, "de");

    expect(
      await screen.findByText("Live suggestions are unavailable right now. You can still type any place."),
    ).toBeInTheDocument();
    expect(optionNames()).toEqual(["DestinDestin, Florida, United States"]);
  });

  it("closes when focus leaves, and doesn't look anything up while closed", async () => {
    const { user, input } = setup({ initialValue: "Dhaka" });
    expect(locationCalls(fetchMock)).toEqual([]);

    await user.click(input);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});