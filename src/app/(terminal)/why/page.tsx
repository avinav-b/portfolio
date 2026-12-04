import type { Metadata } from "next";
import Link from "next/link";
import Rich from "@/components/rich";
import Back from "@/components/back";
import PageEnd from "@/components/page-end";
import { REASONS } from "@/content";

export const metadata: Metadata = {
  title: "why hire me · avinav bhandari",
  description: "five reasons to hire avinav bhandari, each with the proof.",
};

const i = (n: number) => ({ "--i": n }) as React.CSSProperties;

export default function WhyPage() {
  return (
    <main className="page">
      <Back />
      <h1 className="title rise" style={i(1)}>
        why hire me
        <span className="cursor cursor--still" aria-hidden="true" />
      </h1>
      <ol className="reasons">
        {REASONS.map((r, n) => (
          <li key={r.claim} className="reason rise" style={i(3 + n)}>
            <h2 className="reason__claim">{r.claim}</h2>
            <ul className="entry__points">
              {r.points.map((pt) => (
                <li key={pt}>
                  <Rich text={pt} />
                </li>
              ))}
            </ul>
            {r.href && (
              <Link className="ul reason__link" href={r.href}>
                {r.see}
              </Link>
            )}
          </li>
        ))}
      </ol>
      <PageEnd current="/why" />
    </main>
  );
}
