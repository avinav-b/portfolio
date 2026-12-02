"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Redirect from "@/components/redirect";

// Old route, still linked from printed resumes: /work?tab=projects&scrollTo=<id>.
const OLD_IDS: Record<string, string> = { draftparty1: "draftparty", draftparty2: "draftparty" };

function WorkRedirect() {
  const params = useSearchParams();
  const base = params.get("tab") === "projects" ? "/projects" : "/experiences";
  const id = params.get("scrollTo");
  return <Redirect to={id ? `${base}#${OLD_IDS[id] ?? id}` : base} />;
}

export default function WorkPage() {
  return (
    <Suspense fallback={null}>
      <WorkRedirect />
    </Suspense>
  );
}
