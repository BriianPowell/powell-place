# powell-place

A Next.js portfolio site with a Win98-inspired desktop UI: draggable browser
shell, taskbar, profile panel, blog, and contact form. It deploys to Cloudflare
Workers through OpenNext Cloudflare.

## Verify before you finish

Run these and fix failures before reporting a task done. Report which ones you
ran.

- `npm run check` - CI command; runs blog manifest check, TypeScript, Vitest,
  ESLint, and Prettier check.
- `npm run build` - run when changing Next.js routing, app/runtime behavior,
  metadata, deployment config, or anything that needs production build
  verification.

For focused work, targeted commands are useful during development, but
`npm run check` is the final baseline.

`npm run check` and `npm run build` (plain `next build`) do not run the
OpenNext Cloudflare build, which is what Cloudflare actually runs. When
changing dependencies or deployment config, also run
`npx opennextjs-cloudflare build`.

## Environment

- Node version is pinned in `.nvmrc` (CI reads it too). Locally, `.envrc`
  loads it through direnv/nix; if `node`/`npm` are missing, run commands via
  `direnv exec . <cmd>`.
- `next`, `eslint-config-next`, `@opennextjs/cloudflare`, and `wrangler` are
  coupled: the adapter refuses unsupported Next versions and requires a
  `wrangler` range. Bump them together and verify with the OpenNext build.
- Dependency updates come from self-hosted Renovate (`renovate.json`; the
  CronJob lives in the `k3s-collective` repo, `apps/utilities/renovate`).
  Minor/patch automerge after CI; majors and the Next/OpenNext/wrangler group
  are reviewed PRs.

## Commands

- `npm run dev` - generate the blog manifest, then start Next.js dev server.
- `npm run generate:blog` - regenerate `src/content/blog/manifest.ts` from
  Markdown posts.
- `npm run generate:blog:check` - fail if the generated blog manifest is stale.
- `npm run test` / `npm run test:watch` - run Vitest once or in watch mode.
- `npm run typecheck` - run `tsc --noEmit`.
- `npm run lint` / `npm run lint:fix` - run ESLint check or autofix.
- `npm run format` / `npm run format:check` - run Prettier write or check.
- `npm run preview` - build with OpenNext Cloudflare and preview locally.
- `npm run deploy` - build and deploy production. `npm run deploy:preview` builds and
  uploads a version only (a Preview URL, no production change).
- `npm run cf-typegen` - generate Cloudflare environment types with Wrangler.

## Layout

- `src/app/(site)/` - visible site routes for About, Resume, Blog, and Contact.
- `src/app/api/contact/` - contact form POST endpoint.
- `src/app/api/csp-report/` - receives CSP violation reports and logs a trimmed
  summary (parsing lives in `src/lib/cspReport.ts`).
- `src/components/browser/` - browser chrome, toolbar, tabs, status bar, and
  custom scroll viewport.
- `src/components/desktop/` - desktop shell, taskbar, profile panel, wallpaper
  loading, and desktop state.
- `src/components/content/` - page-level content components and page-specific
  styles.
- `src/components/sidebar/` - profile/Start menu content.
- `src/content/blog/` - Markdown posts plus generated `manifest.ts`.
- `src/data/` - shared site content and wallpaper metadata.
- `src/lib/` - routing, SEO, address/contact helpers, icons, blog utilities,
  and contact providers.
- `src/theme/` - this site's own tokens (`desktop.css`: desktop, taskbar, content washes, spacing
  and scrollbar-size overrides). The shared palette, font stack, scrollbar and the `.win98-button`,
  `.win98-inset`, `.win98-inset-chrome`, `.win98-raised` and `.win98-sr-only` classes, and the window chrome classes
  (`.win98-window`, `.win98-titlebar`, `.win98-toolbar`, `.win98-tabs`, `.win98-statusbar`,
  `.win98-taskbar`; the component modules `composes` them), come from
  `@briianpowell/win98-theme` (an npm dependency; imported in `globals.css`). A palette or bevel
  change belongs in that repo, not here.
- `public/icons/` and `public/wallpapers/` - static desktop/browser assets.
- `scripts/generate-blog-manifest.mjs` - Markdown-to-manifest generator used by
  dev/build/check.

## Conventions

- Keep edits scoped; avoid broad refactors unless explicitly requested.
- Prefer existing structure: shared data in `src/data`, helpers in `src/lib`,
  route UI in `src/components`, theme tokens in `src/theme`.
- Preserve accessibility on interactive UI: buttons should remain buttons, and
  decorative images should stay `alt=""`/`aria-hidden` when appropriate.
- Preserve the Win98 visual language: gray chrome, beveled controls,
  pixel-aligned icons, compact spacing, and CSS variables from
  `src/theme/desktop.css` or the package's `tokens.css`.
- Add icon paths through `src/lib/icons.ts` and wallpaper assets through
  `src/data/wallpapers.ts`; avoid scattering literal asset paths.
- Treat `src/content/blog/manifest.ts` as generated. Edit Markdown posts, then
  run `npm run generate:blog` or `npm run generate:blog:check`.
- Blog post filenames are lowercase kebab-case slugs and frontmatter must
  include `title`, `description`, `date`, and `tags`.
- Keep contact validation centralized in `src/lib/contact/schema.ts` and
  provider configuration in `src/lib/contact/config.ts`.
- Preserve server-side Turnstile verification before sending email, and keep
  Resend integration boundaries in `src/lib/contact/resend.ts`.
- The Content-Security-Policy in `next.config.ts` is enforced in production.
  When adding a third-party script, frame, image host, or API call, add its
  origin to the policy and check the browser console for CSP violations.
- Contact rate limiting lives at the edge (Cloudflare WAF rule), not in the
  route; do not reintroduce an in-memory limiter (per-isolate on Workers).
- Pure window geometry lives in `src/components/browser/windowGeometry.ts`
  (tested); keep `useDraggableResizable.ts` to React state and pointer wiring.
- Return user-safe contact API errors; do not expose secrets, raw provider
  failures, or production-sensitive details.
- Do not edit generated/build output such as `.next/`, `.open-next/`,
  `cloudflare-env.d.ts`, `tsconfig.tsbuildinfo`, or `graphify-out/` unless a
  task specifically requires regenerating it.
- Never read, print, or commit secrets (`.env*`, keys, tokens, `secrets/`).
- Do not commit or push unless asked.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
