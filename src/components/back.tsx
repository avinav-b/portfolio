"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Arrow from "@/components/arrow";
import { TermLink, usePrevPage } from "@/components/terminal";

// Back to the page you came from on this site, where you left it (the browser's back keeps the scroll); home if
// you came straight here. Back to home runs the transition home (terminal.tsx); back to another page is a plain
// page change, like the links at the foot of each page.
export default function Back() {
  const prev = usePrevPage();
  const router = useRouter();
  const label = (
    <>
      <span className="caret">
        <Arrow dir="left" />
      </span>
      back
    </>
  );
  if (!prev || prev === "/")
    return (
      <TermLink className="back rise" href="/" cmd="cd ~" back={prev === "/"}>
        {label}
      </TermLink>
    );
  return (
    <Link
      className="back rise"
      href={prev}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        router.back();
      }}
    >
      {label}
    </Link>
  );
}
