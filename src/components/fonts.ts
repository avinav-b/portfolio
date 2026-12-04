// The site's two typefaces, served from this site (public/fonts), not from Google: no other server to reach before
// the words can show. Each is one variable file covering the weights used (400-600), latin only. SIL Open Font
// License. globals.css declares them for the page; genie.ts inlines them into its snapshots of the terminal.
export const FONT_FACES = [
  { family: "Hanken Grotesk", src: "/fonts/hanken-grotesk-latin.woff2" },
  { family: "JetBrains Mono", src: "/fonts/jetbrains-mono-latin.woff2" },
];
