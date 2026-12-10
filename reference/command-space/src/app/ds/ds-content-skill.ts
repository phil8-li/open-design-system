// The content design skill, described where a person will look for it.
//
// The skill itself is `docs/content-design/maintainer-guide.md` — a file an
// agent loads, which means almost nobody on the design side ever opens it. This
// module is how it becomes visible on /ds/content without becoming a second
// copy of it.
//
// WHAT IS MIRRORED AND WHAT IS NOT
//
// The procedure steps below are the skill's own headings, and they are
// mirrored rather than described, because a summary of a procedure is a
// procedure. `npm run verify:content-design` reads SKILL.md back and fails if
// its step headings and this list disagree — the same trick `verifySkillTally`
// already plays on the mechanism split, and for the same reason: three surfaces
// stating one fact is fine as long as exactly one of them can be edited without
// the others noticing, and none of them can.
//
// Everything else here — when the skill fires, what it refuses to decide, how a
// person invokes it — is written for this page and has no counterpart in the
// skill, so there is nothing to drift against.

/**
 * The procedure steps, in order, exactly as SKILL.md heads them.
 *
 * `fromSkill` is a byte-copy of the file's own heading, compared by the gate —
 * named for what it is rather than for where it lands, because it is a
 * QUOTATION and not a label this page wrote. (That distinction is also why it
 * keeps SKILL.md's terminal periods, which a label of this page's own would
 * not take.) `gloss` is this page's own and is not compared, so it can say the
 * thing the heading leaves implicit.
 */
export const DS_CONTENT_SKILL_STEPS: { fromSkill: string; gloss: string }[] = [
  {
    fromSkill: "Set the PACE before writing.",
    gloss:
      "Purpose names what matters now; Anticipation names the next question or action; Context accounts for attention and situation; Empathy keeps the language plain, localizable and accessible. The audience is already known, so inspect before asking.",
  },
  {
    fromSkill:
      "What surface and slot is this, and is there already a string for it?",
    gloss:
      "Identify the component, the job of the slot and its constraints. Reuse before you invent. One name per concept, product-wide: a thing is a project or a workspace, not both.",
  },
  {
    fromSkill: "Draft the content system, not an isolated string.",
    gloss:
      "Read the whole screen or flow. The heading frames, the body adds context or value, and the action names what happens. Exploratory options vary by reason to care; an implementation gets one coherent recommendation.",
  },
  {
    fromSkill: "What volume does it earn? The default is quiet.",
    gloss:
      "Four of the five levers point quiet for nearly every string in a work tool used all day, mid-task. Loud is earned by a specific string (a first-run state, a genuine completion, teaching copy) and never granted to a whole surface.",
  },
  {
    fromSkill: "Who is speaking, and to whom?",
    gloss:
      "Second person for the reader's own things, and the actor named rather than the brand. Then the rule that only exists because this product ships agents: it never writes the person's line.",
  },
  {
    fromSkill: "Is every claim literally true?",
    gloss:
      "Use concrete facts. Do not presume intent, invent urgency, imply false consequences, label the experience easier or better, or make the product sound like it watches the person. Check the grammatical subject too.",
  },
  {
    fromSkill: "Run the checklist below.",
    gloss:
      "Every rule with the string written right beside the same string written wrong. This is the mechanical step, including the judgment calls no regex can make.",
  },
  {
    fromSkill: "Any number, date, time or lookback: import it.",
    gloss:
      "Not a preference. Four modules once answered how long ago is this and all four disagreed about the same instant, so hand-rolling one is banned and a test sweeps for it.",
  },
  {
    fromSkill: "Read it aloud, in sequence, and without the visual.",
    gloss:
      "Listen for repetition and missing words, read a full flow in order, then test labels alone. Stress long and short dynamic values, translation expansion and right-to-left reading before calling the copy done.",
  },
]

/**
 * How a person actually reaches the skill, in the three ways it gets reached.
 *
 * Written as a list because the interesting fact is that only one of the three
 * is a deliberate act — the other two happen whether or not anyone remembers
 * the skill exists, and that is the point of shipping it as a skill rather than
 * as a document.
 */
export const DS_CONTENT_SKILL_ENTRY: { how: string; detail: string }[] = [
  {
    how: "It fires on its own",
    detail:
      "The skill's description names the trigger: any string a person reads (a button, heading, tab, column header, placeholder, empty state, error, toast, tooltip, aria-label, or an agent's reply), plus any rendered count, date, clock time or lookback. An agent about to write one loads it without being asked.",
  },
  {
    how: "You ask for it by name",
    detail:
      "Worth doing when the copy is the whole task rather than a side effect of it: a rename that crosses surfaces, an empty state, an error flow, a confirmation pair.",
  },
  {
    how: "The gate sends you to it",
    detail:
      "A failure from verify:content-design prints the rule id, and the id is an anchor on this page. The gate catches the seven mechanical rules; the skill is what you read for the fourteen it cannot.",
  },
]

/**
 * What the skill refuses to decide, quoted from its own closing section.
 *
 * Kept here because a tool that names its own limit is used correctly far more
 * often than one that does not, and because the fourteen judgment rules are the
 * majority of the guideline — a reader who thinks the skill decides everything
 * will treat a green gate as a pass on the copy.
 */
export const DS_CONTENT_SKILL_LIMITS: string[] = [
  "Say what the control does; do not hedge it. Publish changes, not You may want to publish your changes.",
  "Give the moment one purpose and every content slot a different job. Repetition is not reinforcement when the words sit beside one another.",
  "State concrete facts. Do not predict another person's feelings, create urgency or label an experience easier or better on their behalf.",
  "When something breaks, name what happened and then the recovery, in one sentence. Never a dead end, never a blame.",
  "Sound like a competent colleague explaining something at your desk, not a brand, not a friend being chirpy. No clichés and no jargon.",
  "If a person is not worried, do not tell them not to worry.",
  "Celebrate the person's work, not the platform or the agent that did it.",
  "Prefer wording that survives translation and still makes sense when the visual context is gone.",
  "When two wordings both pass, take the shorter one, then the one that names the object. When you are still unsure, that is a question for the user, not a coin flip.",
]
