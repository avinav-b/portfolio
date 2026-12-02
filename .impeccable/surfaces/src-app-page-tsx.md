---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/experiences/page.tsx","src/app/projects/page.tsx","src/app/skills/page.tsx"]
---

# Surface: the whole site (home, /experiences, /projects, /skills)

Mode: experience. Audience: recruiters and hiring managers skimming between candidates. Job: reach the resume in one click, see roles and projects with their real numbers. Constraints: home menu plus a few pages; all lowercase; casual first person; lavender #a78bfa kept; facts only from resume.data.json.

## Direction contract

THESIS: a plain, beautifully made personal page: one narrow column, a short paragraph and four lines that each open a page. it refuses dashboards, timelines, cards and decoration; the only flourishes are the ones carried over from the old site.

OWN-WORLD: white page, near-black ink, one muted grey, hairline rules between rows, lavender #a78bfa as the only colour: the blinking caret after the name, the fill a row takes on hover, text selection, focus. hanken grotesk for everything, jetbrains mono only for dates and counts.

STORY: a recruiter reads one paragraph that says who avinav is with real numbers, clicks "just show me your resume", or opens work or projects, which are short lists of entries with dates on the right and three lines each. back is always one click.

FIRST VIEWPORT: a 640px column, slightly above centre. "avinav bhandari" with a lavender block caret, a 3-line paragraph, four ruled rows (just show me your resume / where i've worked / stuff i've built / agent skills, each with a muted count on the right), then email · github · linkedin. primary action: the first row.

FORM: the category standard (canon), chosen by the user over the roll's assigned computation pad; seed:42882033225eff34. references for craft: rauno.me, paco.me, the previous avinav.dev. signature interaction: a row floods lavender from the left on hover or focus while a > caret slides in; the rows rise in once on load.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
