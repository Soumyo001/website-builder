# Website Builder (Next.js)

A mini drag-and-drop website builder: drag sections from the **Add Element** panel onto a canvas,
configure them, reorder them, save the layout, and preview the page as a visitor would see it.

## Getting started

Requires Node.js 22+ (developed on Node 24).

```bash
npm install
cp .env.example .env.local   # then fill in the TravelAPI settings (ask the instructor)
npm run dev        # http://localhost:3000
npm run typecheck  # strict TypeScript check
npm run lint
npm test           # Vitest + React Testing Library
```

## Technology choices

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript (strict, plus `noUncheckedIndexedAccess`, `noImplicitReturns`, etc.) | Required. A Route Handler calls the TravelAPI on the server. |
| Drag and drop | `@dnd-kit/core`, `@dnd-kit/sortable` | One `DndContext` covers both panel → canvas drops and in-canvas sorting. Keyboard and touch sensors plus screen-reader announcements are built in. `react-beautiful-dnd` is deprecated, and native HTML5 DnD has no touch or keyboard support. |
| State management | Zustand | Minimal global store without a provider. Selector subscriptions avoid re-rendering the whole canvas, and actions are plain functions that are easy to unit test. |
| Server state | TanStack Query | Loading, error and empty states for property data, request caching keyed by section settings, manual retry. |
| Forms & validation | react-hook-form + Zod | One schema is the source of truth for validation and inferred types. `isValid` drives the disabled state of Apply. |
| Styling | Tailwind CSS v4, shadcn/ui (`base-nova` style, built on Base UI primitives), lucide-react icons | Fast, consistent styling. Base UI's Dialog gives an accessible modal (focus trap, Esc, aria). The component source lives in the repo. |
| Testing | Vitest, React Testing Library, jsdom | Fast and ESM-native, with a Jest-compatible API. RTL tests behaviour the way a user experiences it. Vitest compiles TSX natively, so `@vitejs/plugin-react` isn't needed (it also conflicts with the Babel version that shadcn's CLI depends on). |
| Property data | Company TravelAPI, called by the Route Handler `/api/properties` | Replaces the assignment's mock-data rule, as approved by the instructor. See [Property data](#property-data-travelapi). |
| Persistence | Browser `localStorage` (key `website-builder:layout`) | See [Save, reload and Preview](#save-reload-and-preview). |

> ESLint is pinned to v9 because `eslint-config-next` 16's plugins don't support ESLint 10 yet.

## Data model

```ts
// lib/types/section.ts
interface SectionSettingsMap {
  "hero-banner": HeroBannerSettings;      // heading, subheading, backgroundImage, ctaLabel, ctaHref
  "search-bar": SearchBarSettings;        // field placeholders + button label
  "property-tiles": PropertyTilesSettings; // location, sort, viewType, tilesPerRow, totalTiles
}

type Section = { id: string; type: SectionType; hidden: boolean; settings: SectionSettingsMap[type] };
// (a discriminated union on `type` — checking the type narrows the settings)

interface PageLayout { version: 1; savedAt: string; sections: Section[] } // array order = page order
```

- **Identity:** every section gets a `crypto.randomUUID()` id. Duplicating deep-clones the settings and assigns a new id, so copies are fully independent.
- **Settings live on the section.** Two Property Tiles sections each own their own settings object, so updating one can never affect the other.
- **Validation:** each section type's settings are described by a Zod schema (`components/sections/<type>/schema.ts`), which provides both the TypeScript type (`z.infer`) and runtime validation when loading a saved layout.
- **Property Tiles:** `location: ""` means "not configured yet" (dropped, but the preferences form hasn't been applied). `sort: null` means no sort selected. Tiles Per Row is 1–6 and Total Tiles is 1–24.

### Section registry (extensibility)

`lib/registry/section-registry.ts` maps each `SectionType` to a `SectionDefinition`:

| Field | Purpose |
|---|---|
| `palette` | label, icon, group and order in the Add Element panel |
| `settingsSchema` / `createDefaultSettings` | validation and defaults for a new section |
| `Renderer` | renders the section (`mode: "editor" \| "preview"`) |
| `SettingsDialog` | opened by the toolbar's Edit settings action |
| `openSettingsOnDrop` | e.g. Property Tiles opens its preferences modal right after dropping |

The registry's type is a mapped type over `SectionType`, so forgetting a definition is a compile error.
The dashboard, canvas and persistence code only talk to the registry. **To add a new section type:**
create `components/sections/<new-type>/` (schema, renderer, definition), add one key to
`SectionSettingsMap`, and add one line to the registry. No dashboard or canvas changes needed.

## Property data (TravelAPI)

> The instructor approved replacing the assignment's mock-data rule with the company TravelAPI.
> Every other requirement is unchanged. API addresses are kept out of this README on purpose:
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
| rating, reviews | `ReviewScore` (out of 10, halved to out of 5), `Counts.Reviews`. A property without reviews shows **New** |
| bedrooms, guests | `Counts.Bedroom`, `Counts.Occupancy` (left out when missing) |
| image | `FeatureImage`: a file name and an opaque token each have their own base URL. A placeholder is shown if there's no photo or it fails to load |

- **Sorting and Total Tiles:** the TravelAPI has no sorting or paging and always returns the first
  24 properties of a place. Our route sorts those and then applies Total Tiles, so the header reads
  e.g. "Showing 6 of 24 stays": it counts only what can actually be sorted.
- **Caching:** each place's properties are kept in server memory for 5 minutes, keyed by place, so
  changing a section's sort, view or Total Tiles is instant. Sections asking for the same place at
  the same moment share one lookup, and failures are not cached.
- **Errors:** each TravelAPI call times out after 10 s. A timeout returns 504; any other failure
  returns 502 with a friendly message. Details go to the server log, never to the browser. Add
  `?mockError` to the editor or preview URL to see the error state on purpose.
- **Tests never call the network.** They use trimmed copies of real responses in `test/fixtures/travel-api/`.

## Save, reload and Preview

**Why `localStorage`:** the assignment is frontend-focused and has no user accounts, so the page only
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

## Architecture

_Documented as the project grows._