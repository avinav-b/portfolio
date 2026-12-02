export const SOCIALS = {
  email: { label: "email", href: "mailto:avinavbhandari@gmail.com" },
  github: { label: "github", href: "https://github.com/avinav-b" },
  linkedin: { label: "linkedin", href: "https://www.linkedin.com/in/avinav-bhandari" },
  medium: { label: "medium", href: "https://medium.com/@avinavbhandari" },
};

export const RESUME_HREF = "/resume.pdf";

// Every role, date and number comes from the resume (resume.data.json beside the resume PDF).
export type Entry = {
  id: string;
  // what the floating droplets become while this project is on screen (projects page, wide screens)
  form?: import("./components/forms").Form;
  name: string;
  href?: string;
  role: string;
  dates: string;
  points: string[];
  links?: { label: string; href: string }[];
  images?: { src: string; alt: string; width: number; height: number }[];
};

export const WORK: Entry[] = [
  {
    id: "rheely",
    name: "rheely",
    href: "https://rheely.com",
    role: "co-founder & lead engineer",
    dates: "jan 2026 – now",
    points: [
      "i own all of the engineering. we went from pre-revenue to 2+ enterprise news customers.",
      "built the system that catches faked photos (emulators, replays, photos of a screen), then moved the screen check onto the phone: 1.8 s down to 0.35 s.",
      "wrote the technical spec that put rheely on the official c2pa conformance list.",
      "shipped the ios/android app in react native with native swift and kotlin modules, and the django backend from scratch.",
    ],
  },
  {
    id: "bibliocommons",
    name: "bibliocommons",
    href: "https://bibliocommons.com",
    role: "software engineer, ai & full stack (co-op)",
    dates: "may 2025 – now",
    points: [
      "built an internal ai search (rag, java) over 50,000+ company docs. 70% of the company uses it, and search time dropped 80%.",
      "got its retrieval accuracy to 95% with a test set from real support questions and agents that search again when they're missing context.",
      "built an ai on-call assistant that cut incident resolution time 50%+ and doubled who can take on-call.",
      "cut p95 latency up to 50% on a java api serving 20M+ users.",
    ],
  },
  {
    id: "mechamayhem",
    name: "mecha mayhem",
    href: "https://www.mechamayhem.ca",
    role: "event software & livestream lead",
    dates: "feb 2022 – now",
    points: [
      "lead a 6-person team on the app 400+ competitors use every year.",
      "build the event software 100+ staff use to run canada's largest robotics tournament.",
      "built the livestream graphics 5,000+ viewers watch, and tm-switcher, which other vex tournaments now use too.",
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
  {
    id: "rocketry",
    name: "utat rocketry",
    href: "https://www.utat.ca/rocketry",
    role: "avionics software",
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
      "built and shipped it alone in about 2 weeks, mostly with claude code. 1,200+ npm downloads.",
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
    images: [{ src: "/img/cpu.jpg", alt: "the cpu's alu: rows of 74ls chips, leds and jumper wires on breadboards", width: 1200, height: 1231 }],
  },
  {
    id: "niosorbit",
    form: "rocket",
    name: "rocket projectile simulator",
    role: "bare-metal c on an fpga (ece243)",
    dates: "jan – may 2024",
    points: [
      "a physics simulator played as a rocket game: pick a planet, an angle and a speed, then try to reach orbit.",
      "runs with no operating system on a nios ii soft processor, with my own drivers for vga (double-buffered) and a ps/2 keyboard.",
    ],
    links: [{ label: "code", href: "https://github.com/avinav-b/nios-orbit" }],
    images: [
      { src: "/png/niosorbit4.png", alt: "the launch screen, where you pick a planet, angle and speed", width: 640, height: 480 },
      { src: "/png/niosorbit2.png", alt: "the rocket's trajectory and telemetry in flight", width: 640, height: 480 },
    ],
  },
  {
    id: "humanbenchmark",
    form: "digit",
    name: "fpga reaction games",
    role: "verilog games with vga and a mouse (ece241)",
    dates: "sep – dec 2023",
    points: [
      "reaction-time and chimp-memory games written entirely in verilog on a de1-soc board.",
      "a double-buffered vga pipeline, ps/2 mouse input, and your best time on the 7-segment display.",
    ],
    links: [{ label: "code", href: "https://github.com/avinav-b/FPGA_human_benchmark" }],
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
