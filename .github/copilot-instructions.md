# daylook repository instructions

## Project and product context

daylook is a French-language personal outfit planner. README.md sections 1-10 are the functional source of truth for pieces, associations, weekly planning, wear/wash counters, history, alterations, photos, authentication, push notifications, and the intended data model.

The app is a Next.js 16 App Router application with React 19 and TypeScript. PostgreSQL is accessed through Prisma 7; the generated Prisma client is committed under app/generated/prisma and must not be edited directly. The application is a PWA and is designed as a single-user app today while storing every domain record by userId.

## Commands

Use pnpm only; the repository declares pnpm@12.4.2.

- Install: `pnpm install`
- Development server: `pnpm dev`
- Production build and typecheck: `pnpm build`
- ESLint: `pnpm lint`
- TypeScript only: `pnpm exec tsc --noEmit`
- Lint one file or directory: `pnpm exec eslint app/api/pieces/route.ts components/pieces/wardrobe-grid.tsx`
- Regenerate Prisma Client after schema edits: `pnpm exec prisma generate`
- Create/apply a development migration: `pnpm exec prisma migrate dev --name <migration-name>`
- Apply migrations in deployment: `pnpm exec prisma migrate deploy`

No test runner or test files are currently configured. Do not add or reference `pnpm test`; for behavior changes, use the smallest available lint/typecheck/build validation and, when applicable, an explicit HTTP or browser check.

Use environment names from .env.example. Copying it to `.env` is local setup; never commit `.env*`.

## Architecture

- `app/(tabs)/` contains the three mobile-first tab screens: Accueil, Garde-robe, and Planning. `app/(tabs)/layout.tsx` provides the fixed bottom navigation and shared pull-to-refresh/pending-prompt UI.
- `app/api/` contains the server route handlers for auth, pieces, photos, associations, alterations, planning, history, and push subscriptions.
- `components/` contains client and presentational UI, grouped by domain (`pieces`, `associations`, `planning`, `push`, `alterations`, `auth`, `layout`, `outfits`, `ui`).
- `lib/` contains server-side/domain logic. Notable areas are auth, Prisma access, Zod schemas, photo storage/compression/cutout, and planning dates/suggestions/warnings/wear handling/notification scheduling.
- `prisma/schema.prisma` is the source of truth for the database schema. `prisma/migrations/` contains applied migrations.
- `public/` contains PWA assets and `public/sw.js`, the service worker.
- `proxy.ts` is Next.js 16 request proxy middleware. It protects pages and APIs, validates the session optimistically, and injects `x-user-id` for page/data-access layers.

Database access is centralized in `lib/prisma.ts`, using the pg adapter and a singleton PrismaClient. Import it as `prisma` from `@/lib/prisma`.

## Important implementation patterns

- Preserve the French UI language. Error messages, labels, statuses, empty states, and notifications should remain in French.
- Route handlers and server-side operations must authenticate with `getSessionUserId()` from `lib/auth/session.ts`; never trust the proxy-injected `x-user-id` as the database authorization check.
- Pages use `requireUser()` or `getCurrentUser()` from `lib/auth/dal.ts`. `proxy.ts` provides early routing protection, but route handlers and data access still enforce ownership.
- Scope all queries and mutations to `userId`. For associations and planned outfits, verify the related records belong to the current user before using their ids.
- Zod schemas live beside domains in `lib/*/schemas.ts` and are shared with route handlers or client forms where appropriate. Preserve normalized optional-field behavior; `normalizePieceInput()` converts empty optional strings to `null`.
- The Piece model archives deleted items instead of hard-deleting them. Preserve the `archived` history behavior and incremental counters.
- Planning uses calendar date keys in `YYYY-MM-DD` form. Date conversion and Monday-to-Sunday week calculations belong in `lib/planning/dates.ts`; do not introduce ad hoc timezone/date formatting in components.
- The weekly wear count and the cumulative wearsSinceWash count are separate concepts. Suggestion and warning logic is centralized in `lib/planning/suggestions.ts`, `warnings.ts`, and `wears.ts`; reuse it rather than duplicating ranking rules.
- Photo keys are database-independent storage keys such as `photos/<piece-id>...`. `lib/photos/storage.ts` supports Cloudflare R2 when R2 variables are configured and local disk storage otherwise. Keep the database fields as keys, not URLs.
- Web Push subscription and notification behavior is connected across `lib/push.ts`, `lib/planning/notifier.ts`, `lib/planning/scheduler.ts`, `components/push/`, and the planning answer/pending-prompt routes.
- Bottom sheets use `ResizableBottomSheet`. They start at 78% of viewport height and can be enlarged by dragging or keyboard Arrow Up/Down up to 97%. Keep photo dialogs and other centered modals outside this rule.

## Framework conventions

- Read the local Next.js 16 documentation under `node_modules/next/dist/docs/` before changing caching, fetching, routing, or build behavior. Training-data knowledge of older Next.js APIs may be wrong.
- `cacheComponents: true` and `partialPrefetching` are enabled. Connected pages intentionally stream behind Suspense and call `connection()` before dynamic data reads. Existing dynamic tab pages follow this pattern.
- Use the `@/*` path alias for repository-root imports.
- Tailwind CSS 4 is enabled through `@tailwindcss/turbopack`. Use the v4 `@import "tailwindcss"` and `@theme` style in `app/globals.css`; there is no PostCSS configuration.
- Next.js route params are promises in current route handlers and page APIs; await them before use.
- `server-only` modules must remain server-only. Do not import `lib/prisma.ts`, auth session helpers, or server photo/storage helpers into client components.
- `next.config.ts` has standalone output, security headers, and native/background-removal tracing. Preserve `serverExternalPackages` and `outputFileTracingIncludes` if changing photo cutout dependencies or builds.
- `pnpm dev` can regenerate the `nextjs-agent-rules` block in AGENTS.md; keep that block intact.
