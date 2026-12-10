# @furniro/ui

Our own component library, shared by the **shop** and the **backoffice** (like a library in Angular).

## Use a component

Both apps already have it as a dependency (`"@furniro/ui": "file:../packages/ui"` in their `package.json`):

```tsx
import { Pagination } from "@furniro/ui";

<Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />;
```

## Add a component

1. Create the folder `src/<Component>/` with `<Component>.tsx`, `<Component>.module.css` and `<Component>.test.tsx`.
2. Export it in `src/index.ts`.
3. Here: `npm run format`, `npm run lint`, `npm run typecheck` and `npm test`.

The library is not built: the apps read its code directly (Vite). If you change it, the change shows up in both apps.

## Components

| Component | What it does |
|---|---|
| `Pagination` | Page buttons with « », and "…" when there are many pages. Optional: `previousLabel`, `nextLabel` (the shop uses "Anterior" and "Siguiente") and `className` |

Used in: `shop` (`CatalogPage`) and `backoffice` (`OrdersPage`, `ProductsPage`).

## Hooks

The logic of a form, without HTML: each app draws its own form with its own styles.

| Hook | What it does |
|---|---|
| `useForgotPasswordForm(sendEmail)` | Validates the email (React Hook Form + Zod), calls `sendEmail(email)` and keeps the message of the API. Returns `register`, `errors`, `isSubmitting`, `message` and `onSubmit` |
| `useResetPasswordForm(sendPassword)` | Validates the new password (8 characters, written twice), calls `sendPassword(password)` and turns the API errors into messages. Returns the same as above |

Used in: `shop` and `backoffice` (`ForgotPasswordPage`, `ResetPasswordPage`).

They use `react-hook-form`, `@hookform/resolvers` and `zod` of each app (`peerDependencies` and `resolve.dedupe` in the `vite.config.ts` of the apps).
