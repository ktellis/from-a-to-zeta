import { NavLink } from "react-router-dom";
import { curriculumSections } from "../../content/curriculum";
import "./Sidebar.css";

function LessonTitle({ title }: { title: string }) {
  if (!title.includes("ζ")) return <>{title}</>;
  const [before, after] = title.split("ζ");
  return (
    <>
      {before}
      <span className="math">ζ</span>
      {after}
    </>
  );
}

export function Sidebar() {
  return (
    <aside className="sidebar" aria-label="Table of contents">
      <NavLink to="/app" className="sidebar__brand" end>
        <span className="sidebar__brand-a">A</span>
        <span className="sidebar__brand-to"> to </span>
        <span className="sidebar__brand-zeta math">ζ</span>
      </NavLink>

      <nav className="sidebar__nav">
        {curriculumSections.map((section) => (
          <div key={section.id} className="sidebar__section">
            <p className="sidebar__section-title">{section.title}</p>
            <ul>
              {section.lessons.map((lesson) => (
                <li key={lesson.id}>
                  <NavLink
                    to={`/app/learn/${lesson.slug}`}
                    className={({ isActive }) =>
                      isActive ? "sidebar__link is-active" : "sidebar__link"
                    }
                  >
                    <span className="sidebar__num">{lesson.number}</span>
                    <span className="sidebar__label">
                      <LessonTitle title={lesson.title} />
                    </span>
                    <span className="sidebar__dot" aria-hidden="true" />
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <footer className="sidebar__footer">
        <div className="sidebar__mark" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="28" height="28">
            <circle cx="24" cy="24" r="10" fill="none" stroke="currentColor" strokeWidth="1" />
            <circle cx="24" cy="24" r="4" fill="none" stroke="currentColor" strokeWidth="1" />
            <path
              d="M24 4v8M24 36v8M4 24h8M36 24h8M9 9l6 6M33 33l6 6M39 9l-6 6M15 33l-6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
          </svg>
        </div>
        <p>
          One step at a time. From A to <span className="math">ζ</span>.
        </p>
      </footer>
    </aside>
  );
}
