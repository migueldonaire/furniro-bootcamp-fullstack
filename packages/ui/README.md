# @furniro/ui

Our own component library, shared by the **shop** and the **backoffice** (like a library in Angular).

## Use a component

Both apps already have it as a dependency (`"@furniro/ui": "file:../packages/ui"` in their `package.json`):

```tsx
import { Pagination } from "@furniro/ui";

<Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />;
```

## Add a component

1. Create the folder `src/<Component>/` with `<Component>.tsx`, `<Component>.module.css`, `<Component>.test.tsx` and `<Component>.stories.tsx`.
2. Export it in `src/index.ts`.
3. Here: `npm run format`, `npm run lint`, `npm run typecheck` and `npm test`.

The library is not built: the apps read its code directly (Vite). If you change it, the change shows up in both apps.

## See the components (Storybook)

Storybook is a web that shows every component with examples (the files `*.stories.tsx`):

```bash
npm ci --ignore-scripts   # only the first time: installs the dependencies
npm run storybook         # http://localhost:6006
```

It only runs on your computer: it is not deployed.

## Components

| Component | What it does |
|---|---|
| `Pagination` | Page buttons with « », and "…" when there are many pages. Optional: `previousLabel`, `nextLabel` (the shop uses "Anterior" and "Siguiente") and `className` |

Used in: `shop` (`CatalogPage`) and `backoffice` (`OrdersPage`, `ProductsPage`).
