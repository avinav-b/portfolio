import type { CSSProperties } from "react";
import { LOOKING_FOR, PROJECTS, RESUME_HREF, SHOW_WRITING, SOCIALS, TEAMS, WORK } from "@/content";
import Arrow from "@/components/arrow";
import { GitHubIcon, LinkedInIcon, MailIcon, MediumIcon } from "@/components/icons";
import { CMD } from "@/components/commands";
import { Cmd, TermLink } from "@/components/terminal";

// kind: a file opens in the tab (the resume pdf), a page is a route on this site, external opens a new tab
// cmd: what the glass terminal types before going there
const MENU: { href: string; label: string; count: string; kind: "file" | "page" | "external"; cmd?: string }[] = [
  { href: RESUME_HREF, label: "resume", count: "pdf", kind: "file", cmd: CMD.resume },
  { href: "/experiences", label: "experience", count: `${WORK.length + TEAMS.length} places`, kind: "page", cmd: CMD.experience },
  {
    href: "/projects",
    label: "things i've built",
    count: `${PROJECTS.length} projects`,
    kind: "page",
    cmd: CMD.projects,
  },
  { href: "/skills", label: "my agent skills", count: "open source", kind: "page", cmd: CMD.skills },
  ...(SHOW_WRITING
    ? [{ href: SOCIALS.medium.href, label: "check out my writing", count: "medium", kind: "external" as const }]
    : []),
];

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className="ul" href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

const i = (n: number) => ({ "--i": n }) as CSSProperties;

// The home page's content. It renders inside the glass terminal (app/(terminal)/layout) on wide screens with a
// mouse, and as the plain page everywhere else.
export default function HomeContent() {
  return (
    <main className="page">
      <Cmd>whoami</Cmd>
      <h1 className="title rise" style={i(0)}>
        avinav bhandari
        <span className="cursor" aria-hidden="true" />
      </h1>
      <p className="lede rise" style={i(1)}>
        i&apos;m a software engineer at <Ext href="https://bibliocommons.com">bibliocommons</Ext>, finishing computer
        engineering at uoft in may 2027. outside work, i&apos;m a co-founder of{" "}
        <Ext href="https://rheely.com">rheely</Ext>.
      </p>
      <p className="lede lede--next rise" style={i(1)}>
        {LOOKING_FOR}
      </p>
      {/* the one thing a recruiter should open first: a filled lavender button, the boldest thing on the page */}
      <p className="cta-line rise" style={i(2)}>
        <TermLink className="cta" href="/why" cmd={CMD.why}>
          <span className="cta__caret" aria-hidden="true">
            &gt;
          </span>
          why you should hire me
          <Arrow dir="right" />
        </TermLink>
      </p>

      <Cmd>ls ~/</Cmd>
      <nav aria-label="main">
        <ul className="menu">
          {MENU.map((m, n) => {
            const body = (
              <>
                <span className="caret" aria-hidden="true">
                  &gt;
                </span>
                <span className="label">{m.label}</span>
                <span className="count mono">
                  {m.count}
                  {m.kind === "external" && <Arrow />}
                </span>
              </>
            );
            return (
              <li key={m.href} className="rise" style={i(3 + n)}>
                {m.kind === "page" ? (
                  <TermLink className="row" href={m.href} cmd={m.cmd!}>
                    {body}
                  </TermLink>
                ) : m.kind === "file" ? (
                  <TermLink className="row row--first" href={m.href} cmd={m.cmd!} file>
                    {body}
                  </TermLink>
                ) : (
                  <a className="row" href={m.href} target="_blank" rel="noopener noreferrer">
                    {body}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      <p className="links rise" style={i(7)}>
        <a className="ul" href={SOCIALS.email.href} title="avinavbhandari@gmail.com">
          <MailIcon />
          email
        </a>
        <a className="ul" href={SOCIALS.github.href} target="_blank" rel="noopener noreferrer">
          <GitHubIcon />
          github
          <Arrow />
        </a>
        <a className="ul" href={SOCIALS.linkedin.href} target="_blank" rel="noopener noreferrer">
          <LinkedInIcon />
          linkedin
          <Arrow />
        </a>
        {SHOW_WRITING && (
          <a className="ul" href={SOCIALS.medium.href} target="_blank" rel="noopener noreferrer">
            <MediumIcon />
            medium
            <Arrow />
          </a>
        )}
      </p>
    </main>
  );
}
