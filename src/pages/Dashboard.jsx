import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  deleteDoc,
  writeBatch,
} from "firebase/firestore";
import { Link } from "react-router";
import {
  Hand,
  CircleCheck,
  Flame,
  Clock3,
  TriangleAlert,
  Bell,
} from "lucide-react";
import { auth, db } from "../firebase";
const taskDateFormatter = new Intl.DateTimeFormat("en-KE", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
function formatTaskDate(date) {
  return taskDateFormatter.format(new Date(`${date}T00:00:00Z`));
}
function calculateStreak(tasks) {
  const completedDays = new Set(
    tasks
      .filter((task) => task.completed && task.completedAt)
      .map((task) => task.completedAt.toDate().toDateString()),
  );

  const day = new Date();
  let streak = 0;

  if (!completedDays.has(day.toDateString())) {
    day.setDate(day.getDate() - 1);
  }

  while (completedDays.has(day.toDateString())) {
    streak++;
    day.setDate(day.getDate() - 1);
  }

  return streak;
}
const rescheduleDailyLimit = 60;

function getNextStudyDate(date) {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

function planMissedSessions(tasks, todayDate) {
  const minutesByDate = new Map();
  const missed = [];

  for (const task of tasks) {
    if (task.completed || !task.scheduledDate) continue;

    if (task.scheduledDate < todayDate) {
      missed.push(task);
    } else {
      const plannedMinutes = minutesByDate.get(task.scheduledDate) ?? 0;
      minutesByDate.set(
        task.scheduledDate,
        plannedMinutes + (Number(task.minutes) || 0),
      );
    }
  }

  missed.sort((a, b) =>
    (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31"),
  );

  const updates = [];

  for (const task of missed) {
    const minutes = Number(task.minutes);
    if (
      !Number.isFinite(minutes) ||
      minutes <= 0 ||
      minutes > rescheduleDailyLimit
    ) {
      continue;
    }

    let date = todayDate;

    while ((minutesByDate.get(date) ?? 0) + minutes > rescheduleDailyLimit) {
      date = getNextStudyDate(date);
    }

    if (task.dueDate && date > task.dueDate) continue;

    updates.push({ id: task.id, scheduledDate: date });
    minutesByDate.set(date, (minutesByDate.get(date) ?? 0) + minutes);
  }

  return { updates, skipped: missed.length - updates.length };
}
export default function Dashboard({ userId }) {
  const [courses, setCourses] = useState(null);
  const [tasks, setTasks] = useState(null);
  const [courseFilter, setCourseFilter] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState(null);
  useEffect(() => {
    const coursesRef = collection(db, "users", userId, "courses");
    const tasksRef = collection(db, "users", userId, "tasks");
    function handleLoadError(error) {
      console.error("Could not load the dashboard:", error);
      setLoadError("Could not load your dashboard.Refresh to try again.");
    }
    const unsubscribeCourses = onSnapshot(
      query(coursesRef, orderBy("name")),
      (snapshot) => {
        setCourses(
          snapshot.docs.map((item) => ({
            ...item.data(),
            id: item.id,
          })),
        );
      },
      handleLoadError,
    );
    const unsubscribeTasks = onSnapshot(
      query(tasksRef, orderBy("createdAt", "desc")),
      (snapshot) => {
        setTasks(
          snapshot.docs.map((item) => ({
            ...item.data(),
            id: item.id,
          })),
        );
      },
      handleLoadError,
    );
    return () => {
      unsubscribeCourses();
      unsubscribeTasks();
    };
  }, [userId]);
  async function handleAddTask(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = data.get("title").trim();
    const courseId = data.get("courseId");
    const dueDate = data.get("dueDate");
    if (!title || !courses.some((course) => course.id === courseId)) {
      setMessage({ error: true, text: "Enter a task and choose a course." });
      return;
    }
    setIsSaving(true);
    setMessage(null);
    try {
      await addDoc(collection(db, "users", userId, "tasks"), {
        title,
        courseId,
        dueDate: dueDate || null,
        completed: false,
        createdAt: serverTimestamp(),
      });
      form.reset();
      setCourseFilter("");
      setMessage({ error: false, text: "Task added." });
    } catch (error) {
      console.error("Could not add task:", error);
      setMessage({ error: true, text: "Could not save the task.Try again." });
    } finally {
      setIsSaving(false);
    }
  }
  async function toggleTask(task) {
    setUpdatingTaskId(task.id);
    setMessage(null);
    try {
      await updateDoc(doc(db, "users", userId, "tasks", task.id), {
        completed: !task.completed,
        completedAt: !task.completed ? serverTimestamp() : null,
      });
    } catch (error) {
      console.error("Could not update task:", error);
      setMessage({ error: true, text: "Could not update the task.Try again." });
    } finally {
      setUpdatingTaskId(null);
    }
  }
  async function handleDeleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    setUpdatingTaskId(task.id);
    setMessage(null);
    try {
      await deleteDoc(doc(db, "users", userId, "tasks", task.id));
    } catch (error) {
      console.error("Could not delete the task:", error);
      setMessage({
        error: true,
        text: "Could not delete the task. Try again.",
      });
    } finally {
      setUpdatingTaskId(null);
    }
  }
  const currentHour = new Date().getHours();

  const greeting =
    currentHour < 12
      ? "Good morning"
      : currentHour < 18
        ? "Good afternoon"
        : "Good evening";

  const user = auth.currentUser;

  const firstName =
    user?.displayName?.trim().split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "Student";

  const formattedName = firstName.charAt(0).toUpperCase() + firstName.slice(1);
  if (loadError) return <p role="alert">{loadError}</p>;
  if (courses === null || tasks === null) {
    return <p role="status">Loading dashboard....</p>;
  }
  const streak = calculateStreak(tasks);
  const today = new Date();
  const todayDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
  const hasMissedSessions = tasks.some(
    (task) =>
      !task.completed && task.scheduledDate && task.scheduledDate < todayDate,
  );

  async function handleRescheduleMissedSessions() {
    if (isSaving || updatingTaskId !== null) return;

    const { updates, skipped } = planMissedSessions(tasks, todayDate);

    if (!updates.length) {
      setMessage({
        error: true,
        text: "No missed sessions fit within 60 minutes per day and their due dates.",
      });
      return;
    }

    setIsSaving(true);
    setMessage(null);

    try {
      const batch = writeBatch(db);

      for (const { id, scheduledDate } of updates) {
        batch.update(doc(db, "users", userId, "tasks", id), { scheduledDate });
      }

      await batch.commit();

      const moved =
        updates.length === 1
          ? "1 session rescheduled."
          : `${updates.length} sessions rescheduled.`;

      setMessage({
        error: false,
        text: skipped
          ? `${moved} ${skipped} could not fit and stayed on their original dates.`
          : moved,
      });
    } catch (error) {
      console.error("Could not reschedule study sessions:", error);
      setMessage({
        error: true,
        text: "Could not reschedule sessions. Try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.completed).length;
  const overdueTasks = tasks.filter(
    (task) => !task.completed && task.dueDate && task.dueDate < todayDate,
  ).length;
  const todaySessions = tasks.filter(
    (task) => !task.completed && task.scheduledDate === todayDate,
  );
  const studyMinutes = todaySessions.reduce(
    (total, task) => total + (Number(task.minutes) || 0),
    0,
  );
  const progress =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
  const courseNames = new Map(
    courses.map((course) => [course.id, course.name]),
  );
  const visibleTasks = tasks
    .filter((task) => !courseFilter || task.courseId === courseFilter)
    .sort((first, second) => {
      if (first.completed !== second.completed) return first.completed ? 1 : -1;
      return (first.dueDate ?? "9999-12-31").localeCompare(
        second.dueDate ?? "9999-12-31",
      );
    });
  return (
    <section className="w-full max-w-6xl">
      <h1 className="flex items-center gap-3 text-3xl font-bold">
        {greeting}, {formattedName}!
        <Hand aria-hidden="true" className="size-7 text-cyan-500" />
      </h1>

      <p className="mt-2 flex items-center gap-2 text-sm opacity-80">
        {tasks.filter((task) => !task.completed).length === 0 ? (
          <>
            <CircleCheck aria-hidden="true" className="size-5 text-green-500" />
            You are all caught up!
          </>
        ) : (
          `You have ${tasks.filter((task) => !task.completed).length} unfinished tasks.`
        )}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-current/15 p-4">
          <div className="flex items-center gap-2">
            <Clock3 aria-hidden="true" className="size-5 text-cyan-500" />
            <span className="text-sm font-medium">Study time remaining</span>
          </div>
          <p className="mt-3 text-2xl font-bold">{studyMinutes} min</p>
        </div>

        <div className="rounded-xl border border-current/15 p-4">
          <div className="flex items-center gap-2">
            <CircleCheck aria-hidden="true" className="size-5 text-green-500" />
            <span className="text-sm font-medium">Completed tasks</span>
          </div>
          <p className="mt-3 text-2xl font-bold">
            {completedTasks}/{totalTasks}
          </p>
        </div>

        <div className="rounded-xl border border-current/15 p-4">
          <div className="flex items-center gap-2">
            <TriangleAlert aria-hidden="true" className="size-5 text-red-500" />
            <span className="text-sm font-medium">Overdue tasks</span>
          </div>
          <p className="mt-3 text-2xl font-bold">{overdueTasks}</p>
        </div>

        <div className="rounded-xl border border-current/15 p-4">
          <div className="flex items-center gap-2">
            <Flame aria-hidden="true" className="size-5 text-orange-500" />
            <span className="text-sm font-medium">Study streak</span>
          </div>
          <p className="mt-3 text-2xl font-bold">
            {streak} {streak === 1 ? "day" : "days"}
          </p>
        </div>
      </div>
      {todaySessions.length > 0 && (
        <p
          role="status"
          className="mt-6 flex items-center gap-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-sm"
        >
          <Bell
            aria-hidden="true"
            className="size-5 shrink-0 text-cyan-600"
          ></Bell>
          <span>
            {todaySessions.length === 1
              ? "You have 1 study session left today."
              : `You have ${todaySessions.length} study sessions left today.`}
          </span>
        </p>
      )}
      {hasMissedSessions && (
        <button
        type="button"
        onClick={handleRescheduleMissedSessions}
        disabled={isSaving || updatingTaskId !== null}
        className="mt-4 rounded-lg border border-current/25 px-4 py-2 text-sm font-semibold hover:bg-cyan-500/10 disabled:opacity-60">
          Reschedule missed sessions
        </button>
      )}
      <div className="mt-6 rounded-xl border border-current/15 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Overall Progress</h2>

          <span className="text-sm font-semibold">{progress}%</span>
        </div>

        <div
          role="progressbar"
          aria-label="Overall study progress"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-3 overflow-hidden rounded-full bg-cyan-500/15"
        >
          <div
            className="h-full rounded-full bg-cyan-500 transition-all duration-500 motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="mt-3 text-sm opacity-75">
          {totalTasks === 0
            ? "Add your first task to start tracking progress."
            : progress === 100
              ? "All tasks completed. Great work!"
              : `${totalTasks - completedTasks} tasks remaining`}
        </p>
      </div>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 lg:col-start-2 lg:row-start-1">
          {courses.length === 0 ? (
            <div className="rounded-xl border border-current/15 p-5">
              <h2 className="text-lg font-semibold">Get started</h2>

              <p className="mt-2 text-sm opacity-80">
                Create your first course to start tracking study tasks.
              </p>

              <Link
                to="/courses"
                className="mt-4 inline-flex rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] hover:bg-cyan-300"
              >
                Add Course
              </Link>
            </div>
          ) : (
            <form
              className="rounded-xl border border-current/15 p-5"
              onSubmit={handleAddTask}
            >
              <fieldset disabled={isSaving} className="grid gap-4">
                <legend className="mb-3 text-lg font-semibold">
                  Add a study task
                </legend>
                <label className="grid gap-1">
                  Task
                  <input
                    name="title"
                    required
                    maxLength={160}
                    className="rounded-lg border p-2"
                  />
                </label>
                <label className="grid gap-1">
                  Course
                  <select
                    name="courseId"
                    className="rounded-lg border p-2"
                    required
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Choose a course
                    </option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1">
                  Due date(optional)
                  <input
                    type="date"
                    name="dueDate"
                    className="rounded-lg border p-2"
                  />
                </label>
                <button
                  type="submit"
                  className="justify-self-start rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] disabled:opacity-60"
                >
                  {isSaving ? "Saving...." : "Add Task"}
                </button>
              </fieldset>
            </form>
          )}
          {message && (
            <p role={message.error ? "alert" : "status"} className="mt-3">
              {message.text}
            </p>
          )}
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Study Tasks</h2>
            <label className="flex flex-wrap items-center gap-2">
              Filter by course
              <select
                className="rounded-lg border p-2"
                value={courseFilter}
                onChange={(event) => setCourseFilter(event.target.value)}
              >
                <option value="">All courses</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {visibleTasks.length === 0 ? (
            <p className="mt-4">
              {courseFilter
                ? "No task for this course."
                : "No study tasks yet."}
            </p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {visibleTasks.map((task) => (
                <li key={task.id} className="rounded-lg border p-4">
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      disabled={updatingTaskId !== null}
                      onChange={() => toggleTask(task)}
                    />
                    <span className={task.completed ? "line-through" : ""}>
                      {task.title}
                    </span>
                  </label>
                  <p className="mt-1 text-sm">
                    {courseNames.get(task.courseId) ?? "Course unavailable"}
                  </p>
                  {(task.scheduledDate || task.minutes > 0 || task.dueDate) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      {task.scheduledDate && (
                        <span className="rounded-md bg-cyan-500/15 px-2.5 py-1 font-medium">
                          Study{" "}
                          <time dateTime={task.scheduledDate}>
                            {formatTaskDate(task.scheduledDate)}
                          </time>
                        </span>
                      )}

                      {task.minutes > 0 && (
                        <span className="rounded-md border border-current/20 px-2.5 py-1 font-medium">
                          {task.minutes} min
                        </span>
                      )}

                      {task.dueDate && (
                        <span className="rounded-md bg-amber-400/25 px-2.5 py-1 font-medium">
                          Due{" "}
                          <time dateTime={task.dueDate}>
                            {formatTaskDate(task.dueDate)}
                          </time>
                        </span>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteTask(task)}
                    disabled={updatingTaskId !== null}
                    className="mt-3 rounded-lg border border-current/25 px-3 py-1.5 text-sm font-medium hover:bg-red-500/10 disabled:opacity-60"
                  >
                    Delete task
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
