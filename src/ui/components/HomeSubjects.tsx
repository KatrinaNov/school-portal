import { useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { CLASS_GROUPS, groupHasContent, subjectIsOpen } from "../../content/catalog";
import { paths } from "../../content/paths";
import { SubjectBadge } from "./SubjectBadge";

const classes = CLASS_GROUPS.filter(groupHasContent);
const subjectOrder = ["math", "history", "english"];

export function SubjectTabs() {
  const [active, setActive] = useState(
    Math.max(
      0,
      classes.findIndex((g) => g.id === "6")
    )
  );
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    let next = active;
    if (e.key === "ArrowRight") next = (active + 1) % classes.length;
    else if (e.key === "ArrowLeft") next = (active + classes.length - 1) % classes.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = classes.length - 1;
    else return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <>
      <div className="cosmic-tabs" role="tablist" aria-label="Классы">
        {classes.map((g, i) => (
          <button
            key={g.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${g.id}`}
            aria-selected={i === active}
            aria-controls={`panel-${g.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={onKey}
          >
            {g.name}
          </button>
        ))}
      </div>
      {classes.map((g, i) => {
        const subjects = g.subjects.filter(subjectIsOpen).sort((a, b) => {
          const rank = (id: string) =>
            subjectOrder.includes(id) ? subjectOrder.indexOf(id) : subjectOrder.length;
          return rank(a.id) - rank(b.id);
        });
        return (
          <div
            key={g.id}
            role="tabpanel"
            id={`panel-${g.id}`}
            aria-labelledby={`tab-${g.id}`}
            hidden={i !== active}
            tabIndex={0}
          >
            <div className="cosmic-subjects">
              {subjects.map((s) => (
                <Link key={s.id} className="cosmic-subject" to={paths.subject(g, s)}>
                  <span className="cosmic-subject-art">
                    <SubjectBadge icon={s.icon} />
                  </span>
                  <span className="cosmic-subject-name">{s.name}</span>
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}
