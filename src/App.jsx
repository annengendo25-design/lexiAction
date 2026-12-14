import Dashboard from "./pages/Dashboard.jsx";
import WorkspaceTour from "./components/WorkspaceTour.jsx";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import Courses from "./pages/Courses.jsx";
import CourseDetails from "./pages/CourseDetails.jsx";
import StudyMaterial from "./StudyMaterial.jsx";
import AskMyNotes from "./AskMyNotes.jsx";
import { useEffect, useState } from "react";
import { BrowserRouter, NavLink, Navigate, Route, Routes } from "react-router";
import {
  BookOpen,
  LayoutDashboard,
  MessageSquare,
  Moon,
  Sun,
} from "lucide-react";

const navigation = [
  { to: "/", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/courses", label: "My Courses", Icon: BookOpen },
  { to: "/ask-my-notes", label: "Ask My Notes", Icon: MessageSquare },
];
function App({ userId }) {
  const [isDark, setIsDark] = useState(false);
  const [themeReady, setThemeReady] = useState(false);
  const [themeError, setThemeError] = useState("");
  useEffect(() => {
    const themeRef = doc(db, "users", userId, "settings", "theme");
    return onSnapshot(
      themeRef,
      (snapshot) => {
        setIsDark(snapshot.data()?.isDark === true);
        setThemeReady(true);
        setThemeError("");
      },
      () => {
        setThemeReady(false);
        setThemeError("Could not load your theme preference.");
      },
    );
  }, [userId]);
  async function toggleTheme() {
    setThemeReady(false);
    setThemeError("");
    try {
      const themeRef = doc(db, "users", userId, "settings", "theme");
      await setDoc(themeRef, { isDark: !isDark }, { merge: true });
    } catch {
      setThemeError("Could not save your theme.Try again.");
    } finally {
      setThemeReady(true);
    }
  }
  return (
    <BrowserRouter>
      <div
        className={`grid min-h-0 flex-1 md:grid-cols-[15rem_minmax(0,1fr)] ${
          isDark ? "bg-[#0A0F14] text-white" : "bg-cyan-50 text-[#062B33]"
        }`}
        style={{ colorScheme: isDark ? "dark" : "light" }}
      >
        <aside
          className={`border-b p-4 md:border-b-0 md:border-r flex flex-col
  md:sticky md:top-0 md:h-screen md:self-start md:overflow-y-auto ${
    isDark ? "border-slate-700 bg-[#141C23]" : "border-cyan-200 bg-white"
  }`}
        >
          <p className="text-xl font-bold">LexiAction</p>
          <nav
            aria-label="Main navigation"
            className="mt-4 flex flex-wrap gap-2 md:flex-col"
          >
            {navigation.map(({ to, label, Icon }) => (
              <NavLink
                data-tour={to}
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive
                      ? "bg-[#22E5FF] text-[#0A0F14]"
                      : "hover:bg-[#22E5FF]/15"
                  }`
                }
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                {label}
              </NavLink>
            ))}
          </nav>
          <button
            type="button"
            onClick={toggleTheme}
            disabled={!themeReady}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="grid size-11 place-items-center rounded-lg border border-current/20 hover:bg-cyan-400/15 focus-visible:outline-2 focus-visible:outline-offset-2 mt-4 self-start md:mt-auto"
          >
            {isDark ? (
              <Moon aria-hidden="true" className="size-5 text-[#22E5FF]" />
            ) : (
              <Sun aria-hidden="true" className="size-5 text-[#062B33]" />
            )}
          </button>
          {themeError && (
            <p role="alert" className="mt-2 text-sm">
              {themeError}
            </p>
          )}
          <WorkspaceTour key={userId} userId={userId} />
        </aside>
        <main className="min-w-0 p-4 sm:p-8">
          <Routes>
            <Route
              path="/"
              element={<Dashboard key={userId} userId={userId} />}
            ></Route>
            <Route
              path="/courses"
              element={<Courses key={userId} userId={userId} />}
            ></Route>
            <Route
              path="/courses/:courseId"
              element={<CourseDetails userId={userId} />}
            ></Route>
            <Route
              path="/courses/:courseId/materials/new"
              element={<StudyMaterial userId={userId} />}
            ></Route>
            <Route
              path="/ask-my-notes"
              element={<AskMyNotes key={userId} userId={userId} />}
            />
            <Route
              path="*"
              element={<Navigate to="/" replace></Navigate>}
            ></Route>
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
export default App;
