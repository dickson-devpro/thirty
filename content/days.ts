/**
 * The 30 days — v2, rewritten from the content research brief.
 *
 * Key changes from v1:
 *  - Week one is now mechanics and permission, not gratitude.
 *    (Research: the blocker is more often "am I allowed" than "what do I say".)
 *  - New days: shame (3), distraction (4), how to finish (5),
 *    one-sidedness (12), unanswered prayer (24), praying out loud (27).
 *  - Every prompt names a concrete action, not a theme.
 *
 * Rules for this file:
 *  - scriptureText is static World English Bible (public domain) text,
 *    fetched once from bible-api.com for the matching scriptureRef —
 *    never fetched at runtime, and never shown without its reference.
 *  - exampleAnswer on days 1-8 only. Keep them unpolished and mundane.
 *  - Never "just", "simply", "all you have to do".
 *  - Never promise a feeling.
 */

import type { ContentDay } from "./index";

export const days: ContentDay[] = [
  // ---------------------------------------------------------------
  // Block 1 · Starting (1-6) · Level 1
  // Mechanics and permission. Nothing here asks for vulnerability.
  // ---------------------------------------------------------------
  {
    day: 1,
    title: "The first sentence",
    blockId: "starting",
    level: 1,
    idea: "Prayer is talking to God. That's the whole definition. You don't need the right words, a certain voice, or a good week behind you. One honest sentence is a prayer.",
    scriptureRef: "Psalm 62:8",
    scriptureText:
      "Trust in him at all times, you people. Pour out your heart before him. God is a refuge for us. Selah.",
    morning: {
      question: "Say one true sentence about where you are right now. Out loud.",
      helper: "Start with \"God,\" if it helps. Then say the true thing.",
    },
    evening: {
      question: "What was today actually like?",
      helper: "Not how it should have been. What it was.",
    },
    carry: "One sentence is a prayer.",
    exampleAnswer: "God, I'm tired and I've got a day I don't want.",
  },
  {
    day: 2,
    title: "If this feels strange",
    blockId: "starting",
    level: 1,
    idea: "Almost everyone feels self-conscious in the first week — like they're talking to the ceiling. That feeling isn't a verdict on whether it's working. It's what new things feel like.",
    scriptureRef: "Romans 8:26",
    scriptureText:
      "In the same way, the Spirit also helps our weaknesses, for we don't know how to pray as we ought. But the Spirit himself makes intercession for us with groanings which can't be uttered.",
    morning: {
      question: "Say what feels awkward about this. That's the prayer today.",
      helper: "Embarrassed, doubtful, bored, angry — name the real one.",
    },
    evening: {
      question: "Easier or harder than yesterday?",
    },
    carry: "New, not wrong.",
    exampleAnswer: "This feels like talking to myself and I feel stupid doing it.",
  },
  {
    day: 3,
    title: "Not too far gone",
    blockId: "starting",
    level: 1,
    idea: "Most people who stop praying stop because they feel unworthy to speak, not because they stopped believing. Coming back was never the part that was off the table.",
    scriptureRef: "Luke 15:20",
    scriptureText:
      "He arose, and came to his father. But while he was still far off, his father saw him, and was moved with compassion, and ran, and fell on his neck, and kissed him.",
    morning: {
      question:
        "What makes you feel like you shouldn't be doing this? Say that first, before anything else.",
      helper: "You don't have to fix it. Name it.",
    },
    evening: {
      question: "Did saying it out loud change anything?",
    },
    carry: "Come as you are. Nobody comes any other way.",
    exampleAnswer:
      "I haven't prayed in four years and I don't think I get to walk back in like nothing happened.",
  },
  {
    day: 4,
    title: "When your mind wanders",
    blockId: "starting",
    level: 1,
    idea: "Everyone's mind wanders. The skill isn't concentrating harder — it's noticing where it went, and praying about that instead.",
    scriptureRef: "Psalm 139:2",
    scriptureText: "You know my sitting down and my rising up. You perceive my thoughts from afar.",
    morning: {
      question:
        "Start talking to him about anything. When your mind drifts, notice where it went — then pray about that.",
      helper: "Tap Distracted? for anything you need to deal with later.",
    },
    evening: {
      question: "Where did your mind keep going today?",
    },
    carry: "The distraction is the prayer.",
    exampleAnswer:
      "I kept thinking about the dentist bill, so I ended up praying about money.",
  },
  {
    day: 5,
    title: "How to finish",
    blockId: "starting",
    level: 1,
    idea: "Amen means \"let it be so\". There's no closing formula, and you don't have to cover everything before you stop.",
    scriptureRef: "2 Corinthians 1:20",
    scriptureText:
      "For however many are the promises of God, in him is the \"Yes.\" Therefore also through him is the \"Amen\", to the glory of God through us.",
    morning: {
      question: "Say one thing, then stop and say amen. Deliberately short.",
      helper: "A thirty-second prayer is a prayer.",
    },
    evening: {
      question: "Did stopping early feel wrong? Why?",
    },
    carry: "Let it be so.",
    exampleAnswer: "God, be with my mum today. Amen. That was the whole thing.",
  },
  {
    day: 6,
    title: "The shape Jesus gave",
    blockId: "starting",
    level: 1,
    idea: "When his friends asked how to pray, Jesus gave them a shape rather than a script — who God is, what we need, what we've done, what we're facing.",
    scriptureRef: "Matthew 6:9-13",
    scriptureText:
      "Pray like this: 'Our Father in heaven, may your name be kept holy. Let your Kingdom come. Let your will be done, as in heaven, so on earth. Give us today our daily bread. Forgive us our debts, as we also forgive our debtors. Bring us not into temptation, but deliver us from the evil one. For yours is the Kingdom, the power, and the glory forever. Amen.'",
    morning: {
      question: "Read it slowly. Which line is hardest to actually mean? Say why.",
      helper: "Hardest, not least familiar. Rarely the same line.",
    },
    evening: {
      question: "Which line did today test?",
    },
    carry: "A shape, not a script.",
    exampleAnswer:
      "\"Forgive us as we forgive others\" — because there's someone I haven't.",
  },

  // ---------------------------------------------------------------
  // Block 2 · Talking (7-12) · Level 1 → 2
  // ---------------------------------------------------------------
  {
    day: 7,
    title: "Walk him through it",
    blockId: "talking",
    level: 1,
    idea: "You don't need a topic. Narrating your day is prayer, and it's how most of it actually gets done.",
    scriptureRef: "Psalm 62:8",
    scriptureText:
      "Trust in him at all times, you people. Pour out your heart before him. God is a refuge for us. Selah.",
    morning: {
      question: "Talk him through your next few hours. Ask for one thing in each part.",
      helper: "Morning, middle, evening is enough structure.",
    },
    evening: {
      question: "Which part went differently than you asked?",
    },
    carry: "One part at a time.",
    exampleAnswer:
      "Morning: don't let me snap at anyone. Afternoon: help this call go well. Evening: help me stop working.",
  },
  {
    day: 8,
    title: "Three things",
    blockId: "talking",
    level: 1,
    idea: "Gratitude is the easiest door in, because it needs noticing rather than eloquence.",
    scriptureRef: "1 Thessalonians 5:18",
    scriptureText: "In everything give thanks, for this is the will of God in Christ Jesus toward you.",
    morning: {
      question: "Three things from the last day. Say them slowly, one at a time.",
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
    day: 9,
    title: "What you stopped seeing",
    blockId: "talking",
    level: 2,
    idea: "You stop noticing what never goes away. Naming it is how you get your eyes back.",
    scriptureRef: "James 1:17",
    scriptureText:
      "Every good gift and every perfect gift is from above, coming down from the Father of lights, with whom can be no variation, nor turning shadow.",
    morning: {
      question: "What have you stopped noticing because you've always had it?",
      helper: "Running water. A parent. Being able to read this.",
    },
    evening: {
      question: "Who gave it to you?",
    },
    carry: "Notice one more.",
  },
  {
    day: 10,
    title: "Who he is",
    blockId: "talking",
    level: 2,
    idea: "Thanking him is about what he's done. Praise is about who he is. Most people have done the first for years and never tried the second.",
    scriptureRef: "Psalm 145:3",
    scriptureText: "Great is Yahweh, and greatly to be praised! His greatness is unsearchable.",
    morning: {
      question:
        "Say one thing that's true about God — not something he's done for you. Notice whether that's harder.",
    },
    evening: {
      question: "Which came more easily, and why do you think that is?",
    },
    carry: "Who, not only what.",
  },
  {
    day: 11,
    title: "Someone you're glad about",
    blockId: "talking",
    level: 2,
    idea: "General thanks is forgettable. A name isn't.",
    scriptureRef: "Philippians 1:3",
    scriptureText: "I thank my God whenever I remember you,",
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
    day: 12,
    title: "When it feels like nobody's listening",
    blockId: "talking",
    level: 2,
    idea: "Praying into silence is one of the most common experiences there is, and it isn't evidence of anything. Saying the doubt out loud beats quitting quietly.",
    scriptureRef: "Psalm 22:1-2",
    scriptureText:
      "My God, my God, why have you forsaken me? Why are you so far from helping me, and from the words of my groaning? My God, I cry in the daytime, but you don't answer; in the night season, and am not silent.",
    morning: {
      question:
        "Tell him it feels one-sided. Say it plainly — then keep going anyway.",
      helper: "Complaining to him is still talking to him.",
    },
    evening: {
      question: "Did anything reach you today?",
    },
    carry: "Say it, and keep going.",
  },

  // ---------------------------------------------------------------
  // Block 3 · The hard things (13-18) · Level 2 → 3
  // ---------------------------------------------------------------
  {
    day: 13,
    title: "The thing you're not saying",
    blockId: "hard-things",
    level: 2,
    idea: "Editing yourself before you speak is the main reason prayer starts to feel fake. None of it will be news to him.",
    scriptureRef: "Psalm 139:1-4",
    scriptureText:
      "Yahweh, you have searched me, and you know me. You know my sitting down and my rising up. You perceive my thoughts from afar. You search out my path and my lying down, and are acquainted with all my ways. For there is not a word on my tongue, but, behold, Yahweh, you know it altogether.",
    morning: {
      question: "What's on your mind that you'd rather not say out loud? Say it.",
      helper: "One sentence. No explaining, no justifying.",
    },
    evening: {
      question: "What did you leave out this morning?",
    },
    carry: "Nothing new to him.",
  },
  {
    day: 14,
    title: "Say the actual thing",
    blockId: "hard-things",
    level: 2,
    idea: "\"Sorry for my attitude\" costs nothing. The real sentence costs something, which is the point.",
    scriptureRef: "Psalm 32:3-5",
    scriptureText:
      "When I kept silence, my bones wasted away through my groaning all day long. For day and night your hand was heavy on me. My strength was sapped in the heat of summer. Selah. I acknowledged my sin to you. I didn't hide my iniquity. I said, I will confess my transgressions to Yahweh, and you forgave the iniquity of my sin. Selah.",
    morning: {
      question: "Confess one thing exactly. What did you do, and to whom?",
    },
    evening: {
      question: "What made staying vague tempting?",
    },
    carry: "Exactly, not generally.",
  },
  {
    day: 15,
    title: "Take the forgiveness",
    blockId: "hard-things",
    level: 2,
    idea: "Asking is half of it. Receiving is the half most people skip — which is why the same thing gets confessed for years.",
    scriptureRef: "Psalm 103:12",
    scriptureText: "As far as the east is from the west, so far has he removed our transgressions from us.",
    morning: {
      question:
        "What do you find hardest to believe you're forgiven for? Say it, then say out loud that it's dealt with.",
    },
    evening: {
      question: "Did anything shift?",
    },
    carry: "Already dealt with.",
  },
  {
    day: 16,
    title: "The name you won't say",
    blockId: "hard-things",
    level: 2,
    idea: "Forgiving someone isn't saying it didn't matter, and it doesn't happen in one morning. Today you only have to say the name.",
    scriptureRef: "Colossians 3:13",
    scriptureText:
      "bearing with one another, and forgiving each other, if any man has a complaint against any; even as Christ forgave you, so you also do.",
    morning: {
      question:
        "Who don't you want to forgive? Say their name to him, and stop there.",
      helper: "You are not being asked to forgive them today.",
    },
    evening: {
      question: "How did saying the name feel?",
    },
    carry: "Only the name.",
  },
  {
    day: 17,
    title: "Angry with him",
    blockId: "hard-things",
    level: 2,
    idea: "Anger at God runs right through the Bible, and it's treated as faith rather than rebellion. Saying it is safer than going quiet.",
    scriptureRef: "Psalm 13",
    scriptureText:
      "How long, Yahweh? Will you forget me forever? How long will you hide your face from me? How long shall I take counsel in my soul, having sorrow in my heart every day? How long shall my enemy triumph over me? Behold, and answer me, Yahweh, my God. Give light to my eyes, lest I sleep in death; Lest my enemy say, \"I have prevailed against him\"; Lest my adversaries rejoice when I fall. But I trust in your loving kindness. My heart rejoices in your salvation. I will sing to Yahweh, because he has been good to me.",
    morning: {
      question: "What do you blame him for? Say it directly, then read Psalm 13.",
    },
    evening: {
      question: "Did being honest break anything?",
    },
    carry: "How long?",
  },
  {
    day: 18,
    title: "The weight",
    blockId: "hard-things",
    level: 3,
    idea: "Anxiety shrinks when it becomes specific. A list turns into a prayer the moment you read it back as requests.",
    scriptureRef: "Philippians 4:6-7",
    scriptureText:
      "In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God. And the peace of God, which surpasses all understanding, will guard your hearts and your thoughts in Christ Jesus.",
    morning: {
      question:
        "List everything you're anxious about. Read it back, one line at a time, as a request.",
      durationSeconds: 300,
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
    title: "Ask for something small",
    blockId: "asking",
    level: 3,
    idea: "Jesus put ordinary provision in the middle of the model prayer. Small practical asks are not beneath it.",
    scriptureRef: "Matthew 6:11",
    scriptureText: "Give us today our daily bread.",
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
    title: "What do you actually want?",
    blockId: "asking",
    level: 3,
    idea: "Jesus asked a blind man what he wanted, which he obviously already knew. Being made to say it plainly is part of the point.",
    scriptureRef: "Mark 10:46-52",
    scriptureText:
      "They came to Jericho. As he went out from Jericho, with his disciples and a great multitude, the son of Timaeus, Bartimaeus, a blind beggar, was sitting by the road. When he heard that it was Jesus the Nazarene, he began to cry out, and say, \"Jesus, you son of David, have mercy on me!\" Many rebuked him, that he should be quiet, but he cried out much more, \"You son of David, have mercy on me!\" Jesus stood still, and said, \"Call him.\" They called the blind man, saying to him, \"Cheer up! Get up. He is calling you!\" He, casting away his cloak, sprang up, and came to Jesus. Jesus asked him, \"What do you want me to do for you?\" The blind man said to him, \"Rabboni, that I may see again.\" Jesus said to him, \"Go your way. Your faith has made you well.\" Immediately he received his sight, and followed Jesus on the way.",
    morning: {
      question:
        "If he asked what you want him to do for you, what's your answer? One sentence, exact.",
      helper: "Exact means something another person could act on.",
      durationSeconds: 300,
    },
    evening: {
      question: "Was your answer honest, or polite?",
    },
    carry: "What do you want?",
  },
  {
    day: 21,
    title: "The one you think you can't ask",
    blockId: "asking",
    level: 3,
    idea: "Most people quietly filter their requests down to what feels reasonable, then wonder why prayer feels small.",
    scriptureRef: "Hebrews 4:16",
    scriptureText:
      "Let us therefore draw near with boldness to the throne of grace, that we may receive mercy, and may find grace for help in time of need.",
    morning: {
      question: "What's the request you think is too big, or too selfish? Ask anyway.",
      durationSeconds: 300,
    },
    evening: {
      question: "Why did it feel off-limits?",
    },
    carry: "Ask anyway.",
  },
  {
    day: 22,
    title: "Ask again",
    blockId: "asking",
    level: 3,
    idea: "Persistence isn't wearing him down. It's how a request stops being a passing thought and becomes something you mean.",
    scriptureRef: "Luke 18:1-8",
    scriptureText:
      "He also spoke a parable to them that they must always pray, and not give up, saying, \"There was a judge in a certain city who didn't fear God, and didn't respect man. A widow was in that city, and she often came to him, saying, 'Defend me from my adversary!' He wouldn't for a while, but afterward he said to himself, 'Though I neither fear God, nor respect man, yet because this widow bothers me, I will defend her, or else she will wear me out by her continual coming.'\" The Lord said, \"Listen to what the unrighteous judge says. Won't God avenge his chosen ones, who are crying out to him day and night, and yet he exercises patience with them? I tell you that he will avenge them quickly. Nevertheless, when the Son of Man comes, will he find faith on the earth?\"",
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
    idea: "Wanting something badly and holding it loosely aren't opposites. Jesus did both in one sentence in Gethsemane.",
    scriptureRef: "Luke 22:42",
    scriptureText:
      "saying, \"Father, if you are willing, remove this cup from me. Nevertheless, not my will, but yours, be done.\"",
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
    title: "The one that hasn't come",
    blockId: "asking",
    level: 3,
    idea: "Waiting is where most people quietly stop. Saying the disappointment out loud is what keeps you in the room.",
    scriptureRef: "Habakkuk 1:2",
    scriptureText:
      "Yahweh, how long will I cry, and you will not hear? I cry out to you \"Violence!\" and will you not save?",
    morning: {
      question:
        "What have you asked for that hasn't come? Tell him what that's done to you — then ask again.",
      durationSeconds: 420,
    },
    evening: {
      question: "Are you still asking?",
    },
    carry: "Still asking.",
  },

  // ---------------------------------------------------------------
  // Block 5 · Out loud and onward (25-30) · Level 4
  // ---------------------------------------------------------------
  {
    day: 25,
    title: "Pray for one person",
    blockId: "outward",
    level: 4,
    idea: "Praying about someone's situation is easy. Praying for the person underneath the situation is a different thing.",
    scriptureRef: "1 Timothy 2:1",
    scriptureText:
      "I exhort therefore, first of all, that petitions, prayers, intercessions, and givings of thanks, be made for all men:",
    morning: {
      question: "Pick one person. Five minutes — pray for them, not their circumstances.",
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
    idea: "You aren't asked to feel warmly. You're asked to ask for something good on their behalf.",
    scriptureRef: "Matthew 5:44",
    scriptureText:
      "But I tell you, love your enemies, bless those who curse you, do good to those who hate you, and pray for those who mistreat you and persecute you,",
    morning: {
      question: "Ask for one good thing for them. You don't have to mean it warmly.",
      durationSeconds: 300,
    },
    evening: {
      question: "How did that sit?",
    },
    carry: "One good thing.",
  },
  {
    day: 27,
    title: "Out loud, with someone",
    blockId: "outward",
    level: 4,
    idea: "Praying in front of other people is the fear almost nobody admits to. Nobody is grading the words. Short and plain is the correct length.",
    scriptureRef: "Matthew 18:20",
    scriptureText: "For where two or three are gathered together in my name, there I am in the middle of them.",
    morning: {
      question: "Pray out loud with one person today. Two sentences is enough.",
      helper: "Say what you'd say on your own. That's all it is.",
    },
    evening: {
      question: "How did it go?",
    },
    carry: "Two sentences is enough.",
  },
  {
    day: 28,
    title: "Be still",
    blockId: "outward",
    level: 4,
    idea: "Silence is prayer. Not the pause between prayers — the thing itself.",
    scriptureRef: "Psalm 46:10",
    scriptureText:
      "\"Be still, and know that I am God. I will be exalted among the nations. I will be exalted in the earth.\"",
    morning: {
      question: "Five minutes. No words. Stay.",
      silenceSeconds: 300,
    },
    evening: {
      question: "What did the silence feel like?",
    },
    carry: "Be still.",
  },
  {
    day: 29,
    title: "Your own words",
    blockId: "outward",
    level: 4,
    idea: "This is the exam. No question from us.",
    scriptureRef: "Psalm 63:1",
    scriptureText:
      "God, you are my God. I will earnestly seek you. My soul thirsts for you. My flesh longs for you, in a dry and weary land, where there is no water.",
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
    idea: "A rule is a shape you pick in advance so you don't have to decide every morning. Yours starts tomorrow.",
    scriptureRef: "Acts 2:42",
    scriptureText:
      "They continued steadfastly in the apostles' teaching and fellowship, in the breaking of bread, and prayer.",
    morning: {
      question:
        "Build the shape you'll use from tomorrow: three to five movements, and how long each takes. Then pray it.",
      helper: "This becomes your daily template. Change it whenever you want.",
      durationSeconds: 600,
    },
    evening: {
      question: "Listen back to Day 1.",
    },
    carry: "Tomorrow, again.",
  },
];
