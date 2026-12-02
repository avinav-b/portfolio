# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Recruiters and hiring managers, and nobody else in particular. They arrive from a resume link, LinkedIn or a job application, usually skimming between other candidates, and want to answer three things fast: what has this person built, what has he achieved, and where is the resume.

## Product Purpose

Avinav Bhandari's personal site. It gets a recruiter to his resume in one click and lets them see his work and projects without effort. Success: a recruiter finds the resume, the current roles and the standout projects within seconds, and remembers the site afterwards.

## Positioning

A real person's site, not a template: it sounds like Avinav talking ("just show me your resume") and stays deliberately small. Simplicity is the point; there is not much on it, and nothing on it is filler.

## Operating Context

Static Next.js 14 site (`output: "export"`), deployed as static files. Routes: `/` (home), `/experiences`, `/projects`, `/skills`, `/resume` (redirects to `/resume.pdf`), and `/work?tab=…&scrollTo=<id>` (an old route still linked from printed resumes; it must keep landing on the right entry).

## Capabilities and Constraints

- Structure (confirmed): a home screen with a short menu, each item opening its own simple page. No long single-page scroll.
- Content (confirmed): the resume PDF, work experience, projects, and the agent skills page. Nothing else.
- The resume PDF is `public/resume.pdf`, copied from `/home/avinav/job-jobber/data/raw/website-resume/resume.pdf`; its data is in `resume.data.json` beside it. The resume is the source of truth for every role, date and number.
- stuntcam is a project like the others (newest one), not a section or nav item of its own.

## Brand Commitments

- The purple stays: lavender `#a78bfa`. Everything else about the look is open.
- All lowercase, everywhere.
- Casual first-person copy that sounds like Avinav talking, e.g. "just show me your resume". Not resume-speak.
- Look (user's choice over four directions): the category standard played straight. A clean white page, one narrow column, plain lists. Craft bar, in the user's words: "something between rauno [rauno.me] and paco [paco.me] and my site now" (the previous site's lowercase voice, lavender caret and inverting menu rows).

## Evidence on Hand

- Roles, dates and results: `resume.data.json` (Rheely, BiblioCommons, Mecha Mayhem, Draft Party twice, UTAT Rocketry; University of Toronto, graduating May 2027, GPA 3.7).
- Projects: stuntcam (stuntcam.dev, github.com/avinav-b/stuntcam, 1,200+ npm downloads), tm-switcher (download site mechamayhem.eventadmin.ca/tm-switcher; the repo is private), breadboard CPU (photo `public/img/cpu.jpg`), Nios II rocket simulator (screenshots `public/png/niosorbit2.png`, `niosorbit4.png`), FPGA reaction games, agent skills (github.com/avinav-b/skills). Left out on purpose: Krumbz, and the city mapper (a common course project with nothing to show).
- No portrait, testimonials or press. Do not invent any.

## Product Principles

1. Resume first: it is one click from anywhere.
2. Small on purpose: every screen has little on it, and navigation is obvious.
3. Sounds like a person: lowercase, first person, plain.
4. Show real work with real numbers from the resume; never pad.

## Accessibility & Inclusion

Keyboard and screen-reader usable; text contrast at WCAG AA or better; motion respects `prefers-reduced-motion`.
