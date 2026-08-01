import { Link, useParams } from "react-router-dom";
import { getLessonBySlug } from "../content/curriculum";
import { Playground } from "../app/Playground";
import "./LessonPage.css";

export function LessonPage() {
  const { slug = "" } = useParams();
  const lesson = getLessonBySlug(slug);

  if (!lesson) {
    return (
      <section className="lesson lesson--missing">
        <h1>Lesson not found</h1>
        <p>
          That path is not in the curriculum yet.{" "}
          <Link to="/app">Return home</Link>
        </p>
      </section>
    );
  }

  if (lesson.slug === "complex-numbers") {
    return (
      <section className="lesson">
        <Playground embedded />
      </section>
    );
  }

  return (
    <section className="lesson lesson--placeholder">
      <p className="lesson__number">{lesson.number}</p>
      <h1>{lesson.title}</h1>
      <p className="lesson__desc">{lesson.description}</p>
      <p className="lesson__status">
        Status: <strong>{lesson.status}</strong> — interactive lesson coming
        next.
      </p>
      <Link to="/app/learn/complex-numbers" className="lesson__link">
        Open 01 Complex Numbers →
      </Link>
    </section>
  );
}
