/**
 * Evergreen mode content — used from Day 31 onward.
 *
 * Morning: one question from the bank, rotated. Never repeats within 90 days.
 * Evening: the same fixed five movements, every night. Repetition is the point.
 *
 * Same rules as days.ts — references only, never verse text, never prayer wording.
 */

export type QuestionTag =
  | "gratitude"
  | "praise"
  | "honesty"
  | "confession"
  | "asking"
  | "others"
  | "listening"
  | "trust"
  | "ordinary";

export interface BankQuestion {
  id: string;
  tag: QuestionTag;
  question: string;
  helper?: string;
}

/** The fixed evening rhythm. Identical every night. */
export const eveningPattern = [
  {
    id: "pause",
    title: "Pause",
    line: "Thirty seconds. Nothing to say yet.",
    silenceSeconds: 30,
  },
  {
    id: "thank",
    title: "Thank",
    line: "One good thing from today.",
  },
  {
    id: "review",
    title: "Look back",
    line: "Where was he in it?",
  },
  {
    id: "release",
    title: "Release",
    line: "One thing to hand over before you sleep.",
  },
  {
    id: "rest",
    title: "Rest",
    line: "That's enough for today.",
  },
];

export const questionBank: BankQuestion[] = [
  // gratitude
  { id: "g1", tag: "gratitude", question: "What went right today that could easily have gone wrong?" },
  { id: "g2", tag: "gratitude", question: "Who made your day easier without being asked?" },
  { id: "g3", tag: "gratitude", question: "What do you have now that you once prayed for?" },
  { id: "g4", tag: "gratitude", question: "What's the smallest good thing you noticed this week?" },
  { id: "g5", tag: "gratitude", question: "What are you glad is over?" },
  { id: "g6", tag: "gratitude", question: "Name something ordinary you'd miss if it stopped." },
  { id: "g7", tag: "gratitude", question: "What did your body let you do today?" },

  // praise
  { id: "p1", tag: "praise", question: "What's true about God that you needed to be true this week?" },
  { id: "p2", tag: "praise", question: "Describe him to someone who has never heard of him." },
  { id: "p3", tag: "praise", question: "What has he been to you lately — not done for you, been?" },
  { id: "p4", tag: "praise", question: "What's the largest thing you've thought about today?" },
  { id: "p5", tag: "praise", question: "Which of his names fits your situation right now?" },
  { id: "p6", tag: "praise", question: "What would you thank him for if nothing changed at all?" },

  // honesty
  { id: "h1", tag: "honesty", question: "What are you pretending not to be worried about?" },
  { id: "h2", tag: "honesty", question: "What have you not said out loud to anyone this week?" },
  { id: "h3", tag: "honesty", question: "What are you tired of?" },
  { id: "h4", tag: "honesty", question: "Where are you faking it?" },
  { id: "h5", tag: "honesty", question: "What do you want that you'd be embarrassed to admit?" },
  { id: "h6", tag: "honesty", question: "What's the thought you keep pushing back down?" },
  { id: "h7", tag: "honesty", question: "If you were completely honest right now, what would you say first?" },

  // confession
  { id: "c1", tag: "confession", question: "Who do you owe an apology to?" },
  { id: "c2", tag: "confession", question: "What did you do this week that you'd rather he hadn't seen?" },
  { id: "c3", tag: "confession", question: "Where were you unkind and called it something else?" },
  { id: "c4", tag: "confession", question: "What have you been justifying?" },
  { id: "c5", tag: "confession", question: "What's the habit you keep confessing? Say it again anyway." },
  { id: "c6", tag: "confession", question: "Who have you written off?" },

  // asking
  { id: "a1", tag: "asking", question: "What do you need this week — practically?" },
  { id: "a2", tag: "asking", question: "If he asked what you wanted, what would you say today?" },
  { id: "a3", tag: "asking", question: "What decision are you carrying?" },
  { id: "a4", tag: "asking", question: "What are you afraid to ask for twice?" },
  { id: "a5", tag: "asking", question: "What would you ask for if you thought it was allowed?" },
  { id: "a6", tag: "asking", question: "What do you need to get through the next four hours?" },
  { id: "a7", tag: "asking", question: "What's the request you've stopped bothering to make?" },

  // others
  { id: "o1", tag: "others", question: "Who came to mind today for no reason? Pray for them." },
  { id: "o2", tag: "others", question: "Who is having a worse week than you?" },
  { id: "o3", tag: "others", question: "Who needs something you can't give them?" },
  { id: "o4", tag: "others", question: "Pray for someone by name — for them, not their situation." },
  { id: "o5", tag: "others", question: "Who did you find hard to be around this week?" },
  { id: "o6", tag: "others", question: "Ask for one good thing for someone who has hurt you." },
  { id: "o7", tag: "others", question: "Who in your house needs praying for tonight?" },
  { id: "o8", tag: "others", question: "Who have you stopped praying for?" },

  // listening
  { id: "l1", tag: "listening", question: "Ask one question. Then wait.", helper: "Don't fill the silence.", },
  { id: "l2", tag: "listening", question: "Sit for five minutes without asking for anything." },
  { id: "l3", tag: "listening", question: "What do you already know he'd say about this?" },
  { id: "l4", tag: "listening", question: "What have you been avoiding hearing?" },
  { id: "l5", tag: "listening", question: "Read one psalm slowly. Which line stayed?" },
  { id: "l6", tag: "listening", question: "What keeps coming back? Test it against his character." },

  // trust
  { id: "t1", tag: "trust", question: "What are you holding too tightly?" },
  { id: "t2", tag: "trust", question: "What would it look like to stop managing this?" },
  { id: "t3", tag: "trust", question: "What have you asked for that hasn't come? Say how that feels." },
  { id: "t4", tag: "trust", question: "Where do you need patience you don't have?" },
  { id: "t5", tag: "trust", question: "What are you afraid the answer will be?" },
  { id: "t6", tag: "trust", question: "Ask for what you want. Then say what you'll do if it's no." },
  { id: "t7", tag: "trust", question: "What's still unresolved from a year ago?" },

  // ordinary
  { id: "r1", tag: "ordinary", question: "Walk him through your next few hours." },
  { id: "r2", tag: "ordinary", question: "What's the first hard thing you'll face today?" },
  { id: "r3", tag: "ordinary", question: "What do you want to be different about how you show up today?" },
  { id: "r4", tag: "ordinary", question: "What's on your mind before anything else?" },
  { id: "r5", tag: "ordinary", question: "Who will you see today? Pray for one of them now." },
  { id: "r6", tag: "ordinary", question: "What are you dreading this week?" },
  { id: "r7", tag: "ordinary", question: "What would make today count?" },
  { id: "r8", tag: "ordinary", question: "Nothing in particular. Just talk." },
];
