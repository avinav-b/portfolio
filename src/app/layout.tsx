import type { Metadata, Viewport } from "next";
import "./globals.css";
import ThemeToggle from "@/components/theme-toggle";

const FONTS =
  "https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap";

export const metadata: Metadata = {
  metadataBase: new URL("https://avinav.dev"),
  title: "avinav bhandari",
  description:
    "avinav bhandari: co-founder of rheely, software engineer at bibliocommons, computer engineering at uoft until may 2027.",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    type: "website",
    title: "avinav bhandari",
    description:
      "i build software. co-founder of rheely, software engineer at bibliocommons, and the author of stuntcam.",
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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        <ThemeToggle />
        {children}
      </body>
    </html>
  );
}
