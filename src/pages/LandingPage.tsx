import { Link } from "react-router-dom";
import { CriticalLineZetaPath } from "../visualizations/zeta-critical-line/CriticalLineZetaPath";
import "./LandingPage.css";

export function LandingPage() {
  return (
    <div className="landing">
      <header className="landing__top">
        <Link to="/" className="landing__brand">
          From A to <span className="math landing__zeta">ζ</span>
        </Link>
        <nav className="landing__links" aria-label="Landing">
          <a href="#begin">About</a>
          <span className="landing__divider" aria-hidden="true" />
          <a href="#begin">
            What is <span className="math">ζ(s)</span>?
          </a>
        </nav>
      </header>

      <div className="landing__hero">
        <div className="landing__copy">
          <h1 className="landing__title">
            <span className="landing__title-line">Journey through</span>
            <span className="landing__title-line">
              the <span className="landing__zeta-word">zeta</span> function
            </span>
          </h1>
          <p className="landing__lede">
            From the basics to the Riemann Hypothesis—explore one of
            mathematics’ deepest mysteries.
          </p>
          <Link to="/app" className="landing__begin" id="begin">
            Begin the journey
            <span className="landing__begin-arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>

        <div className="landing__viz">
          <CriticalLineZetaPath />
        </div>
      </div>
    </div>
  );
}
