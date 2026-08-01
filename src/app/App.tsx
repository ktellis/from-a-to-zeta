import { BrowserRouter, Navigate, Route, Routes, useParams } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { HomePage } from "../pages/HomePage";
import { LandingPage } from "../pages/LandingPage";
import { LessonPage } from "../pages/LessonPage";

function LegacyLearnRedirect() {
  const { slug } = useParams();
  return <Navigate to={`/app/learn/${slug ?? "complex-numbers"}`} replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/app" element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="learn/:slug" element={<LessonPage />} />
        </Route>
        <Route path="/learn/:slug" element={<LegacyLearnRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
