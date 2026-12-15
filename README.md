# Website Builder (Next.js)

A mini drag-and-drop website builder: drag sections from the **Add Element** panel onto a canvas,
configure them, reorder them, save the layout, and preview the page as a visitor would see it.

## Getting started

Requires Node.js 22+ (developed on Node 24).

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # strict TypeScript check
npm run lint
npm test           # Vitest + React Testing Library
```

## Technology choices

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript (strict, plus `noUncheckedIndexedAccess`, `noImplicitReturns`, etc.) | Required. Route Handlers host the mock backend in the same app. |
| Drag and drop | `@dnd-kit/core`, `@dnd-kit/sortable` | One `DndContext` covers both panel → canvas drops and in-canvas sorting. Keyboard and touch sensors plus screen-reader announcements are built in. `react-beautiful-dnd` is deprecated, and native HTML5 DnD has no touch or keyboard support. |
| State management | Zustand | Minimal global store without a provider. Selector subscriptions avoid re-rendering the whole canvas, and actions are plain functions that are easy to unit test. |
| Server state | TanStack Query | Loading, error and empty states for property data, request caching keyed by section settings, manual retry. |
| Forms & validation | react-hook-form + Zod | One schema is the source of truth for validation and inferred types. `isValid` drives the disabled state of Apply. |
| Styling | Tailwind CSS v4, shadcn/ui (`base-nova` style, built on Base UI primitives), lucide-react icons | Fast, consistent styling. Base UI's Dialog gives an accessible modal (focus trap, Esc, aria). The component source lives in the repo. |
| Testing | Vitest, React Testing Library, jsdom | Fast and ESM-native, with a Jest-compatible API. RTL tests behaviour the way a user experiences it. Vitest compiles TSX natively, so `@vitejs/plugin-react` isn't needed (it also conflicts with the Babel version that shadcn's CLI depends on). |
| Mock data | Next.js Route Handler `/api/properties` with ~30 seeded properties | No real or third-party API. Supports location filtering, sorting and limiting. |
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