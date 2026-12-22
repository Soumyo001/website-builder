import { expect, test, type Locator, type Page } from "@playwright/test";
import { fakeLocationSuggestions, fakePropertiesResponse } from "../test/fixtures/places";

/** Answers /api/properties and /api/locations from the fixtures, so no TravelAPI calls are made. */
async function stubPropertyData(page: Page) {
  await page.route("**/api/properties?*", (route) =>
    route.fulfill({ json: fakePropertiesResponse(new URL(route.request().url()).searchParams) }),
  );
  await page.route("**/api/locations?*", (route) =>
    route.fulfill({ json: fakeLocationSuggestions(new URL(route.request().url()).searchParams) }),
  );
  await page.route("https://images.test/**", (route) => route.abort()); // fixture photos → placeholder
}

/** Drags with the real mouse, in small steps, the way a person would. */
async function drag(page: Page, from: Locator, to: { x: number; y: number }) {
  const box = await from.boundingBox();
  if (!box) throw new Error("Drag source is not visible");
  await page.mouse.move(box.x + box.width / 2, box.y + Math.min(box.height / 2, 24));
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 10, box.y + 30, { steps: 5 }); // past dnd-kit's 6px threshold
  await page.mouse.move(to.x, to.y, { steps: 20 });
  await page.mouse.move(to.x, to.y + 2, { steps: 2 });
  await page.mouse.up();
}

/** Drags an Add Element tile to the bottom of the canvas. */
async function dragFromPanel(page: Page, label: string) {
  const viewport = await page.getByTestId("canvas-viewport").boundingBox();
  if (!viewport) throw new Error("Canvas is not visible");
  const target = { x: viewport.x + viewport.width / 2, y: Math.min(viewport.y + viewport.height - 30, 860) };
  await drag(page, page.getByLabel(new RegExp(`^${label}\\. Drag onto the canvas`)), target);
}

interface TilesSettings {
  location: string;
  filter: string;
  view: "Row View" | "Slider View" | "List View";
  perRow: number;
  total: number;
}

function preferencesModal(page: Page) {
  return page.getByRole("dialog", { name: "Property Listing Preferences" });
}

async function fillPreferences(page: Page, settings: TilesSettings) {
  const modal = preferencesModal(page);
  await modal.getByRole("combobox", { name: /Location/ }).fill(settings.location);
  await modal.getByLabel("Filter").selectOption({ label: settings.filter });
  await modal.getByText(settings.view, { exact: true }).click();
  await modal.getByLabel("Tiles Per Row").fill(String(settings.perRow));
  await modal.getByLabel("Total Tiles").fill(String(settings.total));
  await modal.getByRole("button", { name: "Apply" }).click();
  await expect(modal).toBeHidden();
}

async function expectPreferences(page: Page, settings: TilesSettings) {
  const modal = preferencesModal(page);
  await expect(modal.getByRole("combobox", { name: /Location/ })).toHaveValue(settings.location);
  await expect(modal.getByLabel("Filter").locator("option:checked")).toHaveText(settings.filter);
  await expect(modal.getByRole("radio", { name: settings.view })).toBeChecked();
  await expect(modal.getByLabel("Tiles Per Row")).toHaveValue(String(settings.perRow));
  await expect(modal.getByLabel("Total Tiles")).toHaveValue(String(settings.total));
}

function tilesSections(page: Page) {
  return page.getByTestId("canvas").getByRole("group", { name: "Property Tiles section" });
}

async function headings(scope: Locator | Page) {
  return scope.getByRole("heading", { level: 2 }).allTextContents();
}

/** Selects a section by clicking its heading, then clicks a toolbar action. */
async function sectionAction(section: Locator, action: string) {
  await section.getByRole("heading", { level: 2 }).click();
  await section.getByRole("toolbar").getByRole("button", { name: action, exact: true }).click();
}

const DESTIN: TilesSettings = { location: "Destin", filter: "Price: Low to High", view: "Row View", perRow: 2, total: 4 };
const DHAKA: TilesSettings = { location: "Dhaka", filter: "Rating", view: "List View", perRow: 3, total: 3 };

test("building, saving and previewing a page, start to finish", async ({ page }) => {
  await stubPropertyData(page);
  const canvas = page.getByTestId("canvas");

  await test.step("1. Open the Website Builder dashboard", async () => {
    await page.goto("/");
    await expect(page.getByRole("complementary", { name: "Add Element" })).toBeVisible();
    await expect(page.getByTestId("canvas-empty")).toBeVisible();
  });

  await test.step("2-3. Drag Property Tiles onto the canvas; the preferences modal opens", async () => {
    await dragFromPanel(page, "Property Tiles");
    await expect(preferencesModal(page)).toBeVisible();
  });

  await test.step("4-5. Configure it and apply; matching cards appear", async () => {
    await fillPreferences(page, DESTIN);
    const destin = tilesSections(page).first();
    await expect(destin.getByRole("heading", { level: 2 })).toHaveText("Stays in Destin");
    await expect(destin.getByRole("article")).toHaveCount(4); // Total Tiles
    await expect(destin.getByText(/^\$\d+$/)).toHaveText(["$128", "$207", "$245", "$285"]); // low → high
    await expect(destin.locator('[data-view="row"]')).toHaveCSS("grid-template-columns", /^\S+ \S+$/); // 2 per row
  });

  await test.step("6. Add another Property Tiles section, configured differently", async () => {
    await dragFromPanel(page, "Property Tiles");
    await fillPreferences(page, DHAKA);
    const dhaka = tilesSections(page).nth(1);
    await expect(dhaka.getByRole("heading", { level: 2 })).toHaveText("Stays in Dhaka");
    await expect(dhaka.locator('[data-view="list"]').getByRole("article")).toHaveCount(3);
    await expect(tilesSections(page).first().getByRole("article")).toHaveCount(4); // first one unchanged
  });

  await test.step("7. Reopen each section's settings: values are independent and preserved", async () => {
    for (const [index, settings] of [DESTIN, DHAKA].entries()) {
      await sectionAction(tilesSections(page).nth(index), "Edit settings");
      await expectPreferences(page, settings);
      await preferencesModal(page).getByRole("button", { name: "Close", exact: true }).click();
      await expect(preferencesModal(page)).toBeHidden();
    }
  });

  await test.step("8a. Reorder sections by dragging", async () => {
    const first = await tilesSections(page).first().boundingBox();
    await drag(page, tilesSections(page).nth(1).getByRole("heading", { level: 2 }), { x: first!.x + first!.width / 2, y: first!.y + 10 });
    await expect.poll(() => headings(canvas)).toEqual(["Stays in Dhaka", "Stays in Destin"]);
  });

  await test.step("8b. Duplicate, move, hide/show and delete", async () => {
    await sectionAction(tilesSections(page).first(), "Duplicate"); // Dhaka, Dhaka copy, Destin
    await expect(tilesSections(page)).toHaveCount(3);

    await sectionAction(tilesSections(page).nth(1), "Move down"); // Dhaka, Destin, Dhaka copy
    await expect.poll(() => headings(canvas)).toEqual(["Stays in Dhaka", "Stays in Destin", "Stays in Dhaka"]);
    await sectionAction(tilesSections(page).nth(2), "Move up"); // and back again
    await sectionAction(tilesSections(page).nth(1), "Move down");

    const copy = tilesSections(page).nth(2);
    await sectionAction(copy, "Hide section");
    await expect(canvas.getByText("Hidden in preview")).toHaveCount(1);
    await sectionAction(copy, "Show section");
    await expect(canvas.getByText("Hidden in preview")).toHaveCount(0);
    await sectionAction(copy, "Hide section"); // stays hidden for the Preview check

    await sectionAction(tilesSections(page).nth(1), "Duplicate"); // a throwaway copy of Destin…
    await expect(tilesSections(page)).toHaveCount(4);
    const confirmDelete = page.getByRole("alertdialog", { name: "Delete this section?" });
    await sectionAction(tilesSections(page).nth(2), "Delete"); // asks first: Cancel keeps it
    await confirmDelete.getByRole("button", { name: "Cancel" }).click();
    await expect(confirmDelete).toBeHidden();
    await expect(tilesSections(page)).toHaveCount(4);
    await sectionAction(tilesSections(page).nth(2), "Delete"); // …and confirmed, it's deleted
    await confirmDelete.getByRole("button", { name: "Delete" }).click();
    await expect(tilesSections(page)).toHaveCount(3);
    await expect.poll(() => headings(canvas)).toEqual(["Stays in Dhaka", "Stays in Destin", "Stays in Dhaka"]);
  });

  await test.step("9. Save, refresh, and everything is still there", async () => {
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByTestId("save-status")).toHaveText(/Saved at/);

    await page.reload();
    await expect(tilesSections(page)).toHaveCount(3);
    await expect.poll(() => headings(canvas)).toEqual(["Stays in Dhaka", "Stays in Destin", "Stays in Dhaka"]);
    await expect(canvas.getByText("Hidden in preview")).toHaveCount(1);
    await sectionAction(tilesSections(page).nth(1), "Edit settings");
    await expectPreferences(page, DESTIN);
    await preferencesModal(page).getByRole("button", { name: "Close", exact: true }).click();
  });

  await test.step("10. Preview shows only visible content, with no editor controls", async () => {
    await page.getByRole("link", { name: "Preview" }).click();
    await expect(page).toHaveURL(/\/preview$/);
    const main = page.getByRole("main");
    await expect.poll(() => headings(main)).toEqual(["Stays in Dhaka", "Stays in Destin"]); // hidden copy left out
    await expect(main.getByRole("article")).toHaveCount(3 + 4);
    await expect(page.getByRole("complementary", { name: "Add Element" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Save" })).toBeHidden();
    await expect(page.getByRole("toolbar")).toHaveCount(0);
    await expect(page.getByRole("group", { name: / section$/ })).toHaveCount(0);

    await page.getByRole("link", { name: "Back to editor" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(tilesSections(page)).toHaveCount(3);
  });

  await test.step("11. Switch between desktop, tablet and mobile canvas sizes", async () => {
    const viewport = page.getByTestId("canvas-viewport");
    await page.getByRole("button", { name: "Tablet view" }).click();
    await expect(viewport).toHaveCSS("max-width", "768px");
    await page.getByRole("button", { name: "Mobile view" }).click();
    await expect(viewport).toHaveCSS("max-width", "390px");
    await expect(tilesSections(page).nth(1).locator('[data-view="row"]')).toHaveCSS("grid-template-columns", /^\S+$/); // 1 column
    await page.getByRole("button", { name: "Desktop view" }).click();
    await expect(viewport).toHaveCSS("max-width", "100%");
  });
});

test("Hero Banner and Search Bar can be dragged in and edited", async ({ page }) => {
  await stubPropertyData(page);
  await page.goto("/");

  await dragFromPanel(page, "Hero Banner");
  await dragFromPanel(page, "Search Bar");
  const canvas = page.getByTestId("canvas");
  await expect(canvas.getByRole("group", { name: "Hero Banner section" })).toBeVisible();
  await expect(canvas.getByRole("group", { name: "Search Bar section" }).getByRole("button", { name: /search/i })).toBeVisible();

  const hero = canvas.getByRole("group", { name: "Hero Banner section" });
  await hero.getByRole("heading", { level: 1 }).click();
  await hero.getByRole("toolbar").getByRole("button", { name: "Edit settings" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Heading", exact: true }).fill("Welcome to Cox's Bazar");
  await dialog.getByRole("button", { name: "Apply" }).click();
  await expect(hero.getByRole("heading", { level: 1 })).toHaveText("Welcome to Cox's Bazar");

  // Undo and redo the edit, with the keyboard and with the top bar buttons.
  await page.keyboard.press("ControlOrMeta+z");
  await expect(hero.getByRole("heading", { level: 1 })).not.toHaveText("Welcome to Cox's Bazar");
  await page.getByRole("button", { name: "Redo" }).click();
  await expect(hero.getByRole("heading", { level: 1 })).toHaveText("Welcome to Cox's Bazar");
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("button", { name: "Undo" }).click(); // removes the Search Bar too
  await expect(canvas.getByRole("group", { name: "Search Bar section" })).toHaveCount(0);
});

test("Text section: drag in, write, edit and preview", async ({ page }) => {
  await page.goto("/");
  await dragFromPanel(page, "Text");

  // The settings open right away, so the text can be written straight after dropping.
  const dialog = page.getByRole("dialog", { name: "Text settings" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("textbox", { name: /Text/ }).fill("Welcome to Sylhet.\n\nTea gardens and green hills.");
  await dialog.getByText("Center", { exact: true }).click();
  await expect(dialog.getByRole("radio", { name: "Center" })).toBeChecked();
  await dialog.getByRole("button", { name: "Apply" }).click();
  await expect(dialog).toBeHidden();

  const text = page.getByTestId("canvas").getByRole("group", { name: "Text section" });
  await expect(text.locator("p")).toHaveText(["Welcome to Sylhet.", "Tea gardens and green hills."]);
  await expect(text.locator("p").first()).toHaveCSS("text-align", "center");

  // Left-aligned text starts at the section's edge, in line with the other sections.
  const textEdge = async () => (await text.locator("p").first().boundingBox())!.x;
  const sectionEdge = async () => (await text.locator("section").boundingBox())!.x;
  await text.locator("p").first().click();
  await text.getByRole("toolbar").getByRole("button", { name: "Edit settings" }).click();
  await dialog.getByText("Left", { exact: true }).click();
  await dialog.getByRole("button", { name: "Apply" }).click();
  await expect.poll(async () => Math.round((await textEdge()) - (await sectionEdge()))).toBe(32); // px-8 padding

  // Edit it again from the toolbar.
  await text.locator("p").first().click();
  await text.getByRole("toolbar").getByRole("button", { name: "Edit settings" }).click();
  await expect(dialog.getByRole("textbox", { name: /Text/ })).toHaveValue("Welcome to Sylhet.\n\nTea gardens and green hills.");
  await dialog.getByRole("combobox", { name: "Size" }).selectOption({ label: "Large" });
  await dialog.getByRole("button", { name: "Apply" }).click();
  await expect(text.locator("p").first()).toHaveCSS("font-size", "20px"); // Large, on a desktop-wide canvas

  await page.getByRole("link", { name: "Preview" }).click();
  await expect(page).toHaveURL(/\/preview$/);
  await expect(page.getByRole("main").locator("p")).toHaveText(["Welcome to Sylhet.", "Tea gardens and green hills."]);
});

test("exporting a page to a file and importing it back", async ({ page }) => {
  await stubPropertyData(page);
  await page.goto("/");
  await dragFromPanel(page, "Hero Banner");
  await dragFromPanel(page, "Search Bar");
  const canvas = page.getByTestId("canvas");
  const sections = canvas.getByRole("group", { name: / section$/ });
  await expect(sections).toHaveCount(2);

  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export page" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^website-builder-page-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await download.path();

  // Start again from an empty page, then bring the exported page back.
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByTestId("canvas-empty")).toBeVisible();

  await page.getByLabel("Page file to import").setInputFiles(file);
  await expect(page.getByText("Imported 2 sections. Undo brings back the previous page.")).toBeVisible();
  await expect(sections).toHaveCount(2);
  await expect(canvas.getByRole("group", { name: "Hero Banner section" })).toBeVisible();
  await expect(canvas.getByRole("group", { name: "Search Bar section" })).toBeVisible();
});

test("location suggestions while typing", async ({ page }) => {
  await stubPropertyData(page);
  await page.goto("/");
  await dragFromPanel(page, "Property Tiles");
  const modal = preferencesModal(page);
  const location = modal.getByRole("combobox", { name: /Location/ });
  const suggestions = modal.getByRole("listbox", { name: "Suggested places" });

  await location.click();
  await expect(modal.getByText("Popular destinations")).toBeVisible();

  // Escape closes the list first; the dialog stays open.
  await page.keyboard.press("Escape");
  await expect(suggestions).toBeHidden();
  await expect(modal).toBeVisible();

  // A place the service knows but has no stays for is flagged before applying.
  await location.fill("Paris");
  await expect(suggestions.getByRole("option", { name: /^Paris/ })).toContainText("No stays listed here");

  // The first letters already suggest popular places; pick one with the keyboard.
  await location.fill("dh");
  await expect(suggestions.getByRole("option")).toHaveText([/^Dhaka/]);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(location).toHaveValue("Dhaka");
  await expect(suggestions).toBeHidden();
  await expect(modal).toBeVisible(); // Enter picked the place; it didn't submit the form

  await modal.getByRole("button", { name: "Apply" }).click();
  await expect(modal).toBeHidden();
  await expect(tilesSections(page).first().getByRole("heading", { level: 2 })).toHaveText("Stays in Dhaka");
});

test("search bar: picking a place, guests and dates on the visitor's page", async ({ page }) => {
  await stubPropertyData(page);
  await page.clock.setFixedTime(new Date(2026, 11, 21, 10)); // "today" is Dec 21, 2026
  await page.goto("/");
  await dragFromPanel(page, "Search Bar");
  await page.getByRole("link", { name: "Preview" }).click();
  await expect(page).toHaveURL(/\/preview$/);

  // Guests: a popup under the field with − and +, saved with Save.
  await page.getByRole("button", { name: "Guests: Select Guest" }).click();
  const guests = page.getByRole("dialog", { name: "Guests" });
  await guests.getByRole("button", { name: "More guests" }).click();
  await guests.getByRole("button", { name: "More guests" }).click();
  await expect(guests.getByRole("status", { name: "Guests" })).toHaveText("2");
  await guests.getByRole("button", { name: "Save" }).click();
  await expect(guests).toBeHidden();
  await expect(page.getByRole("button", { name: "Guests: 2 Guests" })).toBeVisible();

  // Dates: two months side by side; check-in, check-out, then Continue.
  await page.getByRole("button", { name: "Date: Enter Date" }).click();
  const calendar = page.getByRole("dialog", { name: "When do you want to travel?" });
  await expect(calendar.getByRole("table")).toHaveCount(2);
  await expect(calendar.getByRole("button", { name: "Sunday, December 20, 2026" })).toBeDisabled();
  await calendar.getByRole("button", { name: "Friday, December 25, 2026" }).click();
  await calendar.getByRole("button", { name: "Thursday, December 31, 2026" }).click();
  await expect(calendar.getByRole("button", { name: /^Continue/ })).toHaveText("Continue6 Nights");
  await calendar.getByRole("button", { name: /^Continue/ }).click();
  await expect(calendar).toBeHidden();
  await expect(page.getByRole("button", { name: "Date: Dec 25 - Dec 31" })).toBeVisible();

  // Location: the same suggestions as the preferences form; pick one with the keyboard.
  const location = page.getByRole("combobox", { name: "Location" });
  await location.fill("dest");
  await expect(page.getByRole("listbox", { name: "Suggested places" }).getByRole("option").first()).toContainText("Destin");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(location).toHaveValue("Destin");
  await page.getByRole("button", { name: "SEARCH" }).click();
  await expect(page.getByRole("status")).toHaveText("Searching stays in Destin from 2026-12-25 to 2026-12-31 for 2 guests…");
});

test("slider view: arrows only, same-width cards, and the page never scrolls sideways", async ({ page }) => {
  await stubPropertyData(page);
  await page.route("**/api/properties?*", (route) => {
    const data = fakePropertiesResponse(new URL(route.request().url()).searchParams);
    data.items[0] = { ...data.items[0]!, title: "LUX,Hot Tub,ATV,Hiking,Pickleball,Firepit,Arcade" };
    return route.fulfill({ json: data });
  });
  await page.goto("/");
  await dragFromPanel(page, "Property Tiles");
  await fillPreferences(page, { location: "Destin", filter: "Rating", view: "Slider View", perRow: 3, total: 9 });

  const pageScrollsSideways = () =>
    page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  const track = page.locator('[data-view="slider"]');
  const previous = page.getByRole("button", { name: "Previous properties" });
  const next = page.getByRole("button", { name: "Next properties" });

  await expect(track.getByRole("article")).toHaveCount(9);
  await expect(track).toHaveCSS("scrollbar-width", "none");
  expect(await pageScrollsSideways()).toBe(false);

  // Every card is the same width, on every device size.
  const cardWidths = () =>
    track.getByRole("article").evaluateAll((cards) => cards.map((card) => Math.round(card.getBoundingClientRect().width)));
  for (const device of ["Desktop view", "Tablet view", "Mobile view"]) {
    await page.getByRole("button", { name: device }).click();
    await expect.poll(async () => new Set(await cardWidths()).size, { message: device }).toBe(1);
  }
  await page.getByRole("button", { name: "Desktop view" }).click();

  // The arrows sit under the cards, so the heading stays close to them. Both are measured at the
  // same moment, and again until the canvas has finished resizing after the device switch.
  const arrowsBelowCards = () =>
    track.evaluate((el) => {
      const arrow = el.parentElement!.querySelector('[aria-label="Next properties"]')!;
      return arrow.getBoundingClientRect().top >= el.getBoundingClientRect().bottom;
    });
  await expect.poll(arrowsBelowCards).toBe(true);

  // The arrows move the slider.
  await expect(previous).toBeDisabled();
  await next.click();
  await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect(previous).toBeEnabled();

  // Slides scrolled out of view must not make the visitor's page wider either.
  await page.getByRole("link", { name: "Preview" }).click();
  await expect(page).toHaveURL(/\/preview$/);
  await expect(page.locator('[data-view="slider"]').getByRole("article")).toHaveCount(9);
  expect(await pageScrollsSideways()).toBe(false);
});


test("2 and 3 column layouts: drop sections in, move them around, save and preview", async ({ page }) => {
  await stubPropertyData(page);
  await page.goto("/");
  const canvas = page.getByTestId("canvas");
  const columnsSection = canvas.getByRole("group", { name: "2 Columns section" });
  const column = (n: number) => columnsSection.getByRole("region", { name: `Column ${n}` });
  const sectionsIn = (scope: Locator) =>
    scope.getByRole("group").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
  const pageLevel = () =>
    canvas.evaluate((el) =>
      [...el.querySelectorAll('[role="group"]')]
        .filter((group) => !group.parentElement?.closest('[role="region"]'))
        .map((group) => group.getAttribute("aria-label")),
    );
  const middleOf = async (locator: Locator, dy = 0) => {
    const box = (await locator.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 + dy };
  };
  const tile = (label: string) => page.getByLabel(new RegExp(`^${label}\\. Drag onto the canvas`));

  await test.step("1. Drop a 2 Columns layout: two empty drop areas", async () => {
    await dragFromPanel(page, "2 Columns");
    await expect(column(1)).toContainText("Drop elements here");
    await expect(column(2)).toContainText("Drop elements here");
  });

  await test.step("2. Drop elements from the panel into each column", async () => {
    await drag(page, tile("Hero Banner"), await middleOf(column(2)));
    await expect(column(2).getByRole("group", { name: "Hero Banner section" })).toBeVisible();

    await drag(page, tile("Text"), await middleOf(column(1)));
    const dialog = page.getByRole("dialog", { name: "Text settings" });
    await dialog.getByRole("textbox", { name: /Text/ }).fill("Written inside the left column");
    await dialog.getByRole("button", { name: "Apply" }).click();
    await expect(column(1)).toContainText("Written inside the left column");
  });

  await test.step("3. Move a section from the page into a column, and one out of a column", async () => {
    await dragFromPanel(page, "Search Bar");
    expect(await pageLevel()).toEqual(["2 Columns section", "Search Bar section"]);

    const searchBar = canvas.getByRole("group", { name: "Search Bar section" });
    const left = (await column(1).boundingBox())!;
    await drag(page, searchBar, { x: left.x + left.width / 2, y: left.y + left.height - 12 });
    expect(await sectionsIn(column(1))).toEqual(["Text section", "Search Bar section"]);
    expect(await pageLevel()).toEqual(["2 Columns section"]);

    const viewport = (await page.getByTestId("canvas-viewport").boundingBox())!;
    const grid = (await columnsSection.boundingBox())!;
    await drag(page, column(2).getByRole("group", { name: "Hero Banner section" }), {
      x: viewport.x + viewport.width / 2,
      y: grid.y + grid.height + 40,
    });
    expect(await pageLevel()).toEqual(["2 Columns section", "Hero Banner section"]);
    await expect(column(2)).toContainText("Drop elements here");
  });

  await test.step("4. Columns can't be dropped inside columns", async () => {
    await drag(page, tile("3 Columns"), await middleOf(column(2)));
    await expect(column(2)).toContainText("Drop elements here");
    await expect(canvas.getByRole("group", { name: "3 Columns section" })).toHaveCount(1);
    expect(await pageLevel()).toContain("3 Columns section");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(canvas.getByRole("group", { name: "3 Columns section" })).toHaveCount(0);
  });

  await test.step("5. Save, refresh, and the columns keep their sections", async () => {
    await page.getByRole("button", { name: "Save" }).click();
    await page.reload();
    await expect.poll(() => sectionsIn(column(1))).toEqual(["Text section", "Search Bar section"]);
    expect(await pageLevel()).toEqual(["2 Columns section", "Hero Banner section"]);
  });

  await test.step("6. Preview: side by side on desktop, no drop areas", async () => {
    await page.getByRole("link", { name: "Preview" }).click();
    const grid = page.getByTestId("columns-grid");
    await expect(grid).toContainText("Written inside the left column");
    await expect(grid).toHaveCSS("grid-template-columns", /^\S+ \S+$/);
    await expect(page.getByRole("main")).not.toContainText("Drop elements here");
    await page.getByRole("link", { name: "Back to editor" }).click();
  });

  await test.step("7. Mobile canvas: the columns stack", async () => {
    await page.getByRole("button", { name: "Mobile view" }).click();
    await expect(canvas.getByTestId("columns-grid")).toHaveCSS("grid-template-columns", /^\S+$/);
  });
});