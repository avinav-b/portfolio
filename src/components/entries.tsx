import type { CSSProperties } from "react";
import type { Entry } from "@/content";
import Arrow from "@/components/arrow";

// One list for work and projects: name and dates on a line, the role under it, then a few short lines.
// `scenes`: each entry gets a screen of its own on wide screens, and says what the floating droplets become
// while it is in view (ProjectForms).
export default function Entries({ items, start = 0, scenes = false }: { items: Entry[]; start?: number; scenes?: boolean }) {
  return (
    <ol className={scenes ? "entries entries--scenes" : "entries"}>
      {items.map((e, i) => (
        <li
          key={e.id}
          id={e.id}
          className="entry rise"
          style={{ "--i": start + i } as CSSProperties}
          data-form={scenes ? e.form : undefined}
        >
          <div className="entry__head">
            <h2 className="entry__name">
              {e.href ? (
                <a className="ul" href={e.href} target="_blank" rel="noopener noreferrer">
                  {e.name}
                </a>
              ) : (
                e.name
              )}
            </h2>
            <span className="entry__dates mono">{e.dates}</span>
          </div>
          <p className="entry__role">{e.role}</p>
          <ul className="entry__points">
            {e.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          {e.images && (
            <div
              className={`entry__shots entry__shots--${e.images.length}`}
              style={{ "--n": e.images.length } as CSSProperties}
            >
              {e.images.map((im) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={im.src} src={im.src} alt={im.alt} width={im.width} height={im.height} loading="lazy" />
              ))}
            </div>
          )}
          {e.links && (
            <p className="entry__links">
              {e.links.map((l) => (
                <a key={l.href} className="ul" href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label}
                  <Arrow />
                </a>
              ))}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
