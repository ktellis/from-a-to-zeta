import { Link } from "react-router-dom";
import { HeroSpiral } from "../visualizations/hero/HeroSpiral";
import "./HomePage.css";

export function HomePage() {
  return (
    <section className="home">
      <div className="home__top">
        <p className="home__eyebrow">From A to <span className="math home__zeta">ζ</span></p>
        <div className="home__links">
          <a href="#about">About</a>
          <span className="home__divider" aria-hidden="true" />
          <a href="#zeta">
            What is <span className="math">ζ(s)</span>?
          </a>
        </div>
      </div>

      <div className="home__hero">
        <h1 className="home__title">
          From A to <span className="math home__zeta">ζ</span>
        </h1>
        <p className="home__subtitle">
          A journey through complex analysis to the edge of one of mathematics’
          greatest mysteries.
        </p>

        <div className="home__viz">
          <HeroSpiral />
        </div>

        <Link to="/app/learn/complex-numbers" className="home__cta">
          <span className="home__cta-chevron" aria-hidden="true">
            ∨
          </span>
          <span>Start the journey</span>
        </Link>
      </div>

      <blockquote className="home__quote" id="about">
        <p>
          “The non-trivial zeros are where the beauty of{" "}
          <span className="math">ζ(s)</span> comes to life.”
        </p>
        <cite>— D. Hilbert</cite>
      </blockquote>

      <p className="home__note" id="zeta">
        Later lessons meet <span className="math">ζ(s)</span> directly. Begin
        with complex numbers—points and arrows in the plane.
      </p>
    </section>
  );
}
