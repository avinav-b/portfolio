"use client";

import { useEffect } from "react";

// The site is a static export, so old routes redirect in the page.
export default function Redirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);

  return (
    <main className="redirect">
      <meta httpEquiv="refresh" content={`0; url=${to}`} />
      <a className="ul" href={to}>
        taking you there…
      </a>
    </main>
  );
}
