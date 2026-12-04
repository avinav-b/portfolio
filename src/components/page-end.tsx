import Link from "next/link";
import { RESUME_HREF, SOCIALS } from "@/content";
import Arrow from "@/components/arrow";
import { GitHubIcon, LinkedInIcon, MailIcon } from "@/components/icons";

// The end of every page: the other pages, then the resume and how to reach me, so a reader who gets to the bottom
// never has to go back up and round through home. The email address is written out, to copy.
const PAGES = [
  { href: "/why", label: "why hire me" },
  { href: "/experiences", label: "experience" },
  { href: "/projects", label: "things i've built" },
  { href: "/skills", label: "agent skills" },
];

export default function PageEnd({ current }: { current: string }) {
  const email = SOCIALS.email.href.replace("mailto:", "");
  return (
    <footer className="page-end">
      <p className="page-end__more">
        <span className="mono">more:</span>
        {PAGES.filter((p) => p.href !== current).map((p) => (
          <Link key={p.href} className="ul" href={p.href}>
            {p.label}
          </Link>
        ))}
      </p>
      <p className="links">
        <a className="ul" href={RESUME_HREF}>
          resume
          <Arrow />
        </a>
        <a className="ul" href={SOCIALS.email.href}>
          <MailIcon />
          {email}
        </a>
        <a className="ul" href={SOCIALS.github.href} target="_blank" rel="noopener noreferrer">
          <GitHubIcon />
          github
          <Arrow />
        </a>
        <a className="ul" href={SOCIALS.linkedin.href} target="_blank" rel="noopener noreferrer">
          <LinkedInIcon />
          linkedin
          <Arrow />
        </a>
      </p>
    </footer>
  );
}
