"use client";

import { useEffect, useRef, useState } from "react";
import { SKILL_INSTALLS } from "@/content";

export default function Install() {
  const [tab, setTab] = useState(0);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const current = SKILL_INSTALLS[tab];
  const select = (i: number, focus = false) => {
    setTab(i);
    setCopied(false);
    if (focus) tabs.current[i]?.focus();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(current.lines.join("\n"));
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1400);
    } catch {
      // The clipboard can be blocked; the commands stay selectable.
    }
  };

  return (
    <div className="install rise" style={{ "--i": 3 } as React.CSSProperties}>
      <div className="install__bar" role="tablist" aria-label="your agent">
        {SKILL_INSTALLS.map((inst, i) => (
          <button
            key={inst.agent}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            id={`inst-tab-${i}`}
            type="button"
            role="tab"
            className="install__tab"
            aria-selected={i === tab}
            aria-controls="inst-panel"
            tabIndex={i === tab ? 0 : -1}
            onClick={() => select(i)}
            onKeyDown={(e) => {
              const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
              if (!step) return;
              e.preventDefault();
              select((i + step + SKILL_INSTALLS.length) % SKILL_INSTALLS.length, true);
            }}
          >
            {inst.agent}
          </button>
        ))}
        <button type="button" className="install__copy" onClick={copy} aria-live="polite">
          {copied ? "copied" : "copy"}
        </button>
      </div>
      <pre className="install__body mono" id="inst-panel" role="tabpanel" aria-labelledby={`inst-tab-${tab}`}>
        {current.lines.map((line) => (
          <div key={line}>
            <span className="p" aria-hidden="true">
              ${" "}
            </span>
            {line}
          </div>
        ))}
      </pre>
    </div>
  );
}
