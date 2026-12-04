import type { Metadata } from "next";
import Back from "@/components/back";
import PageEnd from "@/components/page-end";
import Entries from "@/components/entries";
import { RESUME_HREF, SCHOOL, TEAMS, WORK } from "@/content";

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
        where i work, the teams i&apos;ve built with, and school. the{" "}
        <a className="ul" href={RESUME_HREF}>
          resume
        </a>{" "}
        has it all in one place.
      </p>
      <h2 className="group rise" style={{ "--i": 3 } as React.CSSProperties}>
        work
      </h2>
      <Entries items={WORK} start={4} heading="h3" />
      <h2 className="group rise" style={{ "--i": 4 + WORK.length } as React.CSSProperties}>
        leadership &amp; teams
      </h2>
      <Entries items={TEAMS} start={5 + WORK.length} heading="h3" />
      <h2 className="group rise" style={{ "--i": 5 + WORK.length + TEAMS.length } as React.CSSProperties}>
        school
      </h2>
      <Entries items={[SCHOOL]} start={6 + WORK.length + TEAMS.length} heading="h3" />
      <PageEnd current="/experiences" />
    </main>
  );
}
