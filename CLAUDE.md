# CLAUDE.md — project brain

Read this at the start of every session. If a request conflicts with anything
in **Locked decisions**, say so before writing code rather than quietly
working around it.

---

## What this is

A 30-day challenge that teaches someone how to pray, which then becomes an
ongoing prayer journal.

Two sessions a day: a longer morning session (teaching + question) and a short
evening session (reflection). The user answers by typing or by voice. After
Day 30 the challenge ends and the app becomes an evergreen prayer/journal app
built around the user's own template.

**The user is a beginner** — someone who freezes when asked to pray out loud,
or was raised in church and drifted. Every design decision serves that person,
not someone with an established practice.

**Promise:** "Thirty days from now, you'll know what to say."

---

## Locked decisions

These are settled. Don't reopen them without being asked to.

### Product
- **The app never supplies prayer wording.** It supplies the *question*. Every
  word the user prays is their own. This is the entire thesis — if a change
  would have the app write a prayer, the answer is no.
- **No AI evaluates, scores, or rewrites what a user prayed.** Not now, not as
  a feature later.
- **No social layer.** No feed, no sharing of content, no leaderboards, no
  comparing users. (This is what makes it structurally simpler than Carried.)
- **Guilt is never a retention mechanic.** No streak-loss notifications. A
  missed day gets "you're not behind," never a broken-streak alert.
- **Streaks have grace days** — two per calendar month, applied automatically
  and silently. They are never sold as an in-app purchase.
- **Example-answer hatch** appears on Days 1–8 only, collapsed by default,
  labelled a sample answer and not a script. Enforced by the data: the
  `exampleAnswer` field simply doesn't exist on days 9–30.
- **Evening prompts are themed during the challenge, fixed in evergreen mode.**
- **The challenge is repeatable.** On a repeat run, previous answers stay
  hidden until the end.

### Content
- **Scripture text is World English Bible (WEB), public domain.** Every
  `ContentDay` carries both `scriptureRef` and `scriptureText` — never show
  a reference without its text. `scriptureText` is static, fetched once
  from bible-api.com for the matching `scriptureRef`, and written directly
  into `content/days.ts`. Never fetched at runtime. A different translation
  would need its own licensing check before replacing WEB.
- **Challenge days and Path days are the same shape** (`ContentDay`). One set
  of screens renders both. Don't fork this.
- `content/days.ts` is a manuscript. Treat edits there as editorial, not
  technical.

### Architecture
- **v1 is local-first. There is no backend.** No Supabase, no accounts, no
  sign-in. Content ships inside the app; the user's answers and voice notes
  stay on the device. A backend arrives later only for cross-device sync and
  cloud backup, as a paid feature.
- Voice notes are stored on-device. Any sync is explicit opt-in.
- Journal content is never sent to analytics and never used for training.

---

## Stack

- React Native + Expo (managed), TypeScript
- Expo Router — file-based routing; `app/(tabs)/` is a route group, brackets
  keep it out of the URL
- Local storage for user data (no remote DB)
- EAS Build → TestFlight → App Store
- Target: iOS first

---

## Layout

```
app/            screens (Expo Router)
  (tabs)/       tabbed section — Today lives here
content/
  index.ts      types, blocks, helper functions
  days.ts       the 30 days — content, not code
docs/           product specs and reasoning
```

Import paths from `app/(tabs)/` reach content via `../../content`.

---

## Build roadmap

1. ✅ Skeleton — Expo app running on device
2. ✅ Content — 30 days as typed data
3. ✅ Today screen — which day, which session, render it
4. ✅ Session flow — question → answer → saved locally
5. ✅ Progress & streak — grace days, roadmap view
6. ✅ Notifications — two daily reminders
7. ✅ Voice mode — record, play back, on-device
8. ✅ Prayer list — requests, answered log, resurfacing
9. ✅ Day 30 handover + evergreen mode
10. ⬜ **Paths, paywall, TestFlight, App Store** ← current

Update this list when a step lands.

---

## Writing style for anything user-facing

The copy is part of the product. Match the voice already in `content/days.ts`.

- Short sentences. Plain words. No churchy register, no motivational-app
  register.
- Second person, present tense. "Say it." not "You may wish to consider saying."
- Never tell the user how they should feel, or how the prayer should have gone.
- Empty states are invitations, not apologies.
- Notifications are invitations: "Five minutes before the day starts." Never
  "Don't lose your streak!"

---

## Not yet decided

- The real app name (`thirty` is a placeholder — folder name, `app.json`,
  and bundle identifier all still need it)
- Paywall pricing implementation

---

## Commands

```bash
npx expo start          # dev server
npx expo install <pkg>  # install a dependency (use this, not npm install)
```

Commit after every completed step.
