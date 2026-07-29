/**
 * The 30 days.
 *
 * This file is content, not code — it should read like a manuscript.
 * Editing a question here changes the app everywhere that question appears.
 *
 * Rules for this file:
 *  - Never put verse TEXT here. References only, until a translation is licensed.
 *  - `exampleAnswer` appears on days 1-8 only.
 *  - The app never supplies prayer wording. Only questions.
 */

import type { ContentDay } from "./index";

export const days: ContentDay[] = [
  // ---------------------------------------------------------------
  // Block 1 · Showing Up (1-6) · Level 1
  // ---------------------------------------------------------------
  {
    day: 1,
    title: "Say hello",
    blockId: "showing-up",
    level: 1,
    idea: "Prayer is speech before it is anything else. You already know how to talk — that is the whole qualification.",
    scriptureRef: "Psalm 139:1-4",
    morning: {
      question: "Say your name out loud, then one sentence about what today holds.",
      helper: "Out loud, even quietly. Hearing your own voice is half the lesson.",
    },
    evening: {
      question: "What was today actually like?",
      helper: "Not how it should have been. What it was.",
    },
    carry: "He already knows. Say it anyway.",
    exampleAnswer:
      "It's Sam. Today is going to be long — two meetings I'm dreading and I slept badly.",
  },
  {
    day: 2,
    title: "Already here",
    blockId: "showing-up",
    level: 1,
    idea: "You are not summoning God. Prayer starts from the assumption that he is already in the room.",
    scriptureRef: "Psalm 46:10",
    morning: {
      question: "When did you last feel something bigger than you? Describe it to him.",
      helper: "A view, a piece of music, holding a baby. Anything counts.",
    },
    evening: {
      question: "Where was God today — if he was?",
      helper: "It's fine if the answer is 'I don't know'. Say that.",
    },
    carry: "You are already here.",
    exampleAnswer:
      "Standing at the top of the hill last summer, when the whole valley was under fog and completely silent.",
  },
  {
    day: 3,
    title: "The unsaid thing",
    blockId: "showing-up",
    level: 1,
    idea: "Editing yourself before you speak is the main reason prayer starts to feel fake. Nothing you say will be news to him.",
    scriptureRef: "Psalm 62:8",
    morning: {
      question: "What's on your mind that you'd rather not say out loud? Say it.",
      helper: "One sentence. You don't have to explain or justify it.",
    },
    evening: {
      question: "What did you leave out this morning?",
    },
    carry: "Pour it out.",
    exampleAnswer: "I don't actually think this is going to work.",
  },
  {
    day: 4,
    title: "This feels weird",
    blockId: "showing-up",
    level: 1,
    idea: "Not knowing how to pray is a normal starting point — and it is allowed to be the subject of the prayer itself.",
    scriptureRef: "Romans 8:26",
    morning: {
      question: "What makes praying feel awkward for you? Tell him that, in your own words.",
      helper: "Embarrassment, doubt, boredom, anger. Name the real one.",
    },
    evening: {
      question: "Easier or harder than yesterday?",
    },
    carry: "Even this counts.",
    exampleAnswer:
      "I feel like I'm talking to the ceiling, and I feel stupid for feeling that.",
  },
  {
    day: 5,
    title: "The pattern",
    blockId: "showing-up",
    level: 1,
    idea: "When Jesus was asked how to pray, he gave a shape rather than a script: praise, provision, forgiveness, protection.",
    scriptureRef: "Matthew 6:9-13",
    morning: {
      question: "Read it slowly. Which line is hardest to actually mean? Say why.",
      helper: "Hardest, not least familiar. They're rarely the same line.",
    },
    evening: {
      question: "Which line did today test?",
    },
    carry: "Your kingdom come.",
    exampleAnswer:
      "'Forgive us as we forgive others' — because there's someone I haven't.",
  },
  {
    day: 6,
    title: "Your next twelve hours",
    blockId: "showing-up",
    level: 1,
    idea: "Prayer is not only for the big things. Handing over an ordinary day is how most of it actually gets done.",
    scriptureRef: "Proverbs 16:3",
    morning: {
      question: "Walk him through your day, hour by hour. Ask for one thing in each part.",
      helper: "Morning, middle, evening is enough structure.",
    },
    evening: {
      question: "Which hour went differently than you asked?",
    },
    carry: "One thing at a time.",
    exampleAnswer:
      "Morning: help me not snap at anyone before coffee. Afternoon: let the call go well. Evening: help me stop working.",
  },

  // ---------------------------------------------------------------
  // Block 2 · Gratitude & Praise (7-12) · Level 1 → 2
  // ---------------------------------------------------------------
  {
    day: 7,
    title: "Three things",
    blockId: "gratitude",
    level: 1,
    idea: "Gratitude is the easiest door into prayer because it needs observation, not eloquence.",
    scriptureRef: "1 Thessalonians 5:18",
    morning: {
      question: "Three things from the last 24 hours. Say them slowly, one at a time.",
      helper: "Slowly is the instruction. Rushing turns this into a list.",
    },
    evening: {
      question: "One more you missed.",
    },
    carry: "Thank you.",
    exampleAnswer:
      "The bus was on time. My sister rang. It stopped raining before I walked home.",
  },
  {
    day: 8,
    title: "Taken for granted",
    blockId: "gratitude",
    level: 1,
    idea: "You stop seeing what never goes away. Naming it is how you get your eyes back.",
    scriptureRef: "James 1:17",
    morning: {
      question: "What have you stopped noticing because you've always had it?",
      helper: "Running water. A parent. Being able to read this.",
    },
    evening: {
      question: "Who gave it to you?",
    },
    carry: "Notice one more.",
    exampleAnswer: "That I have never once worried about where I'd sleep.",
  },
  {
    day: 9,
    title: "Thanks and praise",
    blockId: "gratitude",
    level: 2,
    idea: "Thanks is about what he has done. Praise is about who he is. Most people can do the first and have never tried the second.",
    scriptureRef: "Psalm 145:3",
    morning: {
      question:
        "Thank him for something he did. Then praise him for something he is. Notice which is harder.",
    },
    evening: {
      question: "Which came more easily — and why do you think that is?",
    },
    carry: "Who, not just what.",
  },
  {
    day: 10,
    title: "Someone's name",
    blockId: "gratitude",
    level: 2,
    idea: "Gratitude gets stronger the more specific it is. General thanks is forgettable. A name isn't.",
    scriptureRef: "Philippians 1:3",
    morning: {
      question: "Name one person you're glad exists. Tell him why, in detail.",
      helper: "Detail means specifics — something they did, something they are.",
    },
    evening: {
      question: "Did you tell them too?",
    },
    carry: "One name, all day.",
  },
  {
    day: 11,
    title: "In the middle of it",
    blockId: "gratitude",
    level: 2,
    idea: "Thanksgiving is not pretending things are fine. It is finding what is true inside a situation that isn't.",
    scriptureRef: "Habakkuk 3:17-18",
    morning: {
      question:
        "What's going badly right now? Find one thing inside it you can honestly thank him for.",
      helper: "If you can't find one, say that instead. Forced gratitude isn't gratitude.",
    },
    evening: {
      question: "Was that honest, or forced?",
    },
    carry: "Even here.",
  },
  {
    day: 12,
    title: "Awe",
    blockId: "gratitude",
    level: 2,
    idea: "Praise usually needs a trigger, and scale is the easiest one — something large enough to make you go quiet.",
    scriptureRef: "Psalm 8:3-4",
    morning: {
      question:
        "What's the largest thing you've seen with your own eyes? Describe it to him — then sit in silence.",
      silenceSeconds: 120,
    },
    evening: {
      question: "Who is God, in one sentence?",
    },
    carry: "Bigger than this.",
  },

  // ---------------------------------------------------------------
  // Block 3 · Honesty & Confession (13-18) · Level 2
  // ---------------------------------------------------------------
  {
    day: 13,
    title: "Nothing hidden",
    blockId: "honesty",
    level: 2,
    idea: "Confession usually starts before you know what you're confessing. Asking, then waiting, is the skill.",
    scriptureRef: "Psalm 139:23-24",
    morning: {
      question:
        "Ask him to show you one thing you've been avoiding. Then wait before you write anything.",
      helper: "The waiting is the exercise. Don't fill it.",
      silenceSeconds: 60,
    },
    evening: {
      question: "Did anything come?",
    },
    carry: "Search me.",
  },
  {
    day: 14,
    title: "Name it exactly",
    blockId: "honesty",
    level: 2,
    idea: "Vague confession is a way of confessing nothing. 'My attitude' costs you nothing. The actual sentence you said costs something.",
    scriptureRef: "Psalm 32:3-5",
    morning: {
      question:
        "Confess one thing specifically. Not 'my attitude' — what did you do, and to whom?",
    },
    evening: {
      question: "What made staying vague tempting?",
    },
    carry: "Say the real thing.",
  },
  {
    day: 15,
    title: "Forgiven",
    blockId: "honesty",
    level: 2,
    idea: "Asking for forgiveness is half of it. Receiving it is the half most people skip.",
    scriptureRef: "Psalm 103:12",
    morning: {
      question:
        "What do you find hardest to believe you're forgiven for? Say it — then say out loud that it's covered.",
    },
    evening: {
      question: "Did anything shift?",
    },
    carry: "As far as the east is from the west.",
  },
  {
    day: 16,
    title: "The name you won't say",
    blockId: "honesty",
    level: 2,
    idea: "Forgiving someone is not the same as saying it didn't matter, and it doesn't happen in one morning. Today you only have to say the name.",
    scriptureRef: "Colossians 3:13",
    morning: {
      question:
        "Who don't you want to forgive? Say their name to God — and stop there. That's the whole exercise.",
      helper: "You are not being asked to forgive them today.",
    },
    evening: {
      question: "How did saying the name feel?",
    },
    carry: "Just the name.",
  },
  {
    day: 17,
    title: "Angry",
    blockId: "honesty",
    level: 2,
    idea: "Anger at God appears in the Bible far more often than polite prayer does. Saying it directly is treated as faith, not rebellion.",
    scriptureRef: "Psalm 13",
    morning: {
      question: "What do you blame him for? Say it directly — then read Psalm 13.",
    },
    evening: {
      question: "Did honesty break anything?",
    },
    carry: "How long?",
  },
  {
    day: 18,
    title: "The weight",
    blockId: "honesty",
    level: 2,
    idea: "Anxiety shrinks when it becomes specific. A list turns into a prayer the moment you read it back as requests.",
    scriptureRef: "Philippians 4:6-7",
    morning: {
      question:
        "List everything you're anxious about. Then read it back to him, one line at a time, as a request.",
    },
    evening: {
      question: "Which one is still heaviest?",
    },
    carry: "Hand it over again.",
  },

  // ---------------------------------------------------------------
  // Block 4 · Asking (19-24) · Level 3
  // ---------------------------------------------------------------
  {
    day: 19,
    title: "Daily bread",
    blockId: "asking",
    level: 3,
    idea: "Jesus put ordinary provision in the middle of the model prayer. Small, practical asks are not beneath it.",
    scriptureRef: "Matthew 6:11",
    morning: {
      question: "What do you need this week — literally, practically? Ask for it.",
      durationSeconds: 300,
    },
    evening: {
      question: "What arrived today?",
    },
    carry: "Today's bread, today.",
  },
  {
    day: 20,
    title: "What do you want?",
    blockId: "asking",
    level: 3,
    idea: "Jesus asked a blind man what he wanted, which he obviously already knew. Being made to say it plainly is part of the point.",
    scriptureRef: "Mark 10:46-52",
    morning: {
      question:
        "If he asked you 'what do you want me to do for you?' — what's your answer? Be exact.",
      helper: "Exact means one sentence someone else could act on.",
      durationSeconds: 300,
    },
    evening: {
      question: "Was your answer honest, or polite?",
    },
    carry: "What do you want?",
  },
  {
    day: 21,
    title: "Too big to ask",
    blockId: "asking",
    level: 3,
    idea: "Most people quietly filter their requests down to what feels reasonable, and then wonder why prayer feels small.",
    scriptureRef: "Hebrews 4:16",
    morning: {
      question: "What's the request you think is too big, or too selfish? Ask for it anyway.",
      durationSeconds: 300,
    },
    evening: {
      question: "Why did it feel off-limits?",
    },
    carry: "Ask anyway.",
  },
  {
    day: 22,
    title: "Again",
    blockId: "asking",
    level: 3,
    idea: "Persistence isn't wearing God down. It's how a request stops being a passing thought and becomes something you actually mean.",
    scriptureRef: "Luke 18:1-8",
    morning: {
      question:
        "Ask yesterday's request again, as if for the first time. Then add it to your prayer list.",
      durationSeconds: 300,
    },
    evening: {
      question: "Did repeating it change it?",
    },
    carry: "Again.",
  },
  {
    day: 23,
    title: "Open hands",
    blockId: "asking",
    level: 3,
    idea: "Wanting something badly and holding it loosely are not opposites. Jesus did both in the same sentence in Gethsemane.",
    scriptureRef: "Luke 22:42",
    morning: {
      question:
        "Ask for what you want. Then say out loud what you'll do if the answer is no.",
      durationSeconds: 420,
    },
    evening: {
      question: "Did you mean the second part?",
    },
    carry: "Not my will.",
  },
  {
    day: 24,
    title: "The recurring one",
    blockId: "asking",
    level: 3,
    idea: "The thing you keep returning to is worth naming out loud, plainly, without softening it into something more presentable.",
    scriptureRef: "Matthew 6:13",
    morning: {
      question:
        "What do you keep going back to that you wish you didn't? Ask for help with it by name.",
      durationSeconds: 420,
    },
    evening: {
      question: "How did today go with it?",
    },
    carry: "Lead me out.",
  },

  // ---------------------------------------------------------------
  // Block 5 · Others, Silence & Your Own Rhythm (25-30) · Level 4
  // ---------------------------------------------------------------
  {
    day: 25,
    title: "One name",
    blockId: "outward",
    level: 4,
    idea: "Praying for someone's situation is easy. Praying for the person underneath the situation is a different thing.",
    scriptureRef: "1 Timothy 2:1",
    morning: {
      question: "Pick one person. Five minutes — pray for them, not for their circumstances.",
      durationSeconds: 300,
    },
    evening: {
      question: "What did you learn about them?",
    },
    carry: "One person, all day.",
  },
  {
    day: 26,
    title: "The one who hurt you",
    blockId: "outward",
    level: 4,
    idea: "You are not asked to feel warmly. You are asked to ask for something good on their behalf.",
    scriptureRef: "Matthew 5:44",
    morning: {
      question: "Ask for one good thing for them. You don't have to mean it warmly — just say it.",
      durationSeconds: 300,
    },
    evening: {
      question: "How did that sit?",
    },
    carry: "One good thing.",
  },
  {
    day: 27,
    title: "Be still",
    blockId: "outward",
    level: 4,
    idea: "Silence is prayer. Not the pause between prayers — the thing itself.",
    scriptureRef: "Psalm 46:10",
    morning: {
      question: "Five minutes. No words. Just stay.",
      silenceSeconds: 300,
    },
    evening: {
      question: "What did the silence feel like?",
    },
    carry: "Be still.",
  },
  {
    day: 28,
    title: "Listening",
    blockId: "outward",
    level: 4,
    idea: "Whatever comes in the silence gets tested — against Scripture, against his character, against wise people who know you. That test is what keeps listening safe.",
    scriptureRef: "John 10:27",
    morning: {
      question:
        "Ask one question and wait. Write down whatever comes — then test it: does it match what you know of his character?",
      silenceSeconds: 300,
    },
    evening: {
      question: "What are you still holding?",
    },
    carry: "Test it.",
  },
  {
    day: 29,
    title: "Your own words",
    blockId: "outward",
    level: 4,
    idea: "This is the exam. No question from us.",
    scriptureRef: "Psalm 63:1",
    morning: {
      question: "Ten minutes. Pray.",
      durationSeconds: 600,
    },
    evening: {
      question: "What did you talk about, unprompted?",
    },
    carry: "Your own words.",
  },
  {
    day: 30,
    title: "Your rule",
    blockId: "outward",
    level: 4,
    idea: "A rule is a shape you choose in advance so you don't have to decide every morning. Yours starts tomorrow.",
    scriptureRef: "Acts 2:42",
    morning: {
      question:
        "Build the shape you'll use from tomorrow: three to five movements, and how long each takes. Then pray it.",
      helper: "This becomes your daily template. You can change it any time.",
      durationSeconds: 600,
    },
    evening: {
      question: "Listen back to Day 1.",
    },
    carry: "Tomorrow, again.",
  },
];
