"use client";

import { Fragment, useContext, useEffect, useLayoutEffect, useRef } from "react";
import { EMAIL, HIRE, mailto, type Action, type Dest, type Hit } from "@/components/commands";
import { TermLink, TerminalContext } from "@/components/terminal";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type Entry = { id: number; line: string; action: Action };

// What the home terminal has printed, under the page like any terminal's output. The newest command is brought to
// the top of the window (or as near as there is output to fill it). It is kept while you visit other pages, so
// coming back from a grep result comes back to the results.
export default function Output({ log }: { log: Entry[] }) {
  const last = useRef<HTMLDivElement>(null);
  const newest = log[log.length - 1]?.id;
  useBeforePaint(() => {
    const el = last.current;
    const body = el?.closest<HTMLElement>(".glass__body");
    if (el && body) body.scrollTop = el.offsetTop - body.offsetTop - 24;
  }, [newest]);
  return (
    <div className="out" role="log" aria-label="terminal output">
      {log.map((e) => (
        <div key={e.id} ref={e.id === newest ? last : undefined} className="out__entry">
          <p className="out__line">
            <b aria-hidden="true">$</b> {e.line}
          </p>
          <Printed action={e.action} />
        </div>
      ))}
    </div>
  );
}

function Printed({ action: a }: { action: Action }) {
  switch (a.do) {
    case "say":
      return (
        <p>
          {a.text}
          {a.run?.map((c) => (
            <Fragment key={c}>
              {" "}
              <Run line={c} />
            </Fragment>
          ))}
        </p>
      );
    case "go": // (only what leaves this page open: the rest is a transition, with nothing printed)
      return a.dest.kind === "mail" ? (
        <p>
          opening an email to <Mail />
        </p>
      ) : (
        <p>opening {a.dest.path} in a new tab</p>
      );
    case "hire":
      return (
        <p>
          good call. opening an email to <Mail subject={HIRE_SUBJECT} />
        </p>
      );
    case "theme":
      return null;
    case "ls":
      return (
        <ul className="out__ls">
          {a.items.map((d) => (
            <li key={d.path}>
              <Place dest={d}>{d.path.split("/").pop()}</Place>
            </li>
          ))}
        </ul>
      );
    case "grep":
      return <Hits words={a.words} hits={a.found.hits} as={a.found.as} bare={a.bare} />;
    case "help":
      return (
        <dl className="out__help">
          {HELP.map(([line, what]) => (
            <div key={line}>
              <dt>
                <Run line={line} />
              </dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      );
    default:
      return null;
  }
}

export const HIRE_SUBJECT = "let's talk about a role";

const HELP: [string, string][] = [
  ["open resume.pdf", "my resume"],
  ["cat why.md", "why you should hire me"],
  ["cd projects", "go to a page: experience, projects or skills"],
  ["grep java", "find where i've used something"],
  ["ls", "what's here"],
  ["theme", "switch between light and dark"],
  ["clear", "tidy up"],
  [HIRE, "email me about a role"],
];

function Hits({ words, hits, as, bare }: { words: string; hits: Hit[]; as?: string; bare?: boolean }) {
  if (!hits.length)
    return (
      <p>
        nothing on here mentions {words}. ask me: <Mail subject={`do you know ${words}?`} />
      </p>
    );
  return (
    <>
      {as ? (
        <p>
          nothing says {words} in those words, but there&apos;s {as}:
        </p>
      ) : (
        bare && <p>not a command, but here&apos;s where {words} comes up:</p>
      )}
      <ul className="out__hits">
        {hits.map((h) => (
          <li key={h.dest.path}>
            <Place dest={h.dest}>{h.dest.path}</Place>
            {h.lines.map((l) => (
              <p key={l.text}>
                <Marked {...l} />
              </p>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}

function Marked({ text, marks }: { text: string; marks: [number, number][] }) {
  let at = 0;
  return (
    <>
      {marks.map(([from, to]) => {
        const before = text.slice(at, from);
        at = to;
        return (
          <Fragment key={from}>
            {before}
            <mark>{text.slice(from, to)}</mark>
          </Fragment>
        );
      })}
      {text.slice(at)}
    </>
  );
}

const Place = ({ dest, children }: { dest: Dest; children: React.ReactNode }) => (
  <TermLink className="out__link" href={dest.href} cmd={dest.cmd} file={dest.kind === "file"}>
    {children}
  </TermLink>
);

const Mail = ({ subject }: { subject?: string }) => (
  <a className="out__link" href={subject ? mailto(subject) : `mailto:${EMAIL}`}>
    {EMAIL}
  </a>
);

// a command you can click instead of typing
function Run({ line }: { line: string }) {
  const term = useContext(TerminalContext);
  return (
    <button type="button" className="out__link" onClick={() => term?.exec(line)}>
      {line}
    </button>
  );
}
