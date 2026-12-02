import type { ReactNode } from "react";
import { TerminalShell } from "@/components/terminal";

// Home and the pages that live inside the glass terminal share this layout, so the terminal (and the liquid
// behind it) stays mounted while the page inside it changes.
export default function TerminalLayout({ children }: { children: ReactNode }) {
  return <TerminalShell>{children}</TerminalShell>;
}
