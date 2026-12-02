import type { Metadata } from "next";
import Back from "@/components/back";
import Entries from "@/components/entries";
import { RESUME_HREF, SCHOOL, WORK } from "@/content";

export const metadata: Metadata = { title: "where i've worked · avinav bhandari" };

export default function ExperiencesPage() {
  return (
    <main className="page">
      <Back />
      <h1 className="title rise" style={{ "--i": 1 } as React.CSSProperties}>
        where i&apos;ve worked
        <span className="cursor cursor--still" aria-hidden="true" />
      </h1>
      <p className="lede rise" style={{ "--i": 2 } as React.CSSProperties}>
        three things right now, two before them, and school. the{" "}
        <a className="ul" href={RESUME_HREF}>
          resume
        </a>{" "}
        has all of it on two pages.
      </p>
      <Entries items={[...WORK, SCHOOL]} start={3} />
    </main>
  );
}
