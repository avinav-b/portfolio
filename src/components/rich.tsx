import { Fragment } from "react";
import Link from "next/link";

// A line of site text with links written in it as [words](url), the way content.ts keeps them; everything else
// is plain text.
export default function Rich({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((p, i) => {
        const m = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (!m) return <Fragment key={i}>{p}</Fragment>;
        // (a page on this site goes there in the page; anywhere else opens a new tab)
        if (!/^https?:/.test(m[2]))
          return (
            <Link key={i} className="ul ul--inline" href={m[2]}>
              {m[1]}
            </Link>
          );
        return (
          <a key={i} className="ul ul--inline" href={m[2]} target="_blank" rel="noopener noreferrer">
            {m[1]}
          </a>
        );
      })}
    </>
  );
}
