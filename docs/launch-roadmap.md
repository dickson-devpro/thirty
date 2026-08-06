# Launch roadmap — Unscripted Prayer

**Where you are:** app built, onboarding built, App Store Connect configured, subscriptions created, Paid Apps agreement active.

**What's left:** finish RevenueCat, make the app look like a product, get a build on TestFlight, write the store listing, submit.

**Realistic timeline:** submit in 2–3 days, live in 4–5. Apple review is 24–48 hours and can't be rushed.

Do the phases in order. Don't jump ahead — several steps depend on the one before.

---

## Phase 1 · Finish RevenueCat (30 minutes)

**1.1** Finish the RevenueCat survey — company name `Unscripted Prayer`, platform **React Native**.

**1.2** Apps → **+ New** → App Store
- Bundle ID `com.digitaladdenda.unscriptedprayer`
- Upload the `.p8` file, Key ID, Issuer ID from App Store Connect → Users and Access → Integrations

**1.3** Products → import or add `unscripted_yearly` and `unscripted_monthly`

**1.4** Entitlements → **+ New** → identifier `pro` → attach **both** products

**1.5** Offerings → **+ New** → identifier `default` → set as current
- Package: Annual → `unscripted_yearly`
- Package: Monthly → `unscripted_monthly`

**1.6** Project Settings → API Keys → copy the **public Apple key** (starts `appl_`)

✅ **Done when:** you have the `appl_` key in your clipboard.

---

## Phase 2 · Wire the real billing (1 hour)

**2.1** Add the key to the project. Never commit the `.p8` — only the public `appl_` key goes in code.

**2.2** Replace the stub in `lib/purchases.ts` with the real SDK. Prompt for Claude Code:

```
Replace the stub in lib/purchases.ts with real RevenueCat.

react-native-purchases is installed. Public Apple key: <paste appl_ key>

- Configure the SDK in app/_layout.tsx on mount, iOS only.
- getPlans() returns the packages from the "default" offering with real
  localised priceStrings.
- isSubscribed() checks the "pro" entitlement.
- purchase(package) and restore() call the real SDK.
- Handle: purchase cancelled, network failure, already subscribed —
  none should crash or show a raw error.
- Keep the existing function signatures so no screen needs changing.
- Paywall must read priceString from the product. Never hardcode a price.
```

**2.3** Test in sandbox — needs a real build, so this actually happens in Phase 5.

✅ **Done when:** the code compiles and the paywall renders prices from RevenueCat.

---

## Phase 3 · The app icon (2 hours)

Blocking for every build. Nothing ships without it.

**3.1 Design direction.** The icon has to read at 60px. One idea only.

Strongest options for this app:
- A single quotation mark or speech mark — "your own words", instantly legible
- An open, empty speech bubble — the unscripted idea
- A simple flame — traditional, warm, crowded category
- A lowercase "u" in the serif face — wordmark route

My pick: **the speech mark**, in your accent green on a deep background. It's the thesis, it's unique in the category, and it survives being tiny.

**3.2 Make it.** Options: Figma yourself, Canva template, or brief a designer on Fiverr (£20–40, 24-hour turnaround). Whatever route, you need one 1024×1024 PNG, no transparency, no rounded corners — Apple applies the mask.

**3.3 Generate the sizes.** Put the 1024 file at `assets/images/icon.png`, referenced in `app.json`. Expo generates every other size at build.

**3.4 Splash screen.** Same mark on the same background. `assets/images/splash-icon.png`.

✅ **Done when:** `app.json` points at both, and the app shows your icon on the home screen.

---

## Phase 4 · Walk the app yourself (1 hour)

Do this before screenshots — you'll find things to fix, and you don't want to reshoot.

**4.1** Delete everything, reset onboarding, start as a brand new user.

**4.2** Complete Day 1 morning and Day 1 evening for real. Actually pray them. Write real answers.

**4.3** Check: the first-request prompt appears after Day 1 evening. The paywall appears when you open Day 2. "Not now" works. Day 1 recap is still readable.

**4.4** Test voice mode: record, play back, delete.

**4.5** Test on a small screen. If you don't have an SE, use the iOS Simulator.

**4.6** Write down every bug. Fix the blocking ones now, park the cosmetic ones for v1.1.

✅ **Done when:** you can go from install to Day 2 paywall without hitting anything broken.

---

## Phase 5 · First TestFlight build (2 hours, mostly waiting)

**5.1** Bump the version in `app.json` to `1.0.0`.

**5.2** Build:
```bash
npx eas-cli@latest build --platform ios --profile production
```
15–40 minutes in the queue.

**5.3** Submit to App Store Connect:
```bash
npx eas-cli@latest submit --platform ios
```

**5.4** Wait for processing (10–30 minutes), then App Store Connect → TestFlight.

**5.5** Complete the **Export Compliance** question. Your app uses only standard HTTPS encryption, so the answer to "does your app use non-exempt encryption" is **No**.

**5.6** Install via TestFlight on your own phone.

**5.7** **Test the purchase in sandbox.** Sign out of the App Store on your phone (Settings → your name → Media & Purchases → Sign Out), open the app, hit the paywall, buy. It'll prompt for a sandbox account — use the tester you created. No money moves.

✅ **Done when:** you've completed a sandbox purchase and the app unlocks.

---

## Phase 6 · Screenshots (3 hours)

The single biggest driver of installs. Don't rush these.

**6.1 Sizes needed.** Only two:
- 6.9" (1320 × 2868) — iPhone 16 Pro Max
- 6.5" (1242 × 2688) — iPhone 11 Pro Max

Capture on the simulator at those device sizes for pixel-perfect output.

**6.2 The five shots, in order.** Each is a real screenshot with a caption above it, on a solid background in your palette.

| # | Screen | Caption |
|---|---|---|
| 1 | Day 1 Read step | In 30 days, you'll know what to say |
| 2 | Day 1 Pray step, question large | No scripts. One question, and your own words |
| 3 | Voice mode recording | Write it, or say it out loud |
| 4 | Roadmap, several days done | Thirty days, from one sentence to ten minutes |
| 5 | Prayers / Testimony | Keep a prayer list. Mark what gets answered |

**6.3 Make the frames.** Figma or Canva: 1320 × 2868 artboard, solid background from your palette, caption in Newsreader at the top third, device screenshot below. Same layout across all five.

**6.4** Export as PNG, upload to App Store Connect → your app → the 6.9" and 6.5" slots.

✅ **Done when:** five consistent screenshots are uploaded at both sizes.

---

## Phase 7 · Store listing copy (1 hour)

**7.1 Name and subtitle**
- Name: `Unscripted Prayer` (30 char limit)
- Subtitle: `Learn to pray in 30 days` (30 char limit)

**7.2 Keywords** (100 characters, comma-separated, no spaces, no repeats of the name)
```
pray,prayer,christian,devotional,journal,faith,bible,habit,beginner,daily,god,quiet time
```

**7.3 Promotional text** (170 chars, editable without review)
```
A 30-day challenge that teaches you to pray in your own words. One question each morning, one each evening. Nothing you write ever leaves your phone.
```

**7.4 Description** — first three lines matter most; everything else is behind "more".

```
Most people who want to pray get stuck in the same place: they don't know what to say.

Unscripted Prayer doesn't hand you a prayer to read. It asks you one question, morning and evening, and gets out of the way.

Day 1 asks for a single honest sentence. By Day 29 there's no question at all — ten minutes, and your own words.

HOW IT WORKS

• A short session each morning, a shorter one each evening
• Thirty days that move from very specific prompts to none at all
• Answer by writing, or by speaking out loud
• Keep a prayer list, and mark things answered
• After Day 30 it becomes an everyday prayer journal

BUILT FOR BEGINNERS

If you were raised in church and drifted, or you freeze when someone asks you to pray out loud, or you say the same few lines and run out — this was built for you.

Day 3 is about feeling like you shouldn't be asking. Day 4 is about your mind wandering. Day 12 is about praying when it feels like nobody's listening. Day 27 is praying out loud with another person.

PRIVATE BY DESIGN

Your answers and recordings are stored on your phone. Not on our servers, not read by us, never used to train anything. There are no accounts and no sign-in.

NO GUILT

No streak-loss alerts. No catching up. Miss a week and it picks up where you left off.

Scripture from the World English Bible (public domain).

Day 1 is free. Then 7 days free, and £9.99/month or £59.99/year.
```

**7.5 URLs**
- Support URL: your support page
- Marketing URL: your landing page

**7.6 Category:** Primary **Lifestyle**, secondary **Health & Fitness**.

**7.7 Age rating:** Answer the questionnaire. Everything is No — you'll land at 4+.

**7.8 App Privacy:** Data Not Collected. If you've added crash reporting, declare Diagnostics → Crash Data, not linked to identity.

✅ **Done when:** every field on the version page is filled and saved.

---

## Phase 8 · Submit (30 minutes)

**8.1** Version page → confirm build attached, screenshots uploaded, all copy in.

**8.2 App Review Information**
- Sign-in required: **unticked**
- Contact: your name, phone, email
- Notes:
```
No account or sign-in is required.

Day 1 (morning and evening) is free to use. The paywall appears when
opening Day 2. To review the full course, please use the sandbox
purchase flow.

All user content is stored locally on device. The app has no backend
and no social features.
```

**8.3** Subscriptions: add both to this version so they're reviewed together. Each needs a review screenshot — a screenshot of your paywall works.

**8.4** Release: **Manually release this version**, so you control the moment it goes live.

**8.5** **Add for Review** → **Submit**.

✅ **Done when:** status is *Waiting for Review*.

---

## Phase 9 · While you wait (24–48 hours)

**9.1 Theological review** — still your biggest outstanding risk. Send the 30 days to two or three pastors or ministry leaders now. Days 16, 17 and 26 especially. If something needs changing, it's a content update, not a resubmission.

**9.2 TestFlight beta** — invite 10–20 real beginners. External testers need a short Beta App Review (usually under 24h). Watch where they drop out in week one.

**9.3 Landing page** — point unscripted.digitaladdenda.com at the App Store listing once you have the URL.

**9.4 Prepare for rejection.** Most first submissions get one. Common causes here: subscription terms not visible enough on the paywall, missing restore purchases, or a reviewer not finding the free content. All are quick fixes and a resubmission usually gets reviewed within a day.

---

## Critical path summary

```
RevenueCat → wire billing → icon → self-test → build →
TestFlight → sandbox purchase → screenshots → copy → submit
```

**Do today:** Phases 1, 2 and 3. Brief the icon first if you're outsourcing it — that's the only thing with someone else's turnaround time in it.
