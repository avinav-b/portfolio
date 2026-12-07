export const SOCIALS = {
  email: { label: "email", href: "mailto:avinavbhandari@gmail.com" },
  github: { label: "github", href: "https://github.com/avinav-b" },
  linkedin: { label: "linkedin", href: "https://www.linkedin.com/in/avinav-bhandari" },
  medium: { label: "medium", href: "https://medium.com/@avinavbhandari" },
};

export const RESUME_HREF = "/resume.pdf";

// Medium has no posts yet: its links (the home menu's "check out my writing" and the footer link) stay hidden.
// Set to true once there's something to read there.
export const SHOW_WRITING = false;

// Every role, date and number comes from the resume (resume.data.json beside the resume PDF).
export type Entry = {
  id: string;
  // what the floating droplets become while this project is on screen (projects page, wide screens)
  form?: import("./components/forms").Form;
  name: string;
  href?: string;
  role: string;
  // one short line under the role, for what the role line and dates can't say (what a company is, how a role works)
  note?: string;
  dates: string;
  points: string[];
  links?: { label: string; href: string }[];
  images?: { src: string; alt: string; width: number; height: number }[];
};

// Paid work, the main job first. (The site and the resume agree: resume.data.json beside the resume PDF.)
export const WORK: Entry[] = [
  {
    id: "bibliocommons",
    name: "bibliocommons",
    href: "https://bibliocommons.com",
    role: "software engineer, ai & full stack",
    note: "joined as a co-op; kept on full time after it ended.",
    dates: "may 2025 – now",
    points: [
      "built an internal ai search (rag, java) over 50,000+ company docs. 70% of the company uses it, and search time dropped 80%.",
      "got its retrieval accuracy to 95% with a test set from real support questions and agents that search again when they're missing context.",
      "built an ai on-call assistant that cut incident resolution time 50%+ and doubled who can take on-call.",
      "cut p95 latency up to 50% on a java api serving 20M+ users.",
    ],
  },
  {
    id: "rheely",
    name: "rheely",
    href: "https://rheely.com",
    role: "co-founder & lead engineer",
    note: "a media provenance startup: it proves news photos are real. built alongside my job at bibliocommons.",
    dates: "jan 2026 – now",
    points: [
      "i own all of the engineering. we went from pre-revenue to 2+ enterprise news customers.",
      "built the system that catches faked photos (emulators, replays, photos of a screen), then moved the screen check onto the phone: 1.8 s down to 0.35 s.",
      "wrote the technical spec that put rheely on the official [c2pa conformance list](https://spec.c2pa.org/conformance-explorer/).",
      "shipped the ios/android app in react native with native swift and kotlin modules, and the django backend from scratch.",
    ],
  },
  {
    id: "draftparty",
    name: "draft party",
    href: "https://www.draftparty.net",
    role: "frontend, then full-stack intern",
    dates: "jan – aug 2024",
    points: [
      "built a daily trivia game mode on cloudflare workers.",
      "built the account system end to end, from the typescript/node api to the vue/nuxt dashboard.",
      "my new leaderboard page helped win several corporate customers.",
    ],
  },
];

// Volunteer and student teams: alongside the work, not jobs.
export const TEAMS: Entry[] = [
  {
    id: "mechamayhem",
    name: "mecha mayhem",
    href: "https://www.mechamayhem.ca",
    role: "lead organizer, event software & livestream (volunteer)",
    note: "a yearly tournament run entirely by volunteers. seasonal: the work picks up each year around february.",
    dates: "since feb 2022",
    points: [
      "lead a 6-person team on the app 400+ competitors use every year.",
      "build the event software 100+ staff use to run canada's largest robotics tournament.",
      "built the livestream graphics 5,000+ viewers watch, and tm-switcher, which other vex tournaments now use too.",
    ],
  },
  {
    id: "rocketry",
    name: "utat rocketry",
    href: "https://www.utat.ca/rocketry",
    role: "avionics software (student design team)",
    dates: "sep 2022 – may 2024",
    points: [
      "3rd (2023) and 2nd (2024) at launch canada, out of 30+ teams.",
      "wrote the c/c++ on a raspberry pi that ran the fuelling system. it fuelled the rocket on launch day.",
      "built python tools to track the rocket's gps live from the ground.",
    ],
  },
];

export const SCHOOL: Entry = {
  id: "uoft",
  name: "university of toronto",
  role: "b.a.sc. computer engineering, minor in ai engineering",
  dates: "graduating may 2027",
  points: [
    "gpa 3.7/4.0.",
    "data structures & algorithms, operating systems, computer systems programming, deep learning, computer organization, digital systems, computer graphics, probability.",
  ],
};

export const PROJECTS: Entry[] = [
  {
    id: "stuntcam",
    form: "phone",
    name: "stuntcam",
    href: "https://stuntcam.dev",
    role: "a camera for the ios simulator",
    dates: "nov 2026 – now",
    points: [
      "the ios simulator has no camera, so camera features usually need a real iphone. stuntcam gives it one, and your app's camera code runs unchanged.",
      "reverse-engineered apple's private camera framework and rebuilt the parts the simulator is missing in objective-c and c.",
      "built and shipped it alone in about 2 weeks, mostly with claude code. 1,800+ npm downloads.",
    ],
    links: [
      { label: "stuntcam.dev", href: "https://stuntcam.dev" },
      { label: "code", href: "https://github.com/avinav-b/stuntcam" },
    ],
  },
  {
    id: "tm-switcher",
    form: "screen",
    name: "tm-switcher",
    href: "https://mechamayhem.eventadmin.ca/tm-switcher/",
    role: "a livestream that runs itself, for vex robotics events",
    dates: "jul 2026 – now",
    points: [
      "watches vex tournament manager and runs the stream on its own: switches obs to the right field, drives the venue screens and logs every match.",
      "rebuilt an open-source terminal tool, set up through 40–60 questions, as an electron desktop app any volunteer can run.",
      "released for mac and windows with in-app updates. other vex tournaments now use it.",
    ],
    links: [{ label: "download", href: "https://mechamayhem.eventadmin.ca/tm-switcher/" }],
  },
  {
    id: "cpu",
    form: "chip",
    name: "breadboard cpu",
    role: "an 8-bit cpu out of logic-gate chips",
    dates: "may 2024 – may 2025",
    points: [
      "a working 8-bit cpu on breadboards from 74ls-series chips, with a variable-speed clock.",
      "an alu, memory, four registers and a program counter, all from simple gates.",
      "designed its own 13-instruction set and ran multi-step programs on it.",
    ],
    images: [{ src: "/img/cpu.webp", alt: "the cpu's alu: rows of 74ls chips, leds and jumper wires on breadboards", width: 720, height: 739 }],
  },
];

// The "why hire me" page: each claim with its proof, all of it from the rest of this file.
export const LOOKING_FOR = "i'm looking for software roles starting summer 2027 or later, in toronto or remote.";

// (points may hold links as [words](url): components/rich.tsx)
// href/see: a link under the points, for a reason whose proof isn't already linked in them
export const REASONS: { claim: string; points: string[]; href?: string; see?: string }[] = [
  {
    claim: "i ship whole products, not tickets.",
    points: [
      "at [rheely](https://rheely.com) i built the app, the backend, and the system that catches faked photos.",
      "wrote the spec that put us on the [c2pa conformance list](https://spec.c2pa.org/conformance-explorer/).",
      "we went from no revenue to enterprise newsroom customers.",
    ],
    href: "/experiences#rheely",
    see: "rheely",
  },
  {
    claim: "what i build gets used.",
    points: [
      "70% of bibliocommons uses the ai search i built.",
      "[stuntcam](https://stuntcam.dev) has 1,800+ npm downloads.",
      "other robotics tournaments run their livestreams on [tm-switcher](https://mechamayhem.eventadmin.ca/tm-switcher/).",
    ],
    href: "/projects",
    see: "things i've built",
  },
  {
    claim: "i go as deep as the problem needs.",
    points: [
      "reverse-engineered apple's private camera framework.",
      "built an [8-bit cpu out of logic chips](/projects#cpu).",
      "wrote the software that fuelled a rocket on launch day.",
    ],
  },
  {
    claim: "i build with ai, and build the tools for it.",
    points: [
      "i work with coding agents every day, and wrote the [open-source skills](/skills) i run them with.",
      "[stuntcam](https://stuntcam.dev) went from idea to shipped in about two weeks.",
    ],
  },
  {
    claim: "people keep handing me more.",
    points: [
      "bibliocommons kept me on full time after my co-op.",
      "i lead a 6-person team and help organize canada's largest robotics tournament.",
    ],
    href: "/experiences",
    see: "experience",
  },
];

export const SKILLS_REPO = "https://github.com/avinav-b/skills";

export type Skill = {
  id: string;
  trigger: string;
  summary: string;
  steps: string[];
  // Other skills this one runs, in order.
  chains?: string[];
};

export const SKILL_INSTALLS = [
  {
    agent: "claude code",
    lines: ["claude plugin marketplace add avinav-b/skills", "claude plugin install avinav-skills@avinav-b"],
  },
  {
    agent: "codex",
    lines: ["codex plugin marketplace add avinav-b/skills", "codex plugin add avinav-skills@avinav-b"],
  },
  { agent: "anything else", lines: ["npx skills@latest add avinav-b/skills"] },
];

export const SKILLS: Skill[] = [
  {
    id: "dig-deep",
    trigger: '"dig deep"',
    summary:
      "For investigations and research. The agent keeps going until every open question is settled, and only then reports back.",
    steps: [
      "A question counts as settled only when something settles it: code it ran, output it saw, a primary source, a file and line.",
      "\"Likely\" and \"should\" mean it's still open, so it goes back and checks.",
      "Fans out to subagents for different angles, then re-checks anything the conclusion depends on.",
      "Leads with the answer and gives the evidence for each finding.",
    ],
  },
  {
    id: "human-pr-description",
    trigger: '"human PR"',
    summary:
      "Writes PR descriptions for the person reviewing. They cover what behaves or looks different and why, not which lines changed.",
    steps: [
      "UI changes get before and after screenshots.",
      "Behaviour changes get diagrams or animations, drawn in HTML and embedded as images when markdown can't show them.",
      "Short, direct text, using bullets or tables where they read better than prose.",
    ],
  },
  {
    id: "pr-session",
    trigger: '"PR session"',
    summary:
      "A fresh subagent critiques the PR, the agent responds, and a new critic takes the next round. It stops when they converge.",
    steps: [
      "Each critic sees only the diff, what the change is for, and the earlier findings with their answers. It never sees the author's reasoning.",
      "Each finding gets either the smallest fix or a rebuttal with evidence. It never agrees just to end the loop.",
      "Done when a fresh critic raises nothing new that holds up. Anything still disputed after two rounds goes to me with both sides.",
    ],
  },
  {
    id: "blind-ui-comparison",
    trigger: '"blind UI comparison"',
    summary:
      "Puts a screen next to the same screen in the best comparable apps and iterates until blind critics agree mine is the best.",
    steps: [
      "Sources real comparisons: platform defaults and the strongest competitors, doing the same job in the same state.",
      "Strips branding, gives every image a neutral letter, and reshuffles the letters each round.",
      "Three fresh critics score every screen out of 10 for UI/UX and aesthetics, and the issues most of them raise get fixed.",
      "It's done when all three critics rank mine first on both scores. A tie doesn't count.",
    ],
  },
  {
    id: "ui-deslop",
    trigger: '"deslop the UI"',
    summary:
      "Audits every screen for AI slop and cuts it, then has fresh eyes check that visitors can still find what they came for.",
    steps: [
      "Checks every screen and string for slop: monospace eyebrows, fake status badges, purple and aurora gradients, glassmorphism, nested cards, emoji, marketing copy, leaked implementation details.",
      "Deletes rather than restyles, and rewrites copy in plain words about what the user is doing.",
      "A fresh subagent gets only screenshots and one sentence about the product, and checks whether visitors can find what they need where they'd expect it.",
      "It also points out anything too crowded, too wordy, or with too much white space.",
    ],
  },
  {
    id: "bye-bye",
    trigger: "/bye-bye",
    summary:
      "From problem to open PR without stopping, for when I'm not watching. It chains the other skills end to end.",
    steps: [
      "Investigates with dig-deep and stops if the premise turns out to be wrong.",
      "Makes the smallest fix on a new branch and proves it with tests.",
      "Runs pr-session against the diff, then opens the PR with a human-pr-description.",
      "It can branch, commit, push and open a PR. It can't merge or touch production.",
    ],
    chains: ["dig-deep", "pr-session", "human-pr-description"],
  },
];
