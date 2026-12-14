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
| Persistence | _Documented in Step 9_ | |

> ESLint is pinned to v9 because `eslint-config-next` 16's plugins don't support ESLint 10 yet.

## Data model

_Documented in Step 1._

## Architecture

_Documented as the project grows._