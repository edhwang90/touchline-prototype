# CLAUDE.md — Touchline

## Overview

Touchline lets users track their favorite soccer clubs and leagues. It provides comprehensive coverage of news, transfers, rumors, and fixtures and results. It is a desktop optimized experience, with the smallest width being 1080px. Screens are designed at 1440px.

Anyone can use Touchline as a guest, with no account and no email. Each user follows their own clubs and leagues, and keeps their own news sources, ratings and creators, and everything in the app is filtered to what they follow. A guest's choices are saved in their browser. There are two roles: `admin` (only the owner, who signs in with a magic link) and `guest` (everyone else). The admin also curates the shared catalog.

### Screens

The visual reference is the Claude Design canvas "Touchline — Home screen directions", Page 2. Every screen has a light and a dark version. If a screen or state isn't in the designs, ask before inventing one.

- **Home** (`/`): the Following rail on the left, with the Follow modal. The news feed in the middle, with All / News / Transfers / Rumors filters and Load more. The live panel on the right ("Live now"), as in `design/home.html`: the GOAL alert for a goal in a pinned match or a followed club's match, on the tabs that list it, Followed Clubs / All matches tabs above the "Live now" label (Followed Clubs first, no counts), live matches by league with pin buttons, then Next up and Results (fixtures up to a week and a half ahead, results up to a week and a half back), three of each before Show more. Followed Clubs lists followed clubs' matches only. Each tab shows the pinned live matches it lists as cards on top, with the score and minute, so a match pinned on All matches stays off Followed Clubs unless a followed club plays. All matches lists followed clubs' matches plus every match in followed leagues, and nothing else. The panel opens on All matches when no club is followed, until the user picks a tab. Scores update every minute.
- **Rumor tracker** (`/rumors`): rumor threads on the left, newest activity first, each card naming its club, with club filters and Show more. The selected thread on the right shows the deal stage, confidence, weekly reports, first reported, and the report timeline, each report linking to its article.
- **Settings** (`/settings`):
  - Following
  - News sources, with star ratings and pagination
  - Journalists & creators, laid out like News sources: "Find people and shows" (Apple Podcasts and YouTube search), who you follow with switches and star ratings, suggestions, and Add feed for a link
  - Appearance
  - Account: Sign out for everyone, and "Delete my data" for guests
- **Sign in** (`/sign-in`): "Continue as guest", or "Admin sign in" for a magic link behind Cloudflare Turnstile
- **Privacy** (`/privacy`): public, linked from Sign in and Settings
- **Administration** (`/administration`): admin only, linked from the header for the admin. Its Feedback section is a dashboard of the feedback form's Google Sheet: stat cards (App usefulness, Overall feeling), responses per day, and a chart per question (the interests question as a pie, the "what else" question as a word cloud).

## Folder Structure

```
touchline/
├── public/
├── supabase/
│   ├── migrations/
│   ├── functions/
│   │   ├── delete-account/        # "Delete my account" (guest-role accounts only)
│   │   ├── ingest-feeds/          # RSS/Atom, podcast and YouTube feeds → stories, rumor reports
│   │   ├── read-feed/             # Reads one feed for the app: the Add feed check, own feeds and followed creators on Home
│   │   ├── search-youtube/        # YouTube Data API → soccer channels, for "Find people and shows"
│   │   └── poll-scores/           # football-data.org → matches (pushed to the app via Realtime)
│   └── seed.sql
├── src/
│   ├── assets/
│   │   ├── fonts/
│   │   └── styles/
│   │       ├── globals.scss
│   │       ├── theme.scss         # CSS variables: colors (light/dark), spacing, type
│   │       └── _mixins.scss
│   ├── components/
│   │   ├── ui/                    # Button, Chip, Modal, Pager, StarRating, Switch, Tabs
│   │   │   └── Button/
│   │   │       ├── Button.tsx
│   │   │       ├── Button.scss
│   │   │       ├── Button.test.tsx
│   │   │       ├── Button.stories.tsx
│   │   │       └── index.ts
│   │   └── shared/                # AppHeader, FollowingRail, FollowModal, ClubCrest
│   ├── features/
│   │   ├── auth/
│   │   ├── feed/
│   │   ├── live-scores/
│   │   ├── rumors/
│   │   ├── sheets/                # the feedback sheet as a Highcharts dashboard
│   │   ├── following/
│   │   └── settings/
│   │       ├── components/
│   │       ├── hooks/
│   │       ├── services/
│   │       ├── mocks/             # seed JSON used when VITE_USE_MOCKS=true
│   │       ├── schemas/           # Zod
│   │       ├── types/
│   │       └── index.ts
│   ├── hooks/                     # shared hooks only (useDebounce, useMediaQuery)
│   ├── layout/
│   │   └── MainLayout/
│   ├── lib/
│   │   ├── supabase.ts            # the one Supabase client
│   │   ├── axios.ts               # the one axios instance, for Edge Functions
│   │   └── queryClient.ts
│   ├── pages/                     # HomePage, RumorsPage, SettingsPage, AdministrationPage, SignInPage, PrivacyPage, NotFoundPage
│   ├── routes/                    # router config, ProtectedRoute, AdminRoute
│   ├── store/                     # feedFiltersStore.ts, uiStore.ts
│   ├── types/
│   │   └── database.types.ts      # generated by `pnpm db:types`, never edit by hand
│   ├── config/
│   │   └── env.ts                 # Zod-validated import.meta.env
│   ├── App.tsx
│   └── main.tsx
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Commands

Run these from the repo root.

```bash
pnpm install              # install dependencies
pnpm dev                  # Vite dev server
pnpm build                # typecheck + production build
pnpm preview              # serve the production build
pnpm typecheck            # tsc --noEmit
pnpm lint                 # eslint .
pnpm format               # prettier --write .
pnpm test                 # vitest run
pnpm test:watch           # vitest in watch mode
pnpm storybook            # Storybook dev server
pnpm db:types             # supabase gen types → src/types/database.types.ts
pnpm db:push              # apply migrations to the linked Supabase project
pnpm functions:serve      # run Edge Functions locally
pnpm functions:deploy     # deploy Edge Functions
```

Before calling a task done, run `typecheck`, `lint`, and `test`, and make sure all three pass. After any migration, also run `pnpm db:types`.

## Tech Stack

- **FE**: Vite, React Compiler, TypeScript strict mode, SCSS styling
- **Navigation**: React Router, page based navigation
- **Backend**: Supabase, hosted on supabase.com (Postgres, Auth, Storage, Realtime, Edge Functions)
  - `@supabase/supabase-js` handles the database, auth, and Realtime.
  - axios handles HTTP calls to Edge Functions.
- **Client state**: Zustand
- **Server state**: TanStack Query
- **Validation**: Zod
- **Icons**: lucide-react
- **Charts**: Highcharts in styled mode. Each chart's SCSS maps Highcharts' CSS variables to the theme's tokens, and the marks use `--color-chart`.
- **Testing**: Vitest, React Testing Library (`@testing-library/react`, `@testing-library/user-event`, jsdom), Storybook (`@storybook/react-vite`)
- **Lint/format**: ESLint + Prettier

Do not add a dependency without asking first, and explain why it's needed.

## Data and Security

- **News and rumors**: the `ingest-feeds` Edge Function runs every 15 minutes. pg_cron calls it through pg_net, with the project URL and the project's "cron" secret key read from the Vault secrets `project_url` and `secret_key`. It reads every `news_sources` feed (RSS/Atom) and tags each item with a catalog club and competition, matching catalog names plus the nicknames in `aliases.ts`. It classifies each item as news, transfer or rumor by keywords, and writes `stories`, which are unique on `url` so reruns add nothing twice. The `prune-stories` cron job deletes stories published more than 14 days ago, and pg_cron run logs older than 7 days, twice a day, at 00:00 and 12:00 UTC.
  - Then it checks stories against their articles. Each run reads the opening paragraphs (up to 4) and the last paragraphs (up to 3) of the article body of the 30 newest stories from the last 14 days that no run has read, through `read-feed`'s guard (`fetchPageText`), and sets `stories.checked_at`. The paragraphs settle each story's type and, for a rumor or transfer, its report. They're never stored, so each story is read once. Stories whose article can't be read keep their type, and their headline alone names the player.
  - It also builds rumor threads. Each run reads one club's squad from API-Football (`players/squads`, the stalest club first, once its squad is 2 days old) into `players`, with the `API_FOOTBALL_KEY` Supabase secret. `club_squads` holds each catalog club's API-Football team id, looked up once. Rumors and transfers wait to be checked until every club's squad has loaded (a story is matched only once, so matching earlier would give it to whichever named player's squad loaded first). Then each checked rumor or transfer story that names a known player gets one `rumor_reports` row (unique on `url`), in that player, club and window's `rumor_threads` row (unique on `player_id`, `club` and `transfer_window`). `prune-stories` also deletes threads with no report in 120 days, since windows carry no year.
  - It doesn't read creators. Home reads each followed creator's `feed_url` (a podcast's RSS or a YouTube channel's feed) through `read-feed`, like the user's own feeds, while it's switched on and at the user's rating, else the creator's `default_rating`.
- **Creator search**: "Find people and shows" in Settings searches two directories at once and lists only active soccer shows.
  - Apple Podcasts: the browser calls the iTunes Search API directly (`creatorSearchService`, by `fetch`). It needs no key and allows any origin. Results are kept when their genres include Soccer and they had an episode in the last 90 days.
  - YouTube: the browser calls the `search-youtube` Edge Function, which reads the `YOUTUBE_API_KEY` Supabase secret. It's public like `read-feed` (publishable key, `verify_jwt` off). It keeps channels with the Association football topic and at least 1,000 subscribers (hidden counts stay), and caches each search for 6 hours in a warm isolate. Each search costs 101 of the 10,000 daily quota units, so about 99 searches a day for the whole app.
- **Matches and live scores**: the `poll-scores` Edge Function syncs the 6 catalog competitions from football-data.org and upserts `matches` on `football_data_id`, writing only rows that changed. pg_cron calls it the way it calls `ingest-feeds` (same Vault secrets, `secret:cron`, `verify_jwt` off), and it reads the token from the `FOOTBALL_DATA_TOKEN` Supabase secret.
  - Every 3 hours, at 5 past: fixtures and results 14 days either side of today, one request per competition.
  - Every minute, with `{"live": true}`: only while a match may be on (kicked off in the last 3 hours or about to, and not finished), one request for yesterday's and today's matches in every competition. Otherwise it returns without calling football-data.org.
  - A match keeps its score from kick-off, and its minute while it's on (guessed from kick-off when football-data.org sends none). Team codes come from football-data.org's `tla`, else the app uses the name's first three letters.
  - Goal minutes and the latest event ("61′ Goal · Liverpool") are worked out by `withGoals`, since the match lists carry no goals: each point the score rose since the last run is a goal at the minute that run saw.
  - Postponed, suspended and cancelled fixtures are deleted. The app receives changes through Realtime.
  - A match never moves backwards (`withoutRegressions`): a run skips a started match it's told hasn't started, and a finished one it's told is live. football-data.org sometimes answers with a snapshot hours old, and writing it hid live matches for a minute, wiped their goal minutes and replayed every goal as a GOAL alert.
  - Teams take their catalog name, matched by name, the `aliases.ts` nicknames, or `API_NAMES` in `poll-scores/sync.ts` for football-data.org's spellings, trying each team's full name and then its short name. A team it can't match keeps football-data.org's short name, and each run's response lists those under `unmatched`.
- **Shared and per-user data**: every table has RLS on.
  - Shared, readable by anyone, signed in or not (`anon` and `authenticated`): `follow_targets`, `news_sources`, `creators`, `stories`, `rumor_threads`, `rumor_reports`, `club_squads`, `players`, `matches`. Only Edge Functions (service role) write them, except that the admin adds sources and creators by URL, and creators from search.
  - Per user: `user_follows`, `user_sources`, `user_creators`. Each has `user_id` (default `auth.uid()`, deleted with its `auth.users` row) and one policy: a user reads and writes only rows where `user_id = auth.uid()`.
  - Guests have no account, so their per-user rows live in their browser's localStorage under `touchline.guest.*` keys, in the same shapes without `user_id`. Services read and write them through `localUserTable` (in `features/auth`), which keeps the mock admin's rows in memory instead. Signing out keeps a guest's rows. Delete my data removes them.
  - The views `my_stories` (stories from sources the user lists and has on, at their rating) and `my_rumor_reports` (every report, at the user's rating or else the catalog's `default_rating`) use `security_invoker`, so the policies above apply. Guests get the same rules in the browser, through `toMyStories` and `withUserRatings`.
- **Roles**: `profiles` holds each account's role (`admin` or `guest`). Guests have no account or profile, and the app treats them as `guest`. Sign-ups are off in Supabase Auth, so accounts are made by hand in the dashboard (Authentication → Users → Add user). The `handle_new_user` trigger gives each new account a guest profile and the default sources. The app can't insert or change profiles, so nobody can change their own role, and at most one profile can be admin. `is_admin()` gates catalog writes. It also gates `app_settings`, which nothing reads since Server & data was removed. Make the owner admin once, in the SQL editor:
  `update public.profiles set role = 'admin' where user_id = (select id from auth.users where email = 'owner@example.com');`
- **Service-role functions**: `delete-account` reads `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from its own env, checks the caller's JWT and role, and never returns a key. The app calls it through `lib/axios.ts`.
  - `ingest-feeds` is only for pg_cron. It follows Supabase's setup for scheduled functions:
    - `verify_jwt` is off (in `supabase/config.toml`), because the key it gets isn't a JWT.
    - It checks the caller with `withSupabase({ auth: 'secret:cron' })` from `@supabase/server`, so a call runs only with the secret key named "cron" in its `apikey` header.
    - It writes through `ctx.supabaseAdmin`, which uses that key, not `SUPABASE_SERVICE_ROLE_KEY`.
    - While a cron request waits in `net.http_request_queue`, any role that can log in to the database can read the key there.
- **Feedback sheet**: the admin's browser reads the feedback Google Sheet straight from the Google Sheets API (`sheetsService`, by `fetch`), with the browser key `VITE_GOOGLESHEETS_KEY`.
  - The key ships to every visitor. Restrict it in Google Cloud to the Google Sheets API and the site's addresses. It reads only sheets shared by link.
  - The sheet is shared "Anyone with the link can view", so its ID unlocks every response. It lives in `app_settings.feedback_sheet_id`, which only the admin can read, and never in code, env or the repo. Set it in the SQL editor: `update public.app_settings set feedback_sheet_id = '<id>';`
- **Secrets**: provider API keys are stored as Supabase secrets. They are only read inside Edge Functions.
  - Never put a secret in a `VITE_` variable. Those are shipped to the browser.
  - Never return a key to the client.
- **Client env**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_USE_MOCKS`, `VITE_TURNSTILE_SITE_KEY` (public by design, required only when mocks are off), and `VITE_GOOGLESHEETS_KEY` (a Google browser key, restricted in Google Cloud, needed only for the Feedback dashboard). Read them only through `src/config/env.ts`. `.env.example` lists them.

## Architecture

### State: what goes where

- **TanStack Query** holds all server data: stories, matches, rumor threads and reports, follows, sources, creators, and settings. Never copy server data into Zustand. A guest's rows in localStorage count as server data: only services read and write them.
- **Zustand** holds client-only state: UI state and in-progress form state before it's first saved.
  - UI state includes feed filters, the selected rumor thread, the live panel's tab, open modals, and pager pages.
- **Realtime**: subscriptions live in hooks (e.g. `useLiveMatches`). They update the TanStack Query cache with `queryClient.setQueryData` and never write to Zustand.
- **Auth session**: the Supabase client owns the session and its tokens. Never store tokens in Zustand. An app-level `useAuth` hook subscribes to `onAuthStateChange` and to `guestSession`, and exposes the status (`loading`, `signed-out`, `guest` or `signed-in`) and, when signed in, the user id. `useRole` reads the user's role, and admin-only UI renders only once it says `admin`.

### Service layer and mocking

UI components, pages, and app hooks never call `supabase.from()`, `supabase.rpc()`, `supabase.storage`, `supabase.channel()`, or `axios` directly. The data flow is:

```
Page/Component → query hook (useQuery/useMutation) → service → supabase | axios | fetch (Google Sheets API, iTunes Search API) | mock
```

- Services return typed, Zod-parsed data and map database rows (snake_case) to app types (camelCase).
- When `VITE_USE_MOCKS=true`, services return data from the feature's `mocks/` folder instead of calling Supabase or axios. The app must be fully usable on mocks.
  - Mocks hold the shared catalog and the per-user rows of one signed-in user, `MOCK_USER_ID`, who is the admin. Tests and stories show the guest view by injecting the role: stub `profileService.getMyProfile`, or pass a component's `role` or `canAdd…` props. A guest on mocks keeps their rows in localStorage, as in production, so a test starts one with `guestSession.start()`.
- `lib/axios.ts` is the only axios instance. Its base URL is the Edge Functions endpoint, and an interceptor attaches the current Supabase access token.

## Code Standards

- Functional components only. No class components, except the error boundary if a library doesn't provide one.
- Write components, hooks, services, and utils as arrow functions assigned to a `const` (`export const Button = (props: ButtonProps) => { … };`), not `function` declarations. The exception is a function that needs its own `this`, such as a prototype polyfill.
- Put all business logic in **custom hooks** (`useFeed`, `useFollowClub`, `useRumorThread`, `useAuth`). Components handle rendering only.
- React Compiler handles memoization. Don't hand-write `useMemo`, `useCallback`, or `React.memo`.
- Every feature folder has a barrel export (`index.ts`). Import from the barrel, not from deep paths.
- TypeScript strict mode. No `any`. Use `unknown` and narrow it.
- 2-space indentation, enforced by Prettier.
- JSDoc on every **exported** function, hook, component, type, interface, and service method. Skip it on trivial internal helpers.
- Prefer editing existing files to creating new ones. Don't create documentation files unless asked.

### Naming

- Components and pages: PascalCase (`RumorCard.tsx`, `RumorsPage.tsx`)
- Hooks: camelCase with a `use` prefix (`useFollowClub.ts`)
- Services: camelCase with a `Service` suffix (`feedService.ts`)
- Stores: camelCase with a `Store` suffix (`feedFiltersStore.ts`)
- Constants: `SCREAMING_SNAKE_CASE` for primitives, camelCase for objects
- Database: snake_case tables (plural) and columns (`rumor_threads`, `first_seen_at`). Postgres functions are snake_case verbs (`follow_club`).

## Styling

- Use SCSS and `className`. No inline style objects, no Tailwind.
- Each component imports its own colocated `.scss` file.
- Class names are kebab-case and start with the component's block name:
  `modal` → `modal-top`, `modal-content`, `modal-bottom`
- **Colors**: semantically named CSS variables in `theme.scss` (`--color-surface`, `--color-text-muted`, `--color-accent`, `--color-live`, `--color-rumor`, …).
  - Light and dark values are set under `[data-theme='light']` and `[data-theme='dark']` on `<html>`. The System setting follows `prefers-color-scheme`.
  - Components use `var(--color-…)` only. No hex values outside `theme.scss`.
- **Spacing**: CSS variables on a 4-pt scale in rem: `--space-xs` 4px, `--space-sm` 8px, `--space-md` 16px, `--space-lg` 24px, `--space-xl` 32px.
- **Typography**: the root html font size is 16px. Use rem for everything except dimensions (px) and line-height (unitless).
- Layout uses flexbox.

## Accessibility

- Use semantic elements (`header`, `nav`, `main`, `aside`, `section`, `button`, `ol`/`ul`).
- Use ARIA only when semantic HTML can't express it.
- Everything works with the keyboard, with a visible focus style.
- Modals trap focus and close on Escape.
- Respect `prefers-reduced-motion`.
- Text meets WCAG AA contrast in both light and dark themes.

## Testing

- **Unit and component tests**: Vitest + React Testing Library, colocated (`RumorCard.test.tsx` next to `RumorCard.tsx`).
  - Query by role, label, or text, the way a user would find things. Avoid `data-testid` unless nothing else works.
  - Use `user-event` for interactions.
  - Test hooks with `renderHook` inside a fresh `QueryClientProvider` per test, using the mock services.
- **Storybook**: every component gets a colocated `*.stories.tsx` covering its default, loading, empty, and error states, plus key variants. Show both light and dark themes.
- When you add a component, add its test and its story in the same change.
- **Edge Functions**: tests are Deno tests named `*_test.ts`, which Vitest doesn't pick up. Run them with `deno test --config supabase/functions/<name>/deno.json supabase/functions/<name>`. The app's typecheck and lint skip `supabase/functions`, so run `deno check` on a function's `index.ts` too.

## Decisions

- Sign-in: guests choose "Continue as guest" and give no email. The admin uses "Admin sign in", a magic link. Sign-in calls pass `shouldCreateUser: false`, and sign-ups are off in Supabase Auth, so only accounts made in the dashboard can sign in.
- Guest data: localStorage only, never Supabase. It stays in the browser it was made in, with no sync across devices, and clearing browser data deletes it. The shared catalog, stories, rumors and matches are readable without signing in, so guests can load them.
- Bots: Cloudflare Turnstile on the admin sign-in form, through Supabase Auth's CAPTCHA protection (`options.captchaToken` on `signInWithOtp`). Turnstile loads by script tag with explicit rendering. Mocks skip it.
- Roles: `admin` (only the owner, set by hand with the SQL in **Data and Security**) and `guest` (everyone else). Nobody can change their own role.
- Anyone, guest or admin, adds their own RSS or Atom feeds ("Add feed") with a name and stars. They're saved in the browser (guests: `touchline.guest.feeds`, erased by Delete my data; accounts: `touchline.account.<userId>.feeds`), checked through `read-feed` before saving, and mixed into Home. The shared catalog is curated by migration only. `read-feed` is public (publishable key, `verify_jwt` off): it accepts only public http(s) addresses on ports 80/443, refuses private networks after each redirect, allows 10 s, reads at most 2 MB and keeps the whole items in it, and returns parsed stories only. It has no rate limit.
- Creators: Journalists & creators mirrors News sources. Each followed creator is a row with a switch (off pauses their stories on Home), a star rating and Remove, five to a page, then suggestions and Add feed. Anyone follows podcasts and YouTube channels from search results, or adds one by link with Add feed (a link, an optional name and stars): an Apple Podcasts page (looked up by its id), a YouTube channel (@handle or /channel/, found through `search-youtube`), or else any RSS or Atom feed (read through `read-feed`), named by the typed name, else the way its directory or feed names it. A link to a creator already followed is refused, and one already in the catalog is followed from there, not copied.
  - A guest or a guest-role account keeps their own creators in the browser (guests: `touchline.guest.own-creators`, erased by Delete my data; accounts: `touchline.account.<userId>.own-creators`), and removing one deletes it.
  - The admin's follows and links add the creator to the shared `creators` catalog for good (it's suggested to everyone), with the stars picked as its `default_rating` (3 from search), and follow it. Everyone can follow and remove catalog creators but not delete them.
  - Switches and ratings are per follower, like `user_sources`: `user_creators.enabled` and `user_creators.rating` (null: the catalog's `default_rating`) for accounts, the same fields on a guest's follow rows, and on own creators.
- Settings has no Server & data section. The scores provider is fixed (football-data.org), and its token is a Supabase secret, set outside the app.
- Guests delete their data in Settings → Account ("Delete my data"), confirmed by typing DELETE. It removes everything saved in this browser. A guest-role account gets "Delete my account" instead. The admin can't delete themselves there.
- Privacy: a public `/privacy` page, linked from Sign in and Settings. Its text lives in `src/pages/PrivacyPage/privacyPolicy.ts` as structured sections (paragraphs, bullet lists, bold labels), effective December 3, 2026. Change the text there, and the effective date with it.
- Appearance (theme, time zone, clock) belongs to the device, in `uiStore`, not to the account.
- Feedback: the header's Feedback button opens a Tally form, and Tally writes each response to a Google Sheet. The Administration dashboard reads that sheet's first tab from the Google Sheets API and works out each column's kind from its title and answers (`classifyColumn`), so it follows edits to the form. Hand-picked charts and card labels live in `QUESTIONS` (in `useFeedback`), by each question's exact title: rename a question in Tally and update it there. Pie slices use the `--color-category-*` tokens, in their fixed order. Highcharts, its chart library, loads only with the Administration page. Highcharts is free for personal and non-commercial use, and commercial use needs a paid license.
- Hosting: the frontend is hosted on Google Firebase Hosting. Supabase hosts the backend.
- Scores provider: football-data.org, on the free tier (10 requests a minute, the current season of all 6 catalog competitions, and scores delayed by an amount it doesn't state). API-Football was dropped for scores because its free plan has no current season. Squads still come from its free plan (100 requests a day, 10 a minute), because `players/squads` takes no season. Live scores refresh every minute: at most 7 requests in a minute, when the live run and the 3-hourly sync meet. Live scores without the delay need the "Free w/ Livescores" tier (€12 a month).
- The live panel replaced Fixtures on Home, following `design/home.html`, except that pinned cards show no minutes-played bar, goal times or latest event, only the score and minute: the free tier sends no goal times, and goals scored before `poll-scores` first sees a match all got that run's minute. Pins stay in the browser for everyone, like own feeds (guests: `touchline.guest.pins`, erased by Delete my data; accounts: `touchline.account.<userId>.pins`). Pinning or unpinning shows a toast. The team names of every match in the panel (pinned cards, live rows, Next up and Results) are an underlined link, followed clubs in bold, with the new-tab icon, opening Google's results for "<home> vs <away>" (`matchSearchUrl`) in a new tab. A Next up search adds the date ("13 Dec"), and a result's adds the score ("2-1"). The GOAL alert's View match opens the same search in a new tab. The designs don't show the link.
- `ingest-feeds` runs every 15 minutes, and stories are kept for 14 days. It skips feed items that name no club in `follow_targets`, because every story needs a club and a competition. Two libraries are imported only inside the function, never in the app: its RSS parser, fast-xml-parser (through the function's `deno.json`), and `@supabase/server`, Supabase's helper for checking the cron key.
- Story types: a bait headline ("reacts to", "verdict on", "breaks silence", "message to", "just like") makes a story news, and its article is never read. Otherwise an article outweighs its headline. Headline and summary keywords give a first type (`classify`). Then the article's opening and closing paragraphs settle it (`classifyWithLead`):
  - A transfer: the opening paragraph says a move is done ("has signed", "here we go"), in a sentence with no rumor wording.
  - A rumor: when the headline says rumor, a sentence of the article with sure rumor wording ("interest", "linked", "scouts"), or with everyday wording ("talks", "keen", "approach") beside a move. Otherwise, rumor wording beside a move in the opening paragraph, or in two such sentences further down.
  - Else news.
  - Once every club's squad has loaded, a rumor or transfer is news (`NewsReason`, with no report) when:
    - it names no known player, in its headline and the paragraphs read;
    - it's about a club's game: it says "performance", names one catalog club and only that club's players, and came out within 3 days of that club's game in `matches`, before or after;
    - it's about a club's own players: it says "return", "performance" or "rating" (those words exactly), and names one catalog club and only that club's players;
    - or it's about a new contract for a player in the story club's squad: the headline says he signs a new deal, extends his contract, commits his future or gets a contract extension, or the opening paragraph says he has.
  - Articles are read with a plain paragraph reader, not Mozilla's Readability: on live pages it found the same opening paragraphs at a fraction of the CPU, and Readability would add two dependencies. The closing paragraphs are the last ones before the element that holds the article body closes (found by counting nested tags), so comments, bios and related stories after it don't count. A page with no such element, or cut off before it closes, gives its opening paragraphs only. Google News was removed as a source, because its links open Google's redirect pages, not the articles. The Liverpool Echo is read from its football section's feed, because its main feed carries the city's news, which names Liverpool.
- The catalog of clubs and leagues is the big five leagues and the Champions League for the current season, with every club in them, including Champions League clubs from other leagues. It's loaded by migration, from each competition's Wikipedia season page.
- Crests: every club's crest is indigo and every league's is green. The colour comes from the kind, so no club or league has its own. The Everything item in the Following rail stays grey.
- Settings banner copy: "Changes save to your Touchline server as you make them." for an account, and "Changes save in this browser as you make them." for a guest (the "Nothing is sent anywhere else" promise was dropped).
- Rumor threads: name matching, no third-party text processing. `ingest-feeds` looks for known player names (squads cached from API-Football) in each rumor or transfer story's headline and its article's opening and closing paragraphs. A player the headline only compares someone to ("the next …", "than …") or sets aside (an opening "Forget …:" or "Mix of …:") doesn't count, and neither does one the story would replace or back up ("to replace Kane", "a Díaz backup"). A report joins the thread with the same player, club and transfer window; otherwise it opens a new thread.
  - Each sentence of the article that names a player scores 3, and the headline 1. He needs 4 when the headline or the opening paragraph names him, else 9, so a name the article drops once, or only further down, isn't who it's about. The highest score wins, and a tie goes to the first the article names. With no article, the first player the headline names wins.
  - A surname several players share is narrowed by the clubs the same sentence names, then by the clubs the story names. Once the story gives a first name, a bare surname only fits players with that initial.
  - The thread's club is the story's club, and the move is outbound when the player is in that club's squad, set when the thread opens. The window is the one the headline names, else the one the article's opening paragraph looks ahead to ("next summer", "the upcoming January window"), else September to January for January and February to August for the summer.
  - The title is the player's name, the full name once a headline gives it ("Ryan Gravenberch" for API-Football's "R. Gravenberch"). The summary is the newest headline.
  - Each report's stance and stage come from keywords in its article's opening paragraph, since the article outweighs the headline, in narrower wording, and only for what's done ("has signed a new contract", not "unlikely to sign a new contract"). The article never confirms a move or agrees a fee, since articles recap old moves.
  - When the opening paragraph places nothing, the headline's keywords do. A confirmed signing needs wording that names the move, because the tracker shows the furthest stage any report reached and a confirmation sets confidence to 5. An agreed fee or signing in the headline that the opening paragraph shows is a new contract denies the move.
  - Each report links to its article in a new tab. The designs don't show the link.

## Open Decisions

Ask before deciding any of these.

- None at the moment.

## Working Rules for Claude

- Ask before:
  - adding dependencies
  - changing the folder structure
  - upgrading a major version (React, Vite, React Router, Supabase, Storybook)
  - deciding anything in **Open Decisions**
- Run typecheck, lint, and tests before saying a task is done, and report the results.
- Keep changes scoped to the request. Note unrelated issues instead of fixing them.
- When the shape of data changes, update in this order: Zod schema → migration → `pnpm db:types` → mappers → mock seed JSON and `seed.sql` → consumers.
- Never weaken or disable an RLS policy to make something work. Ask instead.
- Never expose a secret to the client (see **Data and Security**).
- Match the designs. If a screen or state isn't designed, ask before inventing it. Design/ holds the visual spec: *.html (rendered pages) and screenshots/ for layout and styles, _.data.json for mock data, and source/_.dc.html for interaction behaviour.
