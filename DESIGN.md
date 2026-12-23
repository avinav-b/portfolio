---
name: avinav bhandari
description: A plain, carefully made personal page. One white column, hairline rules, and lavender as the only colour.
colors:
  lavender: "#a78bfa"
  lavender-ink: "#5b3fd6"
  lavender-wash: "#f3effe"
  ink: "#16141c"
  ink-soft: "#3f3b4a"
  muted: "#6b6679"
  rule: "#ebe8f0"
  paper: "#ffffff"
typography:
  display:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.6
    letterSpacing: "-0.015em"
  lede:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.65
  body:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  small:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
    letterSpacing: "0"
rounded:
  caret: "2px"
  sm: "8px"
  panel: "10px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "28px"
  xl: "44px"
  column: "640px"
components:
  menu-row:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "16px 12px"
    height: "60px"
  menu-row-hover:
    backgroundColor: "{colors.lavender}"
    textColor: "{colors.ink}"
  menu-row-primary:
    textColor: "{colors.lavender-ink}"
  back-link:
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "44px"
  back-link-hover:
    backgroundColor: "{colors.lavender-wash}"
    textColor: "{colors.ink}"
  tab:
    textColor: "{colors.muted}"
    padding: "0 16px"
    height: "44px"
  tab-selected:
    textColor: "{colors.ink}"
  chain-chip:
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 10px"
    height: "30px"
  chain-chip-hover:
    backgroundColor: "{colors.lavender-wash}"
  install-panel:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.panel}"
    padding: "18px 16px"
  entry-link:
    textColor: "{colors.lavender-ink}"
    typography: "{typography.small}"
    height: "36px"
---

# Design System: avinav bhandari

## Overview

**Creative North Star: "The Ruled Page"**

A personal site set like a single sheet of good paper: one 640px column a little above centre, near-black ink on white, hairline rules between rows. Everything is lowercase. Density is low on purpose; each screen holds a heading, a short paragraph and a short list, and nothing is there for decoration.

The one flourish is lavender, carried over from the old terminal-styled site: a blinking block caret after the page heading, a fill that floods a menu row from the left with a `>` caret sliding in, the underline under a link (resting at 1px in running text, drawn in on hover elsewhere), text selection, and the focus ring. Depth is flat. Motion is short and eased: one staggered rise on load, then only responses to hover and focus.

The craft references are rauno.me and paco.me: small type set with care, hit areas sized properly, and hover states that feel physical without getting loud. It turns down dashboards, timelines, cards, hero imagery and badges.

**Key Characteristics:**
- One narrow column (640px), with a 20px gutter each side on small screens.
- White page, near-black ink, one muted grey, hairline rules.
- Lavender is the only hue: caret, row fill, link underline, bullet dashes, selection, focus.
- Hanken Grotesk for all text; JetBrains Mono only for dates, counts, triggers and shell commands.
- Flat surfaces. Rules and lavender wash do the separating, never shadows.
- A single entrance per page (a staggered rise), then motion only on interaction.

## Colors

A monochrome ink-on-white page with one lavender voice in three strengths.

### Primary
- **Caret Lavender** (`lavender`): the brand colour, fixed by the product. The block caret, the hover/focus fill of a menu row, the underline under links (1px at rest in running text, 2px on hover everywhere), the 8px bullet dash on entry lines, the selected-tab underline, chip hover borders, and `::selection`. It sits behind ink text (about 7:1) and never carries text itself.
- **Deep Lavender** (`lavender-ink`): the same hue darkened for text (6.6:1 on white). Used for the resume row label, entry links, the copy button, the `$` shell prompt and the focus outline.
- **Lavender Wash** (`lavender-wash`): a near-white tint for quiet hover backgrounds (back link, tab, copy button, chips) and the `:target` highlight on a deep-linked entry.

### Neutral
- **Ink** (`ink`): headings, labels, link text, and the text on a lavender fill.
- **Soft Ink** (`ink-soft`): running prose, meaning the lede and entry bullet lines. It sits one step back from headings.
- **Muted Grey** (`muted`): dates, counts, roles, the back link, secondary links, inactive tabs (5.5:1 on white).
- **Hairline** (`rule`): 1px rules between menu rows and entries, panel borders, chip borders, the scrollbar.
- **Paper** (`paper`): the page. There is no other surface colour.

### Named Rules
**The One Hue Rule.** Lavender is the only hue on the site. A new state takes one of its three strengths (fill, text, wash), never a new colour.

**The Fill-Not-Text Rule.** Raw `lavender` is a fill, line or caret. Text that has to read as lavender uses `lavender-ink`.

### Dark mode
The site follows the system's light or dark setting. Dark is the same system on a near-black violet ground: `#0c0a12` page, `#ece8f4` ink, `#c9c3d6` soft ink, `#a59eb8` muted (7.4:1), `#241e33` rules, `#c4b5fd` for lavender text, `#1c1630` for washes. Lavender itself does not change, and text on a lavender fill stays dark ink in both themes. The home glass turns to smoky violet glass with deeper edges. A quiet 40px round button fixed in the top-right corner (moon in light, sun in dark) flips the theme: choosing the opposite of the system is remembered, and flipping back to the system's choice forgets it. A small script in the head applies a remembered choice before the first paint, so there is never a flash.

## Typography

**Body Font:** Hanken Grotesk (with system-ui, sans-serif), weights 400 / 500 / 600
**Label/Mono Font:** JetBrains Mono (with ui-monospace, monospace), weight 400

**Character:** A warm, slightly geometric grotesk at modest sizes and tight tracking for headings, paired with a small mono that reads like terminal output wherever a value is data rather than speech.

### Hierarchy
- **Display** (600, 32px; 28px under 520px; 1.15, -0.025em): the single page heading, always followed by the block caret.
- **Title** (600, 19px, -0.015em): entry names. Menu rows use the same size at 500 weight with -0.01em tracking (18px on mobile).
- **Lede** (400, 18px; 17px on mobile; 1.65, soft ink, `text-wrap: pretty`): the one paragraph under the heading. Links inside it step up to 500 and full ink and carry a resting lavender underline.
- **Body** (400, 17px; 16px on mobile; 1.6): the base. Entry bullet lines and roles are set at 16px.
- **Small** (400, 15px): footer links, entry links, back link, tabs.
- **Label** (JetBrains Mono 400, 13px, no tracking): dates, counts, skill triggers, shell commands.

### Named Rules
**The Lowercase Rule.** Every visible string is lowercase, including headings, buttons and data pulled from content (transformed when needed).

**The Mono-Is-Data Rule.** Mono appears only on values a machine might print: dates, counts, triggers, commands. Prose and labels never use it.

## Layout

A single centred column, `min(100% - 40px, 640px)`, top padding `clamp(56px, 14vh, 132px)` so the content sits a little above centre, and 96px at the bottom. There is no grid beyond the column, and screenshots inside entries use an equal-column grid (gap 12px, 4:3 crops) that collapses to one column on mobile.

Spacing runs on a loose 4px base: 8 / 12 / 16 between small parts, 28px vertical padding per entry, 32–48px between major blocks (lede to menu 44px, menu to links 32px, lede to entries 48px). A row's name and its date share one baseline (`space-between`). Under 520px the date drops below the name.

Hit areas are 44px minimum for every standalone link and button (36px for inline entry links, 30px for chain chips). Hover fills bleed past the column edge with negative margins (12px for rows, 10px for the back link, 16px for a targeted entry) so text stays on the column line while the fill extends outward.

**The Bleed Rule.** Interactive fills extend outward past the text with a matching negative margin; the text never moves off the column edge.

## Elevation & Depth

Fully flat. There are no box shadows for depth anywhere. Separation comes from 1px hairline rules, a 1px bordered panel for the install block, and lavender wash on hover. The only `box-shadow` in the build is an inset 2px lavender line marking the selected tab, which works as an underline rather than elevation. Screenshots get a 1px inset outline at 6% ink so white images keep an edge.

**The Flat Page Rule.** Nothing floats. If something needs separating, use a hairline rule or a wash, never a shadow.

**The one exception: the home glass terminal.** On a wide screen with a mouse (`min-width: 900px`, `hover: hover`, `pointer: fine`), the home page is a thick slab of lavender glass floating over a lavender liquid form, with real depth: 120px edge faces, a back face, a soft cast shadow. It is the only object on the site with elevation, and it never appears on inner pages or on touch screens.

**Leaving home, the liquid follows you.** Picking a page pours the terminal into the liquid (a macOS-style genie from wherever the slab is tilted), which swells and pops into droplets that float behind the page and dodge the cursor. The way home mirrors it: the part of the page in view pours into the liquid the same way while the droplets fly back into it, beside where the terminal will be; then the terminal pours back out of it (the genie, played backwards) and lands at its resting tilt, and the liquid glides back behind it. On the projects page each project gets most of a screen (the next one's name stays in sight, dimmed, and an index in the left margin shows where you are), and the droplets turn into see-through glass objects from the project in the middle of the screen, morphing straight from one project's object to the next: phones (stuntcam), little "live" screens (tm-switcher), and 74LS DIP chips (breadboard cpu). A frosted band behind the text column keeps the reading surface calm. All of it is desktop-with-a-mouse only; phones and tablets get the plain pages.

## Shapes

Small soft corners: 8px on row fills, the back link hover, targeted entries and screenshots; 10px on the one bordered panel; 2px on the block caret; full pills on chain chips (dashed border marks a step that is not a link). Rules are always 1px hairline. Arrows are drawn SVG at 16px viewBox, 1.6 stroke, round caps, sized to the text (0.82em): north-east for "opens elsewhere", left for back, right for "then".

## Components

### Menu Row (signature)
The home navigation. Full-width rows separated by hairlines, label on the left, a muted mono count on the right, 60px minimum height.
- **Rest:** ink label, 19px/500. The first row (resume) carries `lavender-ink` as the primary action.
- **Hover / Focus:** a lavender fill scales in from the left (300ms), a `>` caret opens in front of the label (260ms), and the count turns ink. Active deepens the fill slightly. Focus uses the fill, not an outline.

### Block Caret (signature)
A lavender block (0.5em × 0.92em, 2px radius) after every page heading. It blinks with a hard step (1.1s) on home only and holds still on inner pages.

### Underline Link
One link, two states depending on where it sits. Neither uses text-decoration; the underline is a lavender background line.
- **Standalone (drawn):** footer links, entry names, entry links. Ink (muted in the footer, `lavender-ink` in entry links), no line at rest; a 2px lavender underline draws left to right on hover/focus (260ms).
- **In running text (resting):** links inside a lede paragraph (the home intro's rheely, bibliocommons, stuntcam; the subpage intros' resume, github and repo links). Weight 500, full ink, a 1px lavender underline at rest that thickens to 2px on hover/focus (220ms). A link in prose is always visible as a link without relying on hover.

### Contact Links
Email, GitHub and LinkedIn under the home menu, each with a 15px one-colour icon in front of the label (a drawn envelope, the GitHub and LinkedIn marks), muted at rest. On hover the label draws its underline and the icon turns lavender. GitHub and LinkedIn keep the north-east arrow for "opens elsewhere".

### Back Link
Muted, 15px, 44px tall, top of every inner page. On hover it turns ink on a lavender wash and its left arrow nudges 3px back.

### Entry
The unit on /experiences, /projects and /skills: a hairline above, name (title) and mono date on one baseline, muted role beneath, then short soft-ink lines each led by an 8×2px lavender dash, then optional screenshots and lavender-ink links with north-east arrows. A deep-linked entry (`:target`) gets a lavender wash fading to transparent.

### Install Panel
A 1px hairline-bordered panel (10px radius) with a tab bar of muted 15px tabs (the selected one is ink with a 2px lavender underline), a lavender-ink "copy" button pushed right, and a mono command body with a lavender-ink `$` prompt. Arrow keys move between tabs.

### Chain Chips
Pill chips (30px, hairline border) linking the skills a pipeline runs, joined by right arrows. Hover takes a lavender border and wash; a step that belongs to the skill itself is dashed and muted.

### Glass Terminal (home, desktop only)
The home page's markup, shown as a terminal window made of thick lavender glass.
- **Front face:** the page itself on frosted glass (white at 66% to 46%, 22px backdrop blur, 170% saturation, 1px white border, 18px radius), with a title bar (three lavender dots, `avinav@uoft: ~`) and mono prompts in front of each block (`$ whoami`, `$ cat about.txt`, `$ ls ~/`, `$ contact --list`). A soft-light glare follows the cursor.
- **Thickness:** 120px. Four edge faces in a lavender gradient that deepens toward the back with a bright 3px front lip, plus a lavender back face. Built from CSS 3D transforms on the real DOM, so the text stays text: selectable, clickable, read by screen readers.
- **Motion:** rests nearly flat (rotateX 3deg, rotateY -7deg) and turns a few degrees toward the cursor (about ±4.5deg vertically and ±8deg horizontally) with a slow 8px float. Reduced motion holds the resting angle.
- **Behind it:** a glossy, iridescent lavender form (three.js, noise-displaced icosahedron) that keeps morphing and bulges toward the cursor. It is loaded only when the glass media query matches; phones and touch screens never download it. If WebGL fails, the glass sits on the white page.
- **Input line:** a real prompt. Typing anywhere on home lands in it; the menu row that enter would open lights up as you type, the rest of the suggestion shows in grey after the block caret, and tab takes it (again: the next one, from the strip above the line). `grep <word>` finds where something comes up in the work, projects and skills; `sudo hire avinav` pops the liquid and opens an email. Plain words work too ("resume", "java"). Output prints under the page in 13px mono and stays when you come back from a result. It is always a shortcut: everything it reaches is also a link. What it understands is in `src/components/commands.ts`.
- **Everywhere else** (phones, tablets, touch laptops in touch mode): the same markup renders as the plain page; the bar, prompts, faces and glare are hidden by CSS.

### Entrance
`.rise`: each block fades up 8px over 640ms with the shared ease (`cubic-bezier(0.22, 1, 0.36, 1)`), staggered 45ms per index and capped at six steps. Reduced motion removes the rise, the blink and the hover transitions.

## Do's and Don'ts

### Do:
- **Do** keep every page inside the single 640px column, starting a little above centre.
- **Do** use lavender as fill, line or caret, and `lavender-ink` whenever lavender has to be text.
- **Do** open every page with one lowercase display heading followed by the block caret.
- **Do** set dates, counts and commands in 13px JetBrains Mono, and everything else in Hanken Grotesk.
- **Do** separate items with 1px hairline rules and show hover with a fill or a drawn underline.
- **Do** give standalone links and buttons a 44px minimum hit area, with fills bleeding past the text.
- **Do** use the drawn SVG arrow set (ne / left / right) at text size for direction.

### Don't:
- **Don't** add a second hue, a gradient or a tinted surface beyond `lavender-wash`.
- **Don't** add drop shadows, cards or floating surfaces; the page is flat.
- **Don't** use capital letters in visible copy.
- **Don't** add more than one entrance per page or motion that runs without interaction (the exceptions are the home caret blink and, on desktop, the glass terminal's float, the liquid behind it, and the floating droplets on inner pages).
- **Don't** put a label or eyebrow above the page heading; the heading and caret open the page.
