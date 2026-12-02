import Arrow from "@/components/arrow";
import { TermLink } from "@/components/terminal";

// back to home; on wide screens with a mouse it runs the merge transition
export default function Back() {
  return (
    <TermLink className="back rise" href="/" cmd="cd ~">
      <span className="caret">
        <Arrow dir="left" />
      </span>
      back
    </TermLink>
  );
}
