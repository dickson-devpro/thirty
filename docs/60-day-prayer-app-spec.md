# The 60-Day Prayer Challenge — Full Product Spec

*Working name placeholder: **Sixty** / **Upper Room** / **Daily Bread** / **Amen**. Name notes at the end.*

---

## 1. The promise

> **"In 60 days, you'll be able to pray for fifteen minutes without a script."**

That's the whole product in one sentence, and it should be the first thing a user reads. It's specific, it's measurable, and it names the exact fear the target user has: *I don't know what to say.*

The user you're building for is not the person who prays daily already. It's:

- the person who was raised in church, drifted, and feels awkward starting again
- the new believer who can say "thank you for this food" and then goes blank
- the person who only prays in a crisis and feels guilty about it
- the person who can pray in their head but freezes when asked to pray out loud

Every design decision below serves one of those four.

---

## 2. Design principles (read these before building anything)

**1. Fade the scaffolding.** Day 1 gives the user words to read out loud. Day 60 gives a blank page and a timer. The entire curriculum is a slow removal of support. This *is* the product — everything else is packaging.

**2. Morning teaches, evening reflects.** Morning is forward-facing and where the lesson lives (5–7 min). Evening is backward-facing, low effort, nearly identical every night (3 min). Asymmetry is deliberate: an evening that's as demanding as the morning is the #1 cause of drop-off in twice-daily apps.

**3. Never grade the prayer.** No scoring, no "prayer quality" analysis, no AI critiquing someone's words to God. You can measure *showing up*. You may never measure *devotion*. Break this and you lose the audience permanently — and deservedly.

**4. Guilt is not a retention mechanic.** A missed day gets "welcome back," never "you broke your streak." The user's existing relationship with prayer is probably already tangled up with shame; the app's job is to lower that, not add to it.

**5. Private by default, visibly so.** A prayer journal is the most sensitive text a person will ever type. Encryption, biometric lock, no content training, one-tap export and delete — and *say so on the paywall*. Privacy is your marketing, not just your compliance.

**6. Denominationally hospitable, not vague.** Ground everything in Scripture and the Lord's Prayer — the common ground almost every tradition shares. Where traditions diverge (tongues, praying to saints, liturgical hours), present as "some Christians…" and make it optional.

---

## 3. Onboarding flow

Seven screens, under 90 seconds, and **Day 1 starts immediately** — never "come back tomorrow."

| # | Screen | Purpose |
|---|---|---|
| 1 | **The promise** — one line, one button ("I want to learn") | Frame the outcome, not the features |
| 2 | **Where are you starting?** — *I've never really prayed / I say the same few lines / I pray but run out of words / I used to, and stopped* | Sets tone of copy + seeds Day 1 variant. Also your best segmentation data |
| 3 | **What's hard about it?** (multi-select: *I don't know what to say / I feel like nobody's listening / I get distracted / I feel guilty / I'm embarrassed to pray aloud*) | Used to personalise encouragement copy at Days 7, 21, 40 |
| 4 | **Journal or voice?** — with a 10-second demo of each | Sets default input mode; switchable any time |
| 5 | **When do you wake, when do you sleep?** — two time pickers, app suggests 7:00 and 21:30 | Reminder times. Ask times, not "allow notifications" |
| 6 | **Notification permission** — with reason shown *above* the OS prompt: "Two nudges a day. That's the whole product." | Priming doubles opt-in |
| 7 | **First prayer request** — "Is there one thing you'd want God to do?" | Seeds the Prayer List. This single answer is what powers your best retention feature (see §7) |

Then: **Day 1 unlocks now.** Not tomorrow morning.

Optional screen 8: Bible translation preference (see §11 on licensing).

---

## 4. The daily loop

### Morning session — "Set" (5–7 min)

```
[Day card]  Day 14 · Phase 2: Praise
            "Praying a Psalm"
            ↓
[Teach]     ~60 words. One idea only. Never a sermon.
            ↓
[Anchor]    One Scripture reference, shown in the user's translation.
            ↓
[Template]  Today's prayer structure — 3 to 5 movements,
            with scaffolding at whatever level today sits at.
            ↓
[Pray]      Journal mode: prompts appear one at a time, keyboard up.
            Voice mode: tap-and-hold or hands-free; app reads each
            prompt aloud, then waits in silence for you.
            ↓
[Close]     "Amen." → gentle haptic + the day's mark on the calendar.
            ↓
[Carry]     One line to keep with you today (a breath prayer,
            a verse fragment). Goes to the lock screen widget.
```

### Evening session — "Review" (3 min)

Same five movements **every night** for 60 days, with only the middle step flavoured by the day's theme. Repetition is the point — this is the habit you're actually installing.

1. **Pause** — 30 seconds, breathing animation, no words required
2. **Thank** — "One good thing from today"
3. **Look back** — the day's themed reflection question
4. **Release** — "One thing to hand over before you sleep" (confession, worry, or regret)
5. **Rest** — a one-line spoken blessing over the user, then the app dims and gets out of the way

Evening should be completable in bed, in the dark, one-handed, without typing if the user doesn't want to.

---

## 5. The scaffold-fade system

This is the mechanic that makes the 60 days actually *teach* rather than just deliver 60 devotionals.

| Level | Days | What the user sees | Example |
|---|---|---|---|
| **L1 — Read it** | 1–10 | A complete written prayer with blanks to fill | "God, thank you for ______. Today I'm worried about ______." |
| **L2 — Start it** | 11–25 | Sentence openers only | "Something I noticed about you today is…" |
| **L3 — Prompt it** | 26–40 | A question, no words given | "Confess one specific thing. Be exact, not general." |
| **L4 — Theme it** | 41–55 | A theme plus a timer | "Eight minutes. Pray for your family, by name." |
| **L5 — Blank** | 56–60 | Empty page, timer, one Scripture at the top | 12–15 minutes |

Two escape hatches, always available and never framed as failure:

- **"Give me more help"** — drops the current day one scaffold level
- **"I've got this"** — skips ahead a level for the confident user

Track which level users actually sit at. If 60% are hitting "more help" by Day 30, your fade is too steep — that's your single most important product metric.

---

## 6. Anatomy of a day (worked examples)

### Day 3 — L1 scaffold

> **Teaching:** Gratitude is the easiest door into prayer, because it doesn't require you to be eloquent — only observant. You're not informing God of anything. You're training your own eyes.
>
> **Anchor:** 1 Thessalonians 5:18
>
> **Morning prayer (read aloud, fill the blanks):**
> - "God, good morning. Thank you for ______."
> - "Thank you also for ______, which I usually don't notice."
> - "One person I'm glad exists is ______. Thank you for them."
> - "Help me see one more thing today. Amen."
>
> **Carry:** *Thank you.* Say it once, silently, every time you open a door today.
>
> **Evening:** What was the best 10 seconds of today?

### Day 34 — L3 scaffold

> **Teaching:** Jesus told a story about a widow who wore down a judge by refusing to go away, and the point wasn't that God is reluctant — it's that persistence is *for you*. It's how a request becomes something you actually mean.
>
> **Anchor:** Luke 18:1–8
>
> **Morning:**
> - Name the one request you've been afraid to keep asking for.
> - Ask for it. Out loud. In plain words.
> - Now ask again, as if it were the first time.
> - Add this request to your Prayer List and commit to praying it daily until Day 60.
>
> **Carry:** Ask again tonight.
>
> **Evening:** Did you ask? What did it feel like the second time?

---

## 7. The 60-day roadmap

Six phases of ten days. Each phase ends on a milestone day.

### Phase 1 · Days 1–10 — **Showing Up**
*Goal: remove the fear of starting. Prayer is speech, not performance.*

| Day | Title | Skill | Anchor |
|---|---|---|---|
| 1 | God, it's me | Saying the first sentence | Psalm 139:1–4 |
| 2 | You are already here | Awareness of presence | Psalm 46:10 |
| 3 | Three things | Simple gratitude | 1 Thess 5:18 |
| 4 | I don't know how to do this | Honesty about inability | Romans 8:26 |
| 5 | The prayer Jesus taught | The Lord's Prayer, whole | Matthew 6:9–13 |
| 6 | "Our Father" | Who you're talking to | Romans 8:15 |
| 7 | Tell him about your day | Narrating your life to God | Psalm 62:8 |
| 8 | Ask for one thing | Your first petition | Matthew 7:7 |
| 9 | Sorry | Your first confession | 1 John 1:9 |
| 10 | Amen — *milestone* | What "so be it" means; week review | Psalm 5:3 |

### Phase 2 · Days 11–20 — **Praise & Adoration**
*Goal: learn to talk about who God is, not only what you need. This is the hardest phase for beginners and the one that most changes how prayer feels.*

| Day | Title | Skill | Anchor |
|---|---|---|---|
| 11 | Who are you, God? | The names and character of God | Exodus 34:6–7 |
| 12 | Thanks vs. praise | Distinguishing gift from giver | Psalm 145:3 |
| 13 | Pray outdoors | Creation as a prompt | Psalm 19:1 |
| 14 | Praying a psalm | Using someone else's words | Psalm 103 |
| 15 | "Hallowed be your name" | Reverence | Matthew 6:9 |
| 16 | Sing it | Music, humming, prayer without articulation | Psalm 95:1–2 |
| 17 | "Your kingdom come" | Praying beyond yourself | Matthew 6:10 |
| 18 | Bigger than this | Praise in the middle of worry | Psalm 46:1–3 |
| 19 | Write your own psalm | Composition | Psalm 96:1 |
| 20 | Awe — *milestone* | Silence before God | Habakkuk 2:20 |

### Phase 3 · Days 21–30 — **Honesty, Confession & Lament**
*Goal: bring the parts you've been editing out. Scaffold drops to L3 here.*

| Day | Title | Skill | Anchor |
|---|---|---|---|
| 21 | Nothing hidden | Inviting examination | Psalm 139:23–24 |
| 22 | Name it | Specific vs. vague confession | Psalm 32:3–5 |
| 23 | Forgiven | Receiving, not just requesting | Psalm 103:12 |
| 24 | "As we forgive" | The clause with a condition | Matthew 6:12 |
| 25 | The person you can't forgive | Praying toward a real name | Colossians 3:13 |
| 26 | Angry with God | Lament as legitimate prayer | Psalm 13 |
| 27 | Why? | Unanswered prayer | Psalm 22:1–2 |
| 28 | The anxiety dump | Handing over what you're carrying | Philippians 4:6–7 |
| 29 | The thing you're ashamed of | The hardest prayer in the course | Psalm 51 |
| 30 | Halfway — *milestone* | Re-pray your Day 1 prayer and compare | Psalm 42:5 |

> **Day 30 is your emotional centrepiece.** Replay the user's Day 1 voice note or show their Day 1 journal entry side-by-side with today's. Nothing you can design will demonstrate progress more powerfully than that.

### Phase 4 · Days 31–40 — **Asking**
*Goal: petition without embarrassment. The Lord's Prayer finishes here.*

| Day | Title | Skill | Anchor |
|---|---|---|---|
| 31 | "Daily bread" | Asking for ordinary needs | Matthew 6:11 |
| 32 | What do you want? | Specificity in requests | Mark 10:46–52 |
| 33 | Ask boldly | Confidence in approach | Hebrews 4:16 |
| 34 | Ask again | Persistence | Luke 18:1–8 |
| 35 | "Your will be done" | Holding a request open-handed | Luke 22:42 |
| 36 | Pray for your work | Vocation | Colossians 3:23 |
| 37 | Pray about money | The subject people skip | Proverbs 30:8–9 |
| 38 | Pray for your body | Health, rest, limits | Psalm 139:14 |
| 39 | "Lead us not into temptation" | Praying about a recurring struggle | Matthew 6:13 |
| 40 | Forty days — *milestone* | Extended prayer session (20 min) | Matthew 4:1–2 |

### Phase 5 · Days 41–50 — **Intercession & Listening**
*Goal: prayer stops being about you. Scaffold moves to L4 — themes and timers.*

| Day | Title | Skill | Anchor |
|---|---|---|---|
| 41 | One name | Interceding for a single person | 1 Timothy 2:1 |
| 42 | Your household | Praying for family, specifically | Joshua 24:15 |
| 43 | Someone who hurt you | Praying for an enemy | Matthew 5:44 |
| 44 | Your city | Place-based prayer | Jeremiah 29:7 |
| 45 | The church | Praying for a community you belong to | Ephesians 4:1–6 |
| 46 | Praying Scripture over someone | Using a text as an intercession template | Ephesians 3:16–19 |
| 47 | Be still | Five minutes of silence | Psalm 46:10 |
| 48 | Listening | How to weigh what you think you hear | John 10:27 |
| 49 | Write it down | Journalling what came in the silence | Habakkuk 2:2 |
| 50 | Out loud, with someone — *milestone* | Pray aloud with one other person today | Matthew 18:20 |

> Day 50 is a genuine behaviour change, not an in-app task. It's also your best organic growth moment — see §9.

### Phase 6 · Days 51–60 — **A Life of Prayer**
*Goal: leave the app behind. Scaffold L5 — blank page.*

| Day | Title | Skill | Anchor |
|---|---|---|---|
| 51 | Blank page | Ten unstructured minutes | Psalm 63:1 |
| 52 | Without ceasing | Breath prayers | 1 Thess 5:16–18 |
| 53 | In the ordinary | Praying while commuting, cooking, walking | Deuteronomy 6:6–7 |
| 54 | Three pauses | Fixed-hour prayer, tried once | Daniel 6:10 |
| 55 | Fasting *(optional)* | Adding hunger to a request | Matthew 6:16–18 |
| 56 | Build your rule | The user writes their own daily template | Acts 2:42 |
| 57 | What next | Choosing an ongoing Scripture rhythm | Psalm 119:105 |
| 58 | When it's dry | Persevering with no felt response | Psalm 42:1–2 |
| 59 | Testimony | Reviewing the answered-prayer log | Psalm 66:16 |
| 60 | Sent — *milestone* | Closing prayer, recorded; Day 1 played back | Matthew 28:19–20 |

**Day 60 finale:** the app plays the user's Day 1 recording, then their Day 60 recording, back to back. Then it offers three continuation paths (see §10). Make this shareable as an *image card* of stats — never the audio.

---

## 8. Feature set

### Core
- **Today card** — the only thing on the home screen. One tap to start.
- **Journal mode** — prompt-by-prompt entry, autosave, rich enough to be a real journal
- **Voice mode** — record per-prompt or one continuous take; optional local transcription; **pray-along** sub-mode where the app speaks the scripted prayer and pauses for the user to fill blanks aloud
- **Roadmap view** — the six phases as a visible path, days as beads, so users can see the shape of what they've committed to
- **Prayer List** — requests with dates, tags (family / work / health / others), and an **Answered** button
- **Journal archive** — searchable, filterable by phase and by tag
- **Scripture panel** — the day's anchor plus surrounding verses, in the chosen translation
- **Lock screen + home widget** — today's *Carry* line

### Retention (detail in §9)
- Streaks with Grace Days
- Milestone unlocks at Days 7, 10, 20, 30, 40, 50, 60
- Weekly Looking Back recap
- Answered-prayer resurfacing
- Prayer partner (optional)
- Cohorts / group challenges

### Trust
- Biometric lock on the journal
- On-device encryption; content excluded from analytics and never used for model training
- Export everything as PDF or plain text
- Delete-everything button that actually deletes
- Voice notes stored locally by default, with explicit opt-in to sync

### Deliberately NOT built
- No public feed of prayers
- No leaderboards, no friend rankings, no "prayer score"
- No AI writing prayers *for* the user (the whole point is that they learn to)
- No AI evaluating what the user prayed
- No streak-loss notifications

---

## 9. Retention mechanics

**Streaks, done humanely.**
- The unit is a *day*, and a day counts if the user completes **either** session. Both sessions earn a filled-in day; one earns a half-filled day. Never punish the person who only manages mornings.
- **Grace Days:** two per calendar month, applied automatically and silently. The user sees "Grace applied 🕊" — no decision, no shame, no in-app-purchase to buy more (selling forgiveness is a bad look here for reasons that write their own headline).
- **Pause mode:** travel, illness, bereavement. Streak freezes, doesn't reset.
- **Coming back after a break:** "You're not behind. Day 12 is waiting." Offer a 90-second catch-up version of the missed day, or just skip it.

**Milestone unlocks** — each gives something real, not a badge:
| Day | Unlock |
|---|---|
| 7 | A printable/shareable prayer card of your favourite line so far |
| 10 | New ambient background for voice mode |
| 20 | Your first Looking Back recap, expanded |
| 30 | Day 1 vs Day 30 comparison + a new app icon |
| 40 | The extended-session timer and custom templates |
| 50 | "Pray with someone" invite link — gifts a free 7-day trial |
| 60 | Full archive PDF, a certificate-style stats card, and the Continue paths |

**Answered-prayer resurfacing — your strongest hook.** Thirty days after a request is logged: *"On 3 June you asked for help with your mum's surgery. Any news?"* → **Answered / Still waiting / Changed**. Marking answered adds it to a **Testimony** page. This produces genuine meaning rather than manufactured urgency, and it's the reason people will still be opening the app in year two.

**Weekly Looking Back** (Sunday morning): days completed, minutes prayed, who you prayed for most, what you thanked God for, a word cloud from your entries, and one line from your own journal resurfaced.

**Prayer partner** (optional pairing): you see each other's check marks and nothing else. Content is never shared. A partner can send a single tap: "praying for you today."

**Cohorts:** a church, small group, or friend group starts the 60 days on the same date, with a shared progress view. This is both your best retention mechanic *and* your cheapest acquisition channel — one small-group leader brings twelve users.

---

## 10. Notifications

Two per day, and treat every one as a small piece of copywriting. Tone: invitation, never accusation.

| When | Example copy |
|---|---|
| Morning | "Day 14. Someone else's words today — a psalm." |
| Morning (alt) | "Five minutes before the day starts." |
| Evening | "How was today?" |
| Evening (alt) | "One thing to hand over before sleep." |
| Missed a day | *(next morning only, once)* "Day 12 is still here whenever you are." |
| Answered-prayer check | "You asked about this a month ago. Any news?" |
| Never | ❌ "Don't lose your 14-day streak!" |

Vary the morning copy with the day's actual title — a notification that tells you what today is about gets opened; a generic one gets swiped.

---

## 11. Practical build notes

**Stack.** Reuse exactly what you've already got working on Carried: React Native + Expo, Supabase, EAS Build → TestFlight. This app is meaningfully *simpler* than Carried — no public feed, no moderation pipeline, no crisis interception, no user-to-user content. Content is 60 static day templates; the only real engineering is scheduling, audio, and encryption. Second app, half the difficulty.

- Notifications: `expo-notifications` with locally scheduled repeats, so reminders survive without a backend
- Audio: `expo-av` for record/playback; keep files on-device, sync only on explicit opt-in
- Content: ship the 60 days as bundled JSON so the app works fully offline, with over-the-air content updates via EAS Update
- Encryption: `expo-secure-store` for keys, encrypt journal rows at rest

**Bible licensing — do this before you write a line of verse text.** Modern translations are copyrighted and app usage needs permission. KJV and WEB are public domain and free. ESV offers an API with usage limits and a licence application. NIV requires permission from Biblica/Zondervan. NLT and CSB have their own permissions processes. Cheapest safe path: launch on WEB/KJV, cite references for everything else, and apply for ESV in parallel.

**Theological review.** Get two or three pastors or ministry leaders from the traditions you're targeting to read all 60 days before launch. Days 26–29 (lament, anger at God, shame), Day 48 (listening / discernment) and Day 55 (fasting) are where you'll get the most pushback and where getting it wrong does actual harm. Day 55 also needs a plain health caveat and an easy skip — fasting content can be dangerous for users with a history of disordered eating.

**Monetisation.** Days 1–7 free, no card. Then £4.99/month, £29.99/year, £59.99 lifetime — with an explicit "if you can't afford it, email us" link, which converts sceptics and costs you almost nothing. Church/group licences at a flat annual rate are likely your highest-margin line. Gift-a-challenge is a natural Christmas and Lent product.

**Launch timing.** Lent is 40 days, Advent is ~28, and January is the obvious resolution window — but a 60-day challenge started on **Ash Wednesday** overshoots Easter by three weeks, so consider shipping a 40-day Lent variant cut from the same content as a seasonal acquisition product.

**Name.** "Sixty" is clean and available-sounding but says nothing about prayer. "Upper Room" and "Daily Bread" are both already occupied by large existing ministries — avoid. Consider **Kneel**, **Aloud**, **First Words**, or **Sixty Days**. Run the same App Store lane check you did for Carried before committing.

---

## 12. What to decide next

1. **Voice or journal first?** Building both well doubles v1 scope. Voice is the sharper differentiator and the harder engineering; journal is faster to ship and easier to test. Pick one for TestFlight.
2. **How steep is the fade?** Your L1→L5 curve is the entire pedagogical claim. Test it with ten real beginners before writing all 60 days in final form.
3. **Cohorts in v1 or v2?** They're your growth engine, but they add auth, groups, and invites — everything that made Carried hard.
4. **Who reviews the content?** Line up the theological readers now; it's the longest-lead item on the list.
