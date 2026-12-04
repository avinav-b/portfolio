import type { Metadata } from "next";
import Back from "@/components/back";
import PageEnd from "@/components/page-end";
import Entries from "@/components/entries";
import ProjectForms from "@/components/project-forms";
import { PROJECTS, SOCIALS } from "@/content";

export const metadata: Metadata = { title: "things i've built · avinav bhandari" };

const i = (n: number) => ({ "--i": n }) as React.CSSProperties;

export default function ProjectsPage() {
  return (
    <main className="page">
      <Back />
      <h1 className="title rise" style={i(1)}>
        things i&apos;ve built
        <span className="cursor cursor--still" aria-hidden="true" />
      </h1>
      <p className="lede rise" style={i(2)}>
        things i made on my own or for work, newest first. more on{" "}
        <a className="ul" href={SOCIALS.github.href} target="_blank" rel="noopener noreferrer">
          github
        </a>
        .
      </p>
      <Entries items={PROJECTS} start={3} scenes />
      <ProjectForms items={PROJECTS.map((p) => ({ id: p.id, name: p.name }))} />
      <PageEnd current="/projects" />
    </main>
  );
}
