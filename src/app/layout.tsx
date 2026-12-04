import type { Metadata, Viewport } from "next";
import "./globals.css";
import { FONT_FACES } from "@/components/fonts";
import ThemeToggle from "@/components/theme-toggle";


export const metadata: Metadata = {
  metadataBase: new URL("https://avinav.dev"),
  title: "avinav bhandari · software engineer",
  description:
    "avinav bhandari: software engineer at bibliocommons, co-founder of rheely, computer engineering at uoft until may 2027.",
  icons: { icon: "/favicon.svg" },
  // the preview image is app/opengraph-image.png (the glass terminal); x uses it too
  twitter: { card: "summary_large_image", title: "avinav bhandari · software engineer" },
  openGraph: {
    type: "website",
    title: "avinav bhandari · software engineer",
    description:
      "i build software. software engineer at bibliocommons, co-founder of rheely, and the author of stuntcam.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0a12" },
  ],
};

// runs before the first paint, so a page someone switched to dark never flashes white
const THEME = `try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
        {/* the two typefaces, from this site, fetched with the page rather than once the css asks (fonts.ts) */}
        {FONT_FACES.map((f) => (
          <link key={f.src} rel="preload" href={f.src} as="font" type="font/woff2" crossOrigin="" />
        ))}
      </head>
      <body>
        <ThemeToggle />
        {children}
      </body>
    </html>
  );
}
