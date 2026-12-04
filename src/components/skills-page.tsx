import { Fragment, type CSSProperties } from "react";
import { SKILLS, SKILLS_REPO, type Skill } from "@/content";
import Back from "@/components/back";
import PageEnd from "@/components/page-end";
import Install from "@/components/install";
import Arrow from "@/components/arrow";
import BlobForm from "@/components/blob-form";

export default function SkillsPage() {
  return (
    <main className="page">
      <Back />
      <h1 className="title rise" style={{ "--i": 1 } as CSSProperties}>
        agent skills i use
        <span className="cursor cursor--still" aria-hidden="true" />
      </h1>
      <p className="lede rise" style={{ "--i": 2 } as CSSProperties}>
        the skills i run my coding agents with every day, open source in{" "}
        <a className="ul nowrap" href={SKILLS_REPO} target="_blank" rel="noopener noreferrer">
          avinav-b/skills
        </a>
        . they work in claude code, codex, cursor, and anything else that reads agent skills.
      </p>
      <Install />
      <ol className="entries">
        {SKILLS.map((s, i) => (
          <li key={s.id} id={s.id} className="entry rise" style={{ "--i": 4 + i } as CSSProperties}>
            <SkillEntry skill={s} />
          </li>
        ))}
      </ol>
      {/* the droplets float as the marks of the agents these run in */}
      <BlobForm form="agent" />
      <PageEnd current="/skills" />
    </main>
  );
}

function SkillEntry({ skill }: { skill: Skill }) {
  return (
    <>
      <div className="entry__head">
        <h2 className="entry__name">{skill.id}</h2>
        <span className="entry__dates mono">{skill.trigger.toLowerCase()}</span>
      </div>
      <p className="entry__role">{skill.summary.toLowerCase()}</p>
      {skill.chains && <Chain ids={skill.chains} />}
      <ul className="entry__points">
        {skill.steps.map((st) => (
          <li key={st}>{st.toLowerCase()}</li>
        ))}
      </ul>
      <p className="entry__links">
        <a className="ul" href={`${SKILLS_REPO}/blob/main/skills/${skill.id}/SKILL.md`} target="_blank" rel="noopener noreferrer">
          skill.md
          <Arrow />
        </a>
      </p>
    </>
  );
}

// bye-bye's pipeline: each skill it runs links to that skill; the fix step is its own.
function Chain({ ids }: { ids: string[] }) {
  const steps = [ids[0], "fix", ...ids.slice(1)];
  return (
    <p className="chain" aria-label="runs in order">
      {steps.map((s, i) => (
        <Fragment key={s}>
          {i > 0 && <Arrow dir="right" />}
          {s === "fix" ? <span className="self">{s}</span> : <a href={`#${s}`}>{s}</a>}
        </Fragment>
      ))}
    </p>
  );
}
