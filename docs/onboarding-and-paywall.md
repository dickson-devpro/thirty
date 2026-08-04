# Onboarding, paywall, and ship checklist — v2

**Changed from v1:** onboarding cut from ten screens to seven. Paywall moved out of onboarding entirely — Day 1 is free, the wall appears at Day 2. Trial is 7 days. Pricing raised.

---

## Principles

1. **Every answer must change something.** If a question doesn't alter the app, cut it — users can tell when a quiz is theatre.
2. **Diagnose, don't wound.** Ask what's hard, not what they've failed at. "When did you last pray?" is a shame question and it's the wrong first impression.
3. **No fake processing.** No "analysing your prayer profile" loading bars.
4. **Recognition is the emotional beat.** The payoff screen names their struggle back to them, says it's the most common answer there is, and points at the exact day that handles it.
5. **Nobody sees a price before they've prayed once.** The sell is the experience of Day 1 being easier than they feared.
6. **No countdowns, no scarcity, no strikethrough pricing.** Trust is the entire asset.

---

## Onboarding — seven screens

### 1 · Promise
> **In 30 days, you'll know what to say.**
> A short prayer, morning and evening. No script, no performance.

`Start` — *Takes two minutes to set up.*

---

### 2 · Where are you starting?
Single select.

- I've never really prayed
- I say the same few lines
- I pray, but I run out of words
- I used to, and stopped

---

### 3 · What's the hard part?
Multi-select. **This is the diagnostic.** Every option is a documented struggle.

- I don't know what to say
- It feels like nobody's listening
- My mind wanders
- I feel like I shouldn't be asking
- I'm fine on my own, but I freeze in front of people
- I start, then stop after a few days

---

### 4 · Recognition
Header fixed, body keyed to their first selection.

> **You're in normal company.**

| If they chose | Body |
|---|---|
| Don't know what to say | It's the most common answer there is. Day 1 asks for one sentence — that's the whole task. By Day 29 you'll pray for ten minutes with no prompt at all. |
| Nobody's listening | Day 12 is about exactly that. We won't promise you'll feel something. We'll show you what to do when you don't. |
| Mind wanders | Day 4. The answer isn't concentrating harder — it's noticing where your mind went and praying about that. |
| Shouldn't be asking | Day 3, and it's that early on purpose. Most people who stop praying stop because they feel unworthy to speak, not because they stopped believing. |
| Freeze in front of people | Day 27. You'll have three weeks of practice on your own first. |
| Start, then stop | Missed days don't reset anything here. There's no streak to lose and no catching up to do. |

`Show me Day 1`

---

### 5 · How do you want to pray?
- In writing
- Out loud
- I'll decide later *(→ defaults to writing)*

*You can switch at any point.*

If they pick out loud: *Praying out loud is its own skill. Worth practising.*

---

### 6 · When will you do this?
Two time pickers. Defaults 7:00 and 21:30.

*Morning takes about six minutes. Evening takes three.*

---

### 7 · Reminders
Shown **above** the OS prompt:

> Two reminders a day, at the times you picked. That's the only thing we'll ever send you.

`Turn on reminders` · `Not now`

At the bottom of the same screen:

> Your answers stay on this phone. We never read them.

---

### Then: Day 1
Straight in. If the current time is past their evening time, ask once — *"It's late in the day. Would you rather start fresh in the morning?"* — otherwise don't ask at all.

**After Day 1 evening completes**, show once:
> **Is there something you want God to do?**
> We'll save it, and ask you about it in a month.

Input · `Skip`. Creates the first PrayerRequest, which powers the answered-prayer resurfacing later.

---

## Paywall

**Placement:** on opening Day 2, and on Roadmap or Prayers access once Day 1 is complete. Never during onboarding.

> **Keep going.**
> You've done one day. There are 29 more — and then it's yours for good.

| Plan | Price | Note |
|---|---|---|
| **Yearly** *(default)* | £59.99 / $59.99 | £5 a month |
| Monthly | £9.99 / $9.99 | |

`Start 7 days free`

*Cancel any time in Settings. We'll remind you the day before it ends.*

Links: `Restore purchases` · `Terms` · `Privacy`

Dismissible with a small `Not now` — returns to Today with Day 1's recap still readable. Reappears on next open.

**Pricing notes**
- £9.99/month sits in the category norm (Hallow, Abide, Glorify £8–9) rather than acting as a decoy — the annual plan's £5-a-month framing is what has to carry the upsell now.
- Every price shown in the app is read live from the RevenueCat product (`priceString`) — never hardcoded. The £5-a-month note under Yearly is calculated from the yearly product's price, not typed in. See `lib/purchases.ts`.
- Set **one base price** in App Store Connect and let Apple generate every other storefront. Don't hand-set 175 currencies.
- **Lifetime is currently dropped.** Decide deliberately: real cash up front and a good fit for this product, but it caps lifetime value.

**Trial reminders**
- In-app banner on day 6 of the trial: *"Your trial ends tomorrow."* One line, dismissible, no urgency styling.
- Enable RevenueCat's trial reminder notification.

---

## What each answer actually does

| Question | Effect in the app |
|---|---|
| Where are you starting | Segments analytics. Chooses one of two Day 1 idea variants. |
| What's the hard part | Flags the matching day on the Roadmap with "this one's for you". Selects encouragement copy at Days 7, 15 and 25. |
| Writing or speaking | Sets default input mode. |
| Times | Schedules both reminders, and gates the evening session. |
| One request *(post Day 1)* | Creates the first PrayerRequest. |

---

## Ship checklist

**Blocking, do first**
- [ ] Decide the real app name; check App Store availability
- [ ] Apple Developer Program membership
- [ ] Bundle identifier — **permanent after first submission**
- [ ] App icon (1024px) and splash screen
- [ ] Privacy policy and terms, hosted at public URLs

**Payments**
- [ ] RevenueCat account, iOS app configured
- [ ] Two products in App Store Connect, both with a 7-day introductory free trial
- [ ] Paid Applications agreement signed *(nothing sells until this is done)*
- [ ] Trial, restore purchases, and the Day 2 wall all tested on a sandbox account
- [ ] Confirm Day 1 is genuinely reachable with no entitlement

**Store listing**
- [ ] Screenshots at 6.7" and 6.5"
- [ ] Subtitle, description, keywords
- [ ] Age rating questionnaire
- [ ] App Privacy labels — declare no data collected, which is true and worth saying loudly

**Quality**
- [ ] Crash reporting (Sentry)
- [ ] Analytics on events only — never content. Never log an answer, a prayer request, or a recording.
- [ ] Export and delete-everything both actually work
- [ ] Test on a small phone (SE) and with Dynamic Type at maximum

**Content**
- [ ] Theological review of all 30 days — still outstanding, longest lead item
- [ ] Days 16, 17 and 26 reviewed specifically
- [ ] Confirm every WEB verse against the source text

**Beta**
- [ ] TestFlight with 10–20 real beginners
- [ ] Watch where they drop out in week one — that's your fade calibration
- [ ] Watch Day 1 → Day 2 conversion specifically; that single number decides the business
