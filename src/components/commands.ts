import { LOOKING_FOR, PROJECTS, RESUME_HREF, SCHOOL, SKILLS, SOCIALS, TEAMS, WORK } from "@/content";

// What the home terminal's input line understands (prompt.tsx types it, terminal.tsx runs it, output.tsx prints it).
// Everything here is plain functions over content.ts:
//   resolve(line):  what pressing enter would do. The menu row it leads to lights up while you type, so what is
//                   lit is always where enter goes.
//   complete(line): the whole lines tab can finish it as, best first.
//   grep(words):    where something comes up in my work, projects and skills.
// It is forgiving on purpose: a visitor who has never used a shell can type "resume" or "java" and get there.

// the commands the menu shows and the prompt types; also how a row is found when a command leads to it
export const CMD = {
  resume: "open resume.pdf",
  why: "cat why.md",
  experience: "cd ~/experience",
  projects: "cd ~/projects",
  skills: "cd ~/skills",
} as const;

export type Dest = {
  cmd: string; // the command in full, as the prompt shows it
  path: string; // where it sits under ~/
  href: string;
  kind: "page" | "file" | "external" | "mail";
  names: string[]; // plain words that mean it
  row?: string; // the menu row that leads there (its cmd)
};

const page = (path: string, href: string, names: string[], row: string, cmd = `cd ~/${path}`): Dest => ({
  cmd, path, href, kind: "page", names, row,
});

type Item = { id: string; name: string; lines: string[]; names?: string[] };
const plain = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"); // [words](url) -> words
const item = (e: { id: string; name: string; role: string; note?: string; points: string[] }, names?: string[]): Item => ({
  id: e.id, name: e.name, names, lines: [e.role, ...(e.note ? [e.note] : []), ...e.points].map(plain),
});

const ALSO: Record<string, string[]> = {
  mechamayhem: ["robotics"],
  rocketry: ["rocketry", "utat"],
  uoft: ["uoft", "school", "education"],
  cpu: ["cpu"],
};
const DIRS: { name: "experience" | "projects" | "skills"; href: string; names: string[]; items: Item[] }[] = [
  {
    name: "experience",
    href: "/experiences",
    names: ["experience", "experiences", "work", "jobs"],
    items: [...WORK, ...TEAMS, SCHOOL].map((e) => item(e, ALSO[e.id])),
  },
  {
    name: "projects",
    href: "/projects",
    names: ["projects", "things i've built", "built"],
    items: PROJECTS.map((e) => item(e, ALSO[e.id])),
  },
  {
    name: "skills",
    href: "/skills",
    names: ["skills", "my agent skills", "agent skills"],
    items: SKILLS.map((s) => ({ id: s.id, name: s.id, lines: [s.summary.toLowerCase()] })),
  },
];

const FILES: Dest[] = [
  { cmd: CMD.resume, path: "resume.pdf", href: RESUME_HREF, kind: "file", names: ["resume", "cv", "pdf"], row: CMD.resume },
  page("why.md", "/why", ["why", "why you should hire me"], CMD.why, CMD.why),
];
const PAGES: Dest[] = DIRS.map((d) => page(d.name, d.href, d.names, CMD[d.name]));
const ENTRIES: Dest[] = DIRS.flatMap((d) =>
  d.items.map((e) => page(`${d.name}/${e.id}`, `${d.href}#${e.id}`, [e.id, e.name, ...(e.names ?? [])], CMD[d.name])),
);
const CONTACT: Dest[] = [
  { cmd: "email", path: "email", href: SOCIALS.email.href, kind: "mail", names: ["email", "contact"] },
  { cmd: "open github", path: "github", href: SOCIALS.github.href, kind: "external", names: ["github"] },
  { cmd: "open linkedin", path: "linkedin", href: SOCIALS.linkedin.href, kind: "external", names: ["linkedin"] },
];
const DESTS = [...FILES, ...PAGES, ...ENTRIES, ...CONTACT];

export const EMAIL = SOCIALS.email.href.replace("mailto:", "");
export const mailto = (subject: string) => `${SOCIALS.email.href}?subject=${encodeURIComponent(subject)}`;
export const HIRE = "sudo hire avinav";

// ------------------------------------------------------------ grep

export type Hit = { dest: Dest; lines: { text: string; marks: [number, number][] }[] };
export type Found = { hits: Hit[]; as?: string }; // as: found under another name for the same thing

// other ways to write the words my own lines use
const SPELLINGS: Record<string, string> = {
  js: "javascript",
  ts: "typescript",
  "node.js": "node",
  nodejs: "node",
  "vue.js": "vue",
  "react.js": "react",
  reactjs: "react",
  cpp: "c++",
  objc: "objective-c",
  "obj-c": "objective-c",
  fullstack: "full-stack",
  "back-end": "backend",
};
// and other names for the same thing, near enough to show but worth saying so (Found.as)
const RELATED: Record<string, string> = {
  llm: "ai",
  llms: "ai",
  ml: "deep learning",
  "machine learning": "deep learning",
};

// whole words only ("ai" is not in "email"), or, failing that, the start of a word; "full stack" is "full-stack"
function pattern(words: string, whole: boolean) {
  const body = words
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("[\\s-]?");
  return new RegExp(`(?<![a-z0-9])${body}${whole ? "s?(?![a-z0-9+#])" : ""}`, "gi");
}

function search(words: string, whole: boolean): Hit[] {
  if (!/[a-z0-9]/i.test(words)) return [];
  const re = pattern(words, whole);
  const hits: Hit[] = [];
  for (const d of DIRS)
    for (const e of d.items) {
      const lines = e.lines
        .map((text) => ({
          text,
          marks: Array.from(text.matchAll(re), (m): [number, number] => [m.index!, m.index! + m[0].length]),
        }))
        .filter((l) => l.marks.length);
      // (named in the title only: its first line says what it is)
      if (!lines.length && e.name.search(re) >= 0) lines.push({ text: e.lines[0], marks: [] });
      if (lines.length) hits.push({ dest: ENTRIES.find((x) => x.path === `${d.name}/${e.id}`)!, lines });
    }
  return hits;
}

export function grep(words: string, loose = true): Found {
  const w = words.toLowerCase();
  const exact = search(words, true);
  if (exact.length) return { hits: exact };
  const same = SPELLINGS[w] ? search(SPELLINGS[w], true) : [];
  if (same.length) return { hits: same };
  const as = RELATED[w];
  const other = as ? search(as, true) : [];
  if (other.length) return { hits: other, as };
  return { hits: loose && words.length > 1 ? search(words, false) : [] };
}

// what tab offers after "grep " (only words that really come up, so an edit to content.ts can't leave a dud)
const KEYWORDS = [
  "java", "react native", "typescript", "python", "rag", "swift", "kotlin", "c++", "django", "node", "vue",
  "cloudflare workers", "electron", "objective-c", "deep learning", "raspberry pi", "ai",
].filter((k) => grep(k, false).hits.length);

// ------------------------------------------------------------ enter

export type Action =
  | { do: "go"; dest: Dest }
  | { do: "ls"; items: Dest[] }
  | { do: "grep"; words: string; found: Found; bare?: boolean }
  | { do: "say"; text: string; run?: string[] } // run: commands to offer after it
  | { do: "theme"; to: "light" | "dark" | null } // (null: whichever it isn't)
  | { do: "help" }
  | { do: "clear" }
  | { do: "hire" }
  | { do: "nothing" };

const tidy = (s: string) => s.trim().replace(/\s+/g, " ");
// a path however it is written: ~/projects/, ./projects, /projects
const bare = (s: string) => s.replace(/^(~\/|\.\/|\/)/, "").replace(/\/$/, "");

function find(what: string, shortest: number): Dest | undefined {
  const w = bare(what);
  const starts = (d: Dest) => [d.path, ...d.names].some((n) => n.startsWith(w));
  return (
    DESTS.find((d) => d.path === w || d.names.includes(w)) ??
    (w.length >= shortest ? DESTS.find((d) => !ENTRIES.includes(d) && starts(d)) : undefined) ??
    // (a single entry takes a letter more to mean than a page does)
    (w.length > shortest ? ENTRIES.find(starts) : undefined)
  );
}

export function resolve(raw: string): Action {
  const line = tidy(raw).toLowerCase();
  if (!line) return { do: "nothing" };
  const [verb, ...rest] = line.split(" ");
  const arg = rest.join(" ");

  if (line === HIRE || line === "sudo hire") return { do: "hire" };
  if (/^hire( avinav| me| you)?$/.test(line)) return { do: "say", text: "permission denied. you need to ask like you mean it:", run: [HIRE] };
  if (verb === "sudo") return { do: "say", text: "sudo only does one thing here:", run: [HIRE] };
  if (line === "help" || line === "?") return { do: "help" };
  if (line === "clear") return { do: "clear" };
  if (line === "whoami") return { do: "say", text: `avinav bhandari, software engineer. ${LOOKING_FOR}` };
  if (verb === "theme") {
    if (!arg) return { do: "theme", to: null };
    if (arg === "light" || arg === "dark") return { do: "theme", to: arg };
    return { do: "say", text: `there's no ${arg} theme, just:`, run: ["theme light", "theme dark"] };
  }

  if (verb === "grep") {
    // (flags, quotes and a path are fine, and make no difference: grep -ri "java" ~/)
    const words = tidy(arg.replace(/(^|\s)-{1,2}[a-z]+(?=\s|$)/g, " ").replace(/["']/g, "").replace(/\s(\.|\*|~\/?)$/, ""));
    if (!words) return { do: "say", text: "grep for what? a language, a tool, anything:", run: ["grep java", "grep react native"] };
    return { do: "grep", words, found: grep(words) };
  }
  if (verb === "ls") {
    const where = bare(arg.replace(/(^|\s)-[a-z]+/g, "").trim());
    if (!where || where === "~" || where === ".") return { do: "ls", items: [...FILES, ...PAGES] };
    const dir = find(where, 1);
    const inside = dir && ENTRIES.filter((e) => e.path.startsWith(`${dir.path}/`));
    if (inside?.length) return { do: "ls", items: inside };
    return { do: "say", text: `ls: no folder called ${where}. here's what there is:`, run: ["ls"] };
  }
  if (verb === "cd" || verb === "cat" || verb === "open") {
    if (verb === "cd" && (!arg || /^(~\/?|\.{1,2}|\/)$/.test(arg))) return { do: "nothing" }; // (already home)
    if (!arg) return { do: "say", text: `${verb} what?`, run: verb === "cat" ? [CMD.why] : [CMD.resume] };
    const dest = find(arg, 1);
    if (dest) return { do: "go", dest };
    return { do: "say", text: `${verb}: nothing here called ${arg}.`, run: ["ls"] };
  }

  // not a command: a place by name, or else a word to look for
  const dest = find(line, 2);
  if (dest) return { do: "go", dest };
  const found = grep(line, false);
  if (found.hits.length) return { do: "grep", words: line, found, bare: true };
  return { do: "say", text: `command not found: ${line}`, run: ["help", ...(line.length > 2 && !arg ? [`grep ${line}`] : [])] };
}

// ------------------------------------------------------------ tab

type Option = { text: string; names?: string[] };
const VERBS: Option[] = [
  "help", "ls", "cd ", "cat ", "open ", "grep ", "clear", "email", "theme ", "whoami",
].map((text) => ({ text }));
const MOST = 6;

const byPath = (list: Dest[]): Option[] => list.map((d) => ({ text: d.path, names: d.names }));

function options(verb: string): Option[] {
  if (verb === "cd") return byPath([...PAGES, ...ENTRIES]);
  if (verb === "ls") return byPath(PAGES);
  if (verb === "cat") return byPath([FILES[1], FILES[0]]);
  if (verb === "open") return byPath([FILES[0], CONTACT[1], CONTACT[2]]);
  if (verb === "grep") return KEYWORDS.map((text) => ({ text }));
  if (verb === "theme") return [{ text: "light" }, { text: "dark" }];
  if (verb === "sudo") return [{ text: "hire avinav" }];
  return [];
}

export function complete(raw: string): string[] {
  const line = raw.replace(/^\s+/, "").toLowerCase();
  if (!line) return [];
  const space = line.indexOf(" ");
  let lines: string[];
  if (space < 0) {
    const all: Option[] = [
      ...VERBS,
      ...[...FILES, ...PAGES, ...CONTACT, ...ENTRIES].map((d) => ({ text: d.cmd, names: d.names })),
      { text: HIRE, names: ["hire"] },
    ];
    // what continues the word as typed comes before what it is another name for
    const starts = VERBS.filter((o) => o.text.startsWith(line));
    lines = [...starts, ...all.filter((o) => o.names?.some((n) => n.startsWith(line)))].map((o) => o.text);
    if (HIRE.startsWith(line)) lines.push(HIRE);
  } else {
    const verb = line.slice(0, space), arg = line.slice(space + 1).replace(/^\s+/, "");
    const root = verb !== "grep" && arg.startsWith("~") ? "~/" : "";
    const typed = root ? arg.replace(/^~\/?/, "") : arg;
    const all = options(verb);
    const starts = all.filter((o) => o.text.startsWith(typed) && (typed.includes("/") || !o.text.includes("/")));
    const named = typed.length > 1 ? all.filter((o) => o.names?.some((n) => n.startsWith(typed))) : [];
    lines = [...starts, ...named].map((o) => `${verb} ${root}${o.text}`);
  }
  return Array.from(new Set(lines)).filter((l) => l !== line).slice(0, MOST);
}
