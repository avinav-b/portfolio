import type { Metadata } from "next";
import SkillsPage from "@/components/skills-page";

export const metadata: Metadata = {
  title: "agent skills i use · avinav bhandari",
  description: "the five agent skills avinav runs his coding agents with, from dig-deep investigations to pr reviews by fresh critics.",
};

export default function Page() {
  return <SkillsPage />;
}
