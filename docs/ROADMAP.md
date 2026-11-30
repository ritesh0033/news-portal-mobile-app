# Roadmap — Mobile App Build Order

Each phase ends in a build testers can install. Don't start a phase before the previous one's
exit criteria hold. ✅ = done, 🟡 = partly done, ⬜ = not started.

## Phase 0 — Foundation ✅

1. ✅ Expo SDK 58 project (TypeScript strict, Expo Router in `src/app/`, React Compiler), `app.json`.
2. ✅ ESLint (`eslint-config-expo`), `@/` path alias, Jest (`jest-expo`).
3. ✅ `src/config/env.ts` (`EXPO_PUBLIC_*`), `src/lib/storage.ts` (kv-store), `src/lib/secure-storage.ts`.
4. ✅ `src/api/` — `apiFetch`, envelope unwrapping, `ApiError`/`NetworkError`, `apiErrorMessage`,
   single-flight token refresh, QueryClient with NetInfo/AppState wiring.
5. ✅ `src/db/` — versioned migrations, serialised writes, daily pruning.
6. ✅ Theme (light/dark), typed en/ne strings, base UI kit.
7. ✅ Root layout: migrations + token hydration before first render, providers, splash.
8. ⬜ `eas.json` and EAS project — added with the first store/dev build.
9. ⬜ Sentry.

**Verified:** `tsc` clean, lint clean, 25 unit tests pass (formatting, article layout, envelope
parsing, error messages, rotation-safe refresh), Android JS bundle builds, `expo-doctor` 20/20,
response shapes checked against the local Django API.

## Phase 1 — Reader MVP 🟡

1. ✅ Onboarding: edition, location (GPS → district/municipality suggestion, cascading ward picker), skip.
2. 🟡 Home: ✅ location chip, breaking, banner, ranked feed (infinite), `home_top` + inline ads ·
   ⬜ photo of the day, rashifal widget.
3. ✅ Article detail: body with inline photos, tags, byline, views, text size, share (web URL),
   save for offline, read history, offline fallback to the local copy, inline/bottom ads.
4. ✅ Categories + category feed (sub-category chips), search. ⬜ Trending.
5. ✅ Accounts: register, login, logout (refresh token blacklisted), `/me/`, ward synced to the
   account. ⬜ Google Sign-In (needs a dev build), edit profile / avatar.
6. ✅ Comments: read + post (pending-moderation notice).
7. ⬜ Media tab (expo-audio for radio/podcasts in Expo Go; track-player later for lock-screen controls), expo-video.
8. ⬜ Calendar month grid, day screen, rashifal.
9. ⬜ Notes with offline outbox.
10. 🟡 ✅ Settings (edition, theme, text size) · ⬜ about, contact, feedback, team.
11. ⬜ Deep links (custom scheme + web URL rewrite in `+native-intent.tsx`).
12. ✅ Full location tree in SQLite for offline picking — synced from the companion API after
    launch, refreshed after 30 days; the picker falls back to the live API until it lands.
13. ✅ Force-update gate + maintenance / update-available banner (companion `/app-config/`).

**Exit:** every screen in [SCREENS.md](SCREENS.md) §2 works against staging; reading saved
articles works in airplane mode; E2E flows pass.

## Phase 2 — Newsroom (reporters) ⬜

Compose with camera/gallery, local drafts, submit for review, breaking headline, my articles
with review notes, review queue for district/national reporters.

**Exit:** a ward reporter files a story with photos from a phone and a district reporter
approves it from another phone; it appears on the web.

## Phase 3 — Push and store launch ⬜

Needs [BACKEND_CHANGES.md](BACKEND_CHANGES.md) §1, §2, §4, §6, §9.

1. Device registration, permission soft-ask, Android channels, tap → deep link.
2. Notifications inbox with badge.
3. App Links / Universal Links.
4. Force-update gate.
5. Store assets, privacy labels (location: used on device, not collected; no tracking),
   Play Store data-safety form.
6. Production builds, staged rollout (10 % → 50 % → 100 %).

## Phase 4 — Polish ⬜

Ad impressions, panchang on the Today card, home-screen widget (today's BS date + top
headline), bookmarks sync, accessibility audit (TalkBack/VoiceOver, dynamic type), performance
pass on low-end Android.
