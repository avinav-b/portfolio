"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { complete, resolve } from "@/components/commands";
import { GLASS } from "@/components/glass-scene";

const HINT = "try resume, grep java or help";

// The home terminal's input line. Start typing anywhere on the page and it lands here.
//   tab / →    take the suggestion shown after the caret; tab again goes through the others (shift+tab: back)
//   ↑ / ↓      earlier commands
//   esc        empty the line; on an empty line, clear the output
// What you see is a drawn copy of the text (the block caret, the suggestion); the real input lies over it,
// see-through, so clicking, selecting, pasting and screen readers all work as in any text field.
// With nothing typed, it shows the command of the link under the pointer (`preview`) and, while a command runs, that
// command (`running`): see terminal.tsx.
export default function Prompt({
  running,
  preview,
  history,
  printed,
  exec,
  onAim,
}: {
  running: string | null;
  preview: string | null;
  history: { current: string[] };
  printed: boolean; // there is output to clear
  exec: (line: string) => void;
  onAim: (row: string | null) => void; // the menu row enter would go to
}) {
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [at, setAt] = useState(0); // where the caret is
  const [focused, setFocused] = useState(false);
  // going through the suggestions with tab: the list and the line as they were at the first tab, and which one is in
  // the line now
  const [cycle, setCycle] = useState<{ list: string[]; i: number; from: string } | null>(null);
  const past = useRef<{ i: number; draft: string } | null>(null); // where in the history, and the line left for it

  const list = useMemo(() => complete(value), [value]);
  const next = cycle ? null : list[0] ?? null;
  const atEnd = at === value.length;

  const put = (v: string) => {
    setValue(v);
    setAt(v.length);
    // (the browser leaves the real caret at the end of a value set for it)
  };
  const type = (v: string) => {
    setCycle(null);
    past.current = null;
    setValue(v);
    setAt(input.current?.selectionStart ?? v.length);
  };
  const submit = (line: string) => {
    setCycle(null);
    past.current = null;
    put("");
    exec(line);
  };

  const row = useMemo(() => {
    const a = resolve(value);
    return a.do === "go" ? a.dest.row ?? null : null;
  }, [value]);
  useEffect(() => {
    onAim(row);
  }, [row, onAim]);
  useEffect(() => () => onAim(null), [onAim]);

  // typing anywhere on the page types here: focus moves on the key's way down, so the letter itself lands in the line
  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      const el = input.current;
      if (!el || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      // (space scrolls and presses buttons; / and ' open quick find in firefox)
      if (e.key.length !== 1 || e.key === " " || e.key === "/" || e.key === "'") return;
      if ((e.target as Element | null)?.closest?.("input, textarea, select, [contenteditable]")) return;
      if (matchMedia(GLASS).matches) el.focus({ preventScroll: true });
    };
    // coming back to the page as it was left (the resume opens in this tab): an empty line
    const restored = (e: PageTransitionEvent) => {
      if (e.persisted) put("");
    };
    addEventListener("keydown", key);
    addEventListener("pageshow", restored);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("pageshow", restored);
    };
  }, []);

  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (value.trim()) submit(value);
    } else if (e.key === "Tab") {
      // (with nothing to suggest, tab moves on through the page as usual)
      if (cycle) {
        e.preventDefault();
        const n = cycle.list.length;
        const i = (cycle.i + (e.shiftKey ? n - 1 : 1)) % n;
        setCycle({ ...cycle, i });
        put(cycle.list[i]);
      } else if (!e.shiftKey && list.length) {
        e.preventDefault();
        // with only one, it is simply done: the next tab suggests from there
        if (list.length > 1) setCycle({ list, i: 0, from: value });
        put(list[0]);
      }
    } else if (e.key === "ArrowRight" && atEnd && next && !e.shiftKey) {
      e.preventDefault();
      put(next);
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const h = history.current;
      if (!h.length) return;
      e.preventDefault();
      const from = past.current ?? { i: h.length, draft: value };
      const i = Math.min(h.length, Math.max(0, from.i + (e.key === "ArrowUp" ? -1 : 1)));
      past.current = i === h.length ? null : { ...from, i };
      setCycle(null);
      put(i === h.length ? from.draft : h[i]);
    } else if (e.key === "Escape") {
      if (value) type("");
      else if (printed) exec("clear");
    }
  };

  // what the line shows: the text, and the rest of the suggestion in grey behind it
  const text = running ?? value;
  const idle = running === null && !value;
  let after = "";
  if (idle) after = preview ?? "";
  else if (running === null && atEnd && next) after = next.startsWith(value.toLowerCase()) ? next.slice(value.length) : `  → ${next}`;
  const caret = running !== null ? text.length : idle ? after.length : at;
  const under = running === null && !idle ? (text + after)[caret] : undefined;
  const shown = running === null && focused ? (cycle ? cycle.list : list) : [];
  const open = shown.length > 1;

  return (
    <div className="glass__prompt">
      <b aria-hidden="true">$</b>
      <span className="glass__line" aria-hidden="true">
        {text}
        {after && <span className="glass__ghost">{after}</span>}
        {idle && !after && <span className="glass__ghost glass__hint">{printed ? "esc to clear" : HINT}</span>}
        {/* (keyed, so it stays solid while you type and only blinks once you stop) */}
        <span key={`${text}|${caret}`} className="glass__caret" style={{ "--at": caret } as CSSProperties}>
          {under}
        </span>
      </span>
      <input
        ref={input}
        className="glass__input"
        type="text"
        role="combobox"
        aria-label="terminal: type a command, a page or something to search for"
        aria-expanded={open}
        aria-controls="prompt-options"
        aria-autocomplete="both"
        aria-activedescendant={open && cycle ? `prompt-option-${cycle.i}` : undefined}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={56} // (about what fits on the line)
        value={value}
        onChange={(e) => type(e.target.value)}
        onSelect={(e) => setAt(e.currentTarget.selectionStart ?? value.length)}
        onKeyDown={keys}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setCycle(null);
        }}
      />
      <ul id="prompt-options" className="glass__options" role="listbox" aria-label="suggestions" hidden={!open}>
        {open &&
          shown.map((line, i) => (
            <li
              key={line}
              id={`prompt-option-${i}`}
              role="option"
              aria-selected={cycle?.i === i}
              // (on the way down, so the input keeps its focus)
              onMouseDown={(e) => {
                e.preventDefault();
                if (e.button !== 0) return;
                setCycle(null);
                // "cd " and the like still need the rest typed; anything else is ready to run
                if (line.endsWith(" ")) put(line);
                else submit(line);
              }}
            >
              {short(line, cycle?.from ?? value)}
            </li>
          ))}
      </ul>
    </div>
  );
}

// a suggestion without the part all of them share: after "cd ", just the places
function short(line: string, value: string) {
  const space = value.trimStart().indexOf(" ");
  return space < 0 || !line.includes(" ") ? line.trim() : line.slice(line.indexOf(" ") + 1);
}
