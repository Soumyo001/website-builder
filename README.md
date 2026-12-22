# Website Builder (Next.js)

A mini drag-and-drop website builder: drag sections from the **Add Element** panel onto a canvas,
configure them, reorder them, save the layout, and preview the page as a visitor would see it.

## Getting started

Requires Node.js 22+ (developed on Node 24).

```bash
npm install
cp .env.example .env.local   # then fill in the TravelAPI settings
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server on http://localhost:3000 (the editor; Preview is at `/preview`) |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit and component tests (Vitest + React Testing Library) |
| `npm run test:e2e` | End-to-end tests in a real browser (Playwright). First time only: `npx playwright install chromium` |

## Technology choices

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript (strict, plus `noUncheckedIndexedAccess`, `noImplicitReturns`, etc.) | Pages and the server-side Route Handler that calls the TravelAPI live in one project. |
| Drag and drop | `@dnd-kit/core`, `@dnd-kit/sortable` | One `DndContext` covers both panel → canvas drops and in-canvas sorting. Keyboard and touch sensors plus screen-reader announcements are built in. `react-beautiful-dnd` is deprecated, and native HTML5 DnD has no touch or keyboard support. |
| State management | Zustand | Minimal global store without a provider. Selector subscriptions avoid re-rendering the whole canvas, and actions are plain functions that are easy to unit test. |
| Server state | TanStack Query | Loading, error and empty states for property data, request caching keyed by section settings, manual retry. |
| Forms & validation | react-hook-form + Zod | One schema is the source of truth for validation and inferred types. `isValid` drives the disabled state of Apply. |
| Styling | Tailwind CSS v4, shadcn/ui (`base-nova` style, built on Base UI primitives), lucide-react icons | Fast, consistent styling. Base UI's Dialog gives an accessible modal (focus trap, Esc, aria). The component source lives in the repo. |
| Testing | Vitest, React Testing Library, jsdom; Playwright | Vitest is fast and ESM-native, with a Jest-compatible API, and compiles TSX natively, so `@vitejs/plugin-react` isn't needed (it also conflicts with the Babel version that shadcn's CLI depends on). RTL tests behaviour the way a user experiences it. Playwright covers what jsdom can't: real mouse drag and drop, real layout (grid columns, canvas widths) and a real page refresh. See [Testing](#testing). |
| Property data | Company TravelAPI, called by the Route Handler `/api/properties` | Real listings instead of seeded mock data, as agreed in advance. See [Property data](#property-data-travelapi). |
| Persistence | Browser `localStorage` (key `website-builder:layout`) | See [Save, reload and Preview](#save-reload-and-preview). |

> ESLint is pinned to v9 because `eslint-config-next` 16's plugins don't support ESLint 10 yet.

## Data model

```ts
// lib/types/section.ts
interface SectionSettingsMap {
  "hero-banner": HeroBannerSettings;      // heading, subheading, backgroundImage, ctaLabel, ctaHref
  "search-bar": SearchBarSettings;        // field placeholders + button label
  "property-tiles": PropertyTilesSettings; // location, sort, viewType, tilesPerRow, totalTiles
  text: TextSettings;                      // text, align (left/center/right), size (sm/base/lg)
  "two-columns": ColumnsSettings;          // gap, align (top/middle/bottom), columns: ContentSection[][]
  "three-columns": ColumnsSettings;
}

type Section = { id: string; type: SectionType; hidden: boolean; settings: SectionSettingsMap[type] };
// (a discriminated union on `type`: checking the type narrows the settings)

type ContentSection = Section<Exclude<SectionType, "two-columns" | "three-columns">>;
// what may sit inside a column: every section except Columns, so columns are never nested

interface PageLayout { version: 1; savedAt: string; sections: Section[] } // array order = page order
```

- **Identity:** every section gets a `crypto.randomUUID()` id. Duplicating deep-clones the settings and assigns a new id (for a Columns section, also to every section inside it), so copies are fully independent.
- **Columns hold sections.** A 2 Columns or 3 Columns section keeps one list of sections per column in its settings, so the page is a small tree with one level of nesting. Ids are unique across the whole tree, and `lib/section-tree.ts` finds, adds, moves and replaces sections anywhere in it without mutating it.
- **Settings live on the section.** Two Property Tiles sections each own their own settings object, so updating one can never affect the other.
- **Validation:** each section type's settings are described by a Zod schema (`components/sections/<type>/schema.ts`), which provides both the TypeScript type (`z.infer`) and runtime validation when loading a saved layout.
- **Property Tiles:** `location: ""` means "not configured yet" (dropped, but the preferences form hasn't been applied). `sort: null` means no sort selected. Tiles Per Row is 1–6 and Total Tiles is 1–24.
- **Property data** has its own contract in `lib/types/property.ts`: `Property` (id, title, type, price, image, rating out of 10, reviewCount, bedrooms, baths, guests, areaSqFt, stars, areas, distance, highlight, isNew, amenities, provider, dealUrl, plus location and country; anything the service doesn't send is `null` or empty) and `PropertiesResponse` (`{ place, items, total }`). The browser validates every response against these Zod schemas.

### Section registry (extensibility)

`lib/registry/section-registry.ts` maps each `SectionType` to a `SectionDefinition`:

| Field | Purpose |
|---|---|
| `palette` | label, icon, group and order in the Add Element panel |
| `settingsSchema` / `createDefaultSettings` | validation and defaults for a new section |
| `Renderer` | renders the section (`mode: "editor" \| "preview"`) |
| `SettingsDialog` | opened by the toolbar's Edit settings action |
| `openSettingsOnDrop` | e.g. Property Tiles opens its preferences modal right after dropping, Text its settings |

The registry's type is a mapped type over `SectionType`, so forgetting a definition is a compile error.
The dashboard, canvas and persistence code only talk to the registry. **To add a new section type:**
create `components/sections/<new-type>/` (schema, renderer, definition), add one key to
`SectionSettingsMap`, and add one line to the registry. No dashboard or canvas changes needed. The Text section was added exactly this way; the only other change was removing its greyed-out
tile from the list of elements that aren't available yet (`lib/registry/palette.ts`).
Every new
type can also be dropped into columns without further changes.

## Property data (TravelAPI)

> Property data comes from the TravelAPI. The API addresses are not in this README:
> they live in `.env.local` (see `.env.example`).

The browser only ever calls our own `GET /api/properties?location=&sort=&limit=`, which returns
`{ place, items, total }`. The route does the rest on the server, because the TravelAPI needs an
`Origin` header that browsers aren't allowed to set, and its address stays private that way:

1. **Location lookup:** the typed place → the service's location slug (e.g. `usa/florida/destin`).
   An unknown place, or one the service has no slug for, is an empty result ("No properties found").
2. **Category details:** the slug with `/` replaced by `:`, with `items=1` and the `Origin` header,
   returns the place's name and up to 24 properties.
3. **Conversion:** each item becomes our `Property`. Each item is checked with Zod, so a malformed one
   is skipped instead of breaking the section.

| Property field | From the TravelAPI |
|---|---|
| title, type, price | `PropertyName`, `PropertyType`, `Price` (no currency is sent; shown as USD per night) |
| location | the area from the item's display name ("Gulshan, …" → "Gulshan"), plus its country |
| rating, reviews | `ReviewScore` (out of 10) with a word for it (Exceptional, Fabulous, Excellent, Very Good, Good, Average), `Counts.Reviews`. Left out when there are no reviews |
| bedrooms, baths, guests, size | `Counts.Bedroom`, `Counts.Bathroom`, `Counts.Occupancy`, `RoomSize` in ft² (each left out when missing) |
| stars | `StarRating`, shown as ★ before the type |
| areas, distance | the last two of `GeoInfo.Categories` below country and state ("Orlando · Windsor Hills"), `DistanceFromCenter` |
| photo badge, New | `PropertyHighlight` ("Highly Rated", "Price Dropped", …) as a pill on the photo; "New Property" becomes a green **New** tag instead |
| amenities | `TopListedAmenities`: two as chips, all of them behind the **…** button |
| booking site, deal link | `Feed` (12 Vrbo, 11 Booking.com, 24 Expedia) for the logo, `Partner.URL` (http(s) only) for VIEW DEAL |
| image | `FeatureImage`: a file name and an opaque token each have their own base URL. A placeholder is shown if there's no photo or it fails to load |

- **Sorting and Total Tiles:** the TravelAPI has no sorting or paging and always returns the first
  24 properties of a place. Our route sorts those and then applies Total Tiles.
- **Caching:** each place's properties are kept in server memory for 5 minutes, keyed by place, so
  changing a section's sort, view or Total Tiles is instant. Sections asking for the same place at
  the same moment share one lookup, and failures are not cached.
- **Errors:** each TravelAPI call times out after 10 s. A timeout returns 504; any other failure
  returns 502 with a friendly message. Details go to the server log, never to the browser. Add
  `?mockError` to the editor or preview URL to see the error state on purpose.
- **Location suggestions:** `GET /api/locations?q=` runs the same location lookup for the
  preferences form and returns the best match (the TravelAPI gives one match, not a list) with its
  full name and whether it has stays. Lookups are cached for 5 minutes, "not found" included.
- **Tests never call the network.** They use trimmed copies of real responses in `test/fixtures/travel-api/`.

## Save, reload and Preview

**Why `localStorage`:** the app is frontend-focused and has no user accounts, so the page only
needs to survive a refresh in the same browser. `localStorage` does that with no backend, no
sign-in and no extra dependency, and a whole page is only a few KB (well under the ~5 MB limit).
The trade-off: the page lives in one browser on one device and is not shared. A real product would
send the same JSON to an API and database instead. Only `lib/persistence/layout-storage.ts` would change.

- **Save** writes `{ version: 1, savedAt, sections }`. Each section keeps its type, id, settings,
  hidden flag, and position (array order = page order).
- **Load** happens once when the editor (or Preview) first opens. Every stored section is checked
  against its type's Zod schema from the registry. Invalid or unknown sections are skipped one by
  one, so a bad entry can't break the whole page. Storage is read after the first render, because
  the server has no `localStorage` and reading it during render would cause a hydration mismatch.
- **Unsaved changes:** the top bar shows "Unsaved changes" or "Saved at …". Refreshing or closing
  the tab with unsaved changes makes the browser ask for confirmation.
- **Preview** (`/preview`) renders each visible section with its registry `Renderer` in `"preview"`
  mode. There is no Add Element panel, top bar, section toolbar, selection outline or editor-only hint,
  and hidden sections are left out. A small floating **Back to editor** button returns to the editor.
  Preview shows the page currently in memory, so edits can be checked before saving. Opened
  directly or refreshed, it shows the saved page.

## Extra features

Beyond the core editor:

- **Undo and redo** for every page change, from the top bar or with Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y.
- **2 and 3 column layouts** (Layout group): drop any element into a column, reorder inside it,
  drag sections into, out of and between columns, and set the gap and vertical alignment. Columns
  sit side by side on wide pages and stack on mobile, and each section inside sizes itself to its
  column.
- **Export and import** of a page as a `.json` file, checked with the same rules as a saved page.
- **Location suggestions while typing** in the Property Listing Preferences form and in the Search
  Bar: popular destinations from the first letter, plus the TravelAPI's best match once typing pauses.
- **Skeleton loading placeholders** for Property Tiles: while properties load, grey placeholder
  cards shaped like the chosen view (grid columns or list rows) keep the layout from jumping
  (`components/sections/property-tiles/property-states.tsx`).

How each one works is described under [How the pieces fit together](#how-the-pieces-fit-together).

## Architecture

### Project structure

```
app/
  page.tsx                  Editor route (/)
  preview/page.tsx          Preview route (/preview)
  api/properties/route.ts   Property data endpoint (calls the TravelAPI on the server)
  api/locations/route.ts    Location suggestions endpoint (same, for the Location field)
  providers.tsx             TanStack Query client
components/
  editor/                   Dashboard: top bar, undo/redo, device switch, save status,
                            Add Element panel, canvas, drag-and-drop provider,
                            section frame and toolbar, settings dialog host
  sections/<type>/          One folder per section type: schema, renderer,
                            settings form and registry definition
    hero-banner/
    text/
    columns/                2 Columns and 3 Columns: one renderer for both, plus the
                            column slot that the editor and Preview fill in
    search-bar/             + guest count popup and travel dates window
    property-tiles/         + cards and their parts, Row/Slider/List views,
                            loading/empty/error states
  settings/                 Shared settings-dialog shell, form field and the Location
                            field with suggestions
  preview/                  The visitor-facing page
  ui/                       Base UI / shadcn primitives (button, dialog, alert dialog,
                            input, select)
lib/
  types/                    Data model: sections and properties (Zod schemas + types)
  registry/                 Section registry and Add Element palette
  section-tree.ts           Finding, adding, moving and replacing sections on the page
                            and inside columns
  store/                    Editor state (Zustand): page, selection, dialog, history
  editor/                   Drag-and-drop helpers, adding sections, device widths,
                            save/load hooks, undo/redo shortcuts
  persistence/              Page layout format, localStorage save/load, file export/import
  travel-api/               TravelAPI client, mapping to Property, caching, sorting
  date-range.ts             Calendar helpers for the Search Bar's dates (weeks, nights, picking)
  api/                      Browser clients for /api/properties and /api/locations
e2e/                        Playwright tests of the full editor workflow
test/                       Test setup, helpers and trimmed real TravelAPI responses
```

### Responsibilities

| Area | Where | Notes |
|---|---|---|
| Dashboard and top toolbar | `components/editor/editor-dashboard.tsx`, `top-bar.tsx`, `history-controls.tsx`, `device-switcher.tsx`, `save-status.tsx` | The shell only lays things out; state lives in the store |
| Add Element panel and element registry | `components/editor/add-element-panel.tsx`, `palette-group.tsx`, `lib/registry/` | The panel is built from the registry; elements that aren't available yet are shown disabled |
| Canvas and drag and drop | `components/editor/editor-dnd-provider.tsx`, `canvas.tsx`, `section-list.tsx`, `editor-column.tsx`, `section-frame.tsx`, `lib/editor/dnd.ts` | One `DndContext` handles "palette → canvas or column", reordering inside a list, and moves between the page and columns |
| Section toolbar | `components/editor/section-toolbar.tsx`, `delete-section-dialog.tsx` | Edit settings, Move up/down, Duplicate, Hide/Show, Delete; each calls one store action. Delete asks for confirmation first |
| Reusable section components | `components/sections/<type>/` | Each renderer takes `{ section, mode }` and has no knowledge of the editor |
| Settings modals and validation | `components/settings/`, `components/sections/<type>/*-settings.tsx`, `schema.ts` | react-hook-form + the section's Zod schema; Apply saves to that one section |
| Property data access | `app/api/properties/route.ts`, `lib/travel-api/`, `lib/api/properties-client.ts`, `use-properties.ts` | Server: TravelAPI → `Property`. Browser: TanStack Query, keyed by the section's settings |
| Location suggestions | `components/settings/location-combobox.tsx`, `use-location-suggestions.ts`, `lib/location-suggestions.ts`, `app/api/locations/route.ts`, `lib/travel-api/locations.ts` | Popular destinations match instantly; the TravelAPI's best match is added once typing pauses |
| Save/load, export/import and Preview | `lib/persistence/`, `lib/editor/use-save-layout.ts`, `use-saved-layout.ts`, `components/editor/layout-file-controls.tsx`, `components/preview/` | Preview uses the same registry renderers in `"preview"` mode |

### How the pieces fit together

- **One source of truth.** The Zustand store holds the page (`sections`, in order) plus editor-only
  state (selection, which settings dialog is open, device, saved/dirty). Every user action is a store
  action (`insertSection`, `reorderSections`, `moveSection`, `duplicateSection`, `toggleHidden`,
  `removeSection`, `updateSettings`), so the UI components stay thin and the rules are unit tested once.
- **Undo and redo.** Every page change goes through one `commit()` helper in the store, which keeps
  the previous `sections` array (up to 100 steps). Undo and Redo switch between those versions;
  selection, open dialogs and the device size are not part of the history. Section arrays are never
  mutated, so the page counts as unsaved exactly when `sections` differs from the last saved array,
  and undoing back to the saved page clears "Unsaved changes" again. Use the top bar buttons or
  Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y (⌘ on macOS). The shortcuts are ignored while typing in a field or
  while any dialog is open, so text fields keep their normal undo.
- **Export and import.** Export downloads the current page (unsaved changes included) as
  `website-builder-page-<date>.json`, in the same format as the saved page. Import reads a file with
  the same rules used for loading (`lib/persistence/layout-format.ts`): sections that can't be read
  are skipped and counted, files from another version or that aren't pages are rejected with a
  message, and files over 1 MB aren't read at all. An import replaces the page in one step, so Undo
  brings the previous page back; like any other change, it isn't saved until Save is pressed.
- **Location suggestions.** The Location field in the preferences form is a combobox, and so is
  the Search Bar's Location field where visitors see the page (in the editor the bar is inert, so it
  keeps a plain field and makes no lookups). The
  TravelAPI only recognises complete place names ("dest" finds nothing, "destin" finds Destin), so
  two sources are combined: popular destinations known to have stays, matched instantly from the
  first letter by the start of any word ("flo" finds Destin and Miami), and the TravelAPI's best
  match, fetched through `/api/locations` once typing pauses for 300 ms. The best match comes first
  and shows the place's full name; a place without stays is marked "No stays listed here" before
  Apply. Arrow keys and Enter pick a suggestion, Escape closes the list (a second Escape closes the
  dialog), and picking is optional: any text can still be typed. Nothing is fetched while the list
  is closed, and a failed lookup leaves the popular destinations working.
- **Drag and drop.** Palette tiles carry `{ origin: "palette", sectionType }` and sections already on
  the page carry `{ origin: "canvas", sectionType, list }`, where `list` is the page or one column.
  The page and every column are a `SectionList` (a sortable list), and every column is also a drop
  area. On drop, the provider either creates a section from the registry at the drop position (on
  the page or in a column), reorders it inside its own list, or moves it to another list. If the
  type asks for it (`openSettingsOnDrop`), its settings dialog opens right away; that is how
  Property Tiles opens its preferences modal and Text its settings.
- **Columns.** The collision rules in `lib/editor/dnd.ts` look inside columns first: a section in a
  column under the pointer, else the column itself, else the nearest column when the pointer is
  between columns. Columns sections are never offered a place inside a column. Moves between lists
  show an insertion line, while a small tile follows the pointer and the section waits, dimmed, in
  its place. The Columns renderer doesn't know about the editor: it asks a column slot
  (React context) to draw each column, which the canvas fills with droppable `EditorColumn`s and
  Preview with the plain visible sections. Every column is a CSS container, so the container
  queries that size sections to the page width size them to the column instead.
- **Settings.** `SettingsDialogHost` finds the section being edited (`settingsSectionId` in the store),
  looks up its `SettingsDialog` in the registry and renders it with that section's current settings.
  Apply calls `updateSettings(id, …)`, which replaces the settings of that section only.
- **Property Tiles data.** A configured section calls `useProperties({ location, sort, limit })`. The
  query key is built from those values, so sections with identical settings share a request and any
  change refetches automatically. The section then shows the loading, empty, error or result state,
  and renders the chosen view. Slider View moves with its arrow buttons, placed under the cards as on
  rentbyowner.com so the heading sits close to them (no visible scrollbar; swipe,
  trackpad and keyboard scrolling still work), and slides outside the track are clipped, so they
  never make the page itself scroll sideways.
- **Property cards.** The cards follow rentbyowner.com's property tiles, measured from the live
  site: a 482px card with 15px corners and a soft shadow, a photo that is always 200px tall (cropped
  to fit), 20px between cards, then type, title (two lines at most), areas, review score, facts,
  amenities, price per night with a 7-night total, and the booking site's logo above VIEW DEAL.
  Hovering a card deepens its shadow, zooms the photo slightly and underlines the title. Where
  visitors see the page, the whole card opens the listing in a new tab; in the editor nothing on a
  card is a link, so clicking it selects the section. Every card in a row or slider has the same
  width, however long its title. On a card narrower than 320px (several cards side by side in a
  column, for example), the price and the booking site's logo share a row and VIEW DEAL spans the
  card below them. The booking sites' logos in `public/images/providers/` are copies
  of rentbyowner.com's own files; the amenity and badge icons are lucide-react icons.
- **Search Bar.** Guests and Date work like rentbyowner.com's search bar, measured from the live
  site. Guests opens a small popup under the field with − and + buttons, Clear and Save; the count
  only reaches the field on Save. Date opens a "When do you want to travel?" window with two months
  side by side (one above the other on a phone), each date shown only once: past days are greyed
  out, today is outlined, the first click picks check-in and the second check-out, and Continue
  shows the number of nights. Skip clears the dates. Both are built on Base UI's Popover and Dialog (focus handling, Escape and
  outside click to close), and the calendar is our own small month grid, so no date library is
  needed. The picked values go into the search form as `checkIn`, `checkOut` and `guests`.
- **Text.** A block of plain text from the Basic group. Its settings take the text (up to 2,000
  characters; a blank line starts a new paragraph and single line breaks are kept), the alignment
  (left, center, right) and the size (small, normal, large). Lines stay a readable length, and
  left- or right-aligned text lines up with the edges of the other sections. The text is rendered
  as text, never as HTML, so nothing typed into it can run on the page.
- **Device sizes.** The device switch only changes the canvas width (full width, 768 px, 390 px).
  Sections use Tailwind container queries (`@md`, `@3xl`, `@5xl`) against the canvas, not media
  queries against the window, so the editor shows the real tablet and mobile layouts even on a
  desktop screen. The Preview root is a container too, so the same rules apply to visitors.
- **Editor vs. Preview.** In the editor each section is wrapped in `SectionFrame` (selection outline,
  label, toolbar, drag handle) and rendered with `mode: "editor"`, which keeps form fields inert and
  shows editor-only hints. Preview renders the same components with `mode: "preview"` and no frame.
- **Safety.** User-entered links and image URLs go through `lib/safe-url.ts`, which only allows
  http(s), app-relative paths and anchors (no `javascript:` URLs).

## Testing

```bash
npm test            # unit and component tests (Vitest, React Testing Library, jsdom)
npm run test:e2e    # the full editor workflow in Chromium (Playwright)
```

- **Unit and component tests** sit next to the code they test (`*.test.ts(x)`): the store, registry,
  persistence, the section tree, drag-and-drop helpers, the Columns section, each section and its settings form (including every validation
  rule), the toolbar, undo/redo, export/import, save/reload, Preview, location suggestions, the
  TravelAPI client and mapping, the caches, and the `/api/properties` and `/api/locations` routes.
- **End-to-end tests** (`e2e/user-flow.spec.ts`) drive a real browser with the mouse: drag Property
  Tiles onto the canvas, configure two sections differently, reopen their settings, reorder by
  dragging, duplicate, move, hide/show and delete (cancelled once, then confirmed), save and refresh,
  check Preview, and switch device sizes. Other tests drag in a Hero Banner and Search Bar and edit
  the hero (with undo and redo), drag in a Text section, write and edit it and check it in Preview, pick a place, guests and travel dates in the Search Bar on the visitor's
  page, export a page and import it back, pick a location from the suggestions, and check that
  Slider View scrolls with its arrows without making the page scroll sideways. Another drops elements
  into a 2 Columns layout, moves sections into and out of columns, saves and checks Preview and the
  stacked mobile layout. `npm run test:e2e` starts `npm run dev` itself, or reuses one already running on port 3000.
- **No test calls the network.** Property data comes from trimmed copies of real TravelAPI
  responses in `test/fixtures/travel-api/`, converted by the same code the server uses.

## Known limitations

- The saved page lives in one browser's `localStorage`; it isn't shared between devices or users.
- The TravelAPI returns at most 24 properties per place and has no sorting or paging, so sorting
  applies to those 24. Some places have no slug in the service and show "No properties found".
- The property cache is in the server's memory, so each server instance has its own.
- The Search Bar section is presentational: it acknowledges a search but has no search results page.
- Prices are shown in US dollars and the stay total is for 7 nights: the TravelAPI sends no currency,
  and the cards don't use the Search Bar's dates. The heart on a card is kept only until the page
  is reloaded.
- Greyed-out elements in the Add Element panel (for example 1 Column, Container and Div) are shown
  but not available yet.
- Columns hold sections but not other Columns sections (one level of nesting). With the keyboard,
  a section can be reordered inside its own list; moving it into or out of a column needs the mouse.