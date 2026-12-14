import { useState } from "react";
import { db } from "./firebase";
import {
  collection,
  doc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
function getTaskSuggestions(plan) {
  const suggestions = [];
  let section = "";
  for (const line of plan.split("\n")) {
    const cleaned = line.trim().replace(/[*#]/g, "").trim();
    const heading = cleaned.replace(/:$/, "").trim().toLowerCase();
    if (heading === "assigned work" || heading === "suggested revision") {
      section = heading;
      continue;
    }
    if (heading === "summary" || heading === "questions for class") {
      section = "";
      continue;
    }
    const bullet = cleaned.match(/^(?:[-•]|\d+[.)])\s+(.+)$/);
    if (!section || !bullet) continue;
    const title = bullet[1].trim();
    if (
      /^(?:deadline\b|due date\b|none\b|no (?:assigned work|revision tasks)\b|n\/a\b)/i.test(
        title,
      )
    ) {
      continue;
    }
    const duration = title.match(/\[(\d{1,3})\s*min\]\s*$/i);
    suggestions.push({
      title: title.replace(/\s*\[\d{1,3}\s*min\]\s*$/i, "").slice(0, 160),
      minutes: duration ? Math.min(120, Math.max(5, Number(duration[1]))) : 20,
      category:
        section === "assigned work" ? "Assigned work" : "Suggested revision",
    });
  }
  return suggestions;
}
function scheduleSessions(tasks, startDate, dailyMinutes, examDate) {
  const sessions = [];
  const day = new Date(`${startDate}T00:00:00Z`);
  let available = dailyMinutes;
  for (const task of tasks) {
    let remaining = task.minutes;
    while (remaining > 0) {
      const scheduledDate = day.toISOString().slice(0, 10);
      if (
        (examDate && scheduledDate >= examDate) ||
        (task.dueDate && scheduledDate > task.dueDate)
      ) {
        throw new Error(
          "The selected tasks do not fit before their deadlines or exam.Start earlier or increase your daily study time.",
        );
      }
      const minutes = Math.min(remaining, available);
      sessions.push({ ...task, scheduledDate, minutes });
      remaining -= minutes;
      available -= minutes;
      if (available === 0) {
        day.setUTCDate(day.getUTCDate() + 1);
        available = dailyMinutes;
      }
    }
  }
  return sessions;
}
export default function SaveStudyPlanTasks({ plan, userId, courseId }) {
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [savedIndexes, setSavedIndexes] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const suggestions = getTaskSuggestions(plan);
  function previewSchedule(event) {
    event.preventDefault();
    setMessage(null);
    setSchedule([]);
    const data = new FormData(event.currentTarget);
    const selected = data.getAll("selected").map(Number);
    const startDate = String(data.get("startDate") ?? "");
    const examDate = String(data.get("examDate") ?? "");
    const dailyMinutes = Number(data.get("dailyMinutes"));
    if (
      !selected.length ||
      !startDate ||
      dailyMinutes < 15 ||
      dailyMinutes > 240
    ) {
      setMessage({
        error: true,
        text: "Select tasks,choose a start date,and enter 15-240 minutes per day.",
      });
      return;
    }
    const tasks = selected.map((index) => ({
      index,
      title: String(data.get(`title-${index}`) ?? "").trim(),
      dueDate: data.get(`date-${index}`) || null,
      minutes: suggestions[index].minutes,
    }));
    if (tasks.some((task) => !task.title)) {
      setMessage({
        error: true,
        text: "Enter a title for each selected task.",
      });
      return;
    }
    try {
      setSchedule(scheduleSessions(tasks, startDate, dailyMinutes, examDate));
    } catch (error) {
      setMessage({ error: true, text: error.message });
    }
  }
  async function saveSchedule() {
    if (!schedule.length || isSaving) return;
    setIsSaving(true);
    setMessage(null);
    try {
      const batch = writeBatch(db);
      const tasksRef = collection(db, "users", userId, "tasks");
      for (const { index, ...session } of schedule) {
        batch.set(doc(tasksRef), {
          ...session,
          courseId,
          completed: false,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setSavedIndexes((previous) => [
        ...new Set([...previous, ...schedule.map((session) => session.index)]),
      ]);
      setMessage({
        error: false,
        text: `${schedule.length} study sessions saved to Dashboard.`,
      });
      setSchedule([]);
    } catch (error) {
      console.error("Could not save study sessions:", error);
      setMessage({
        error: true,
        text: "Could not save the sessions.Try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }
  if (suggestions.length === 0) {
    return (
      <p className="mt-4 text-sm">
        No task suggestions were found in this plan.Try generating it.
      </p>
    );
  }
  return (
    <form
      onSubmit={previewSchedule}
      onChange={() => setSchedule([])}
      className="mt-6"
    >
      <fieldset disabled={isSaving} className="grid min-w-0 gap-3">
        <legend className="mb-2 font-semibold">Choose tasks to save</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1">
            Start date
            <input
              type="date"
              name="startDate"
              required
              className="rounded-lg border p-2"
            />
          </label>
          <label className="grid gap-1">
            Minutes per day
            <input
              type="number"
              name="dailyMinutes"
              min="15"
              max="240"
              defaultValue="30"
              required
              className="rounded-lg border p-2"
            />
          </label>
          <label className="grid gap-1">
            Exam date(optional)
            <input
              type="date"
              name="examDate"
              className="rounded-lg border p-2"
            />
          </label>
        </div>
        <p className="text-sm opacity-80">
          Edit any suggestion before saving. If the notes mention a deadline,
          confirm the date here.
        </p>

        {suggestions.map((suggestion, index) => {
          const isSaved = savedIndexes.includes(index);

          return (
            <div
              key={index}
              className="grid gap-3 rounded-lg border border-current/20 p-3"
            >
              <label className="flex items-center gap-2 text-sm font-medium">
                <p className="text-sm opacity-80">
                  Estimated effort: {suggestion.minutes} min
                </p>
                <input
                  type="checkbox"
                  name="selected"
                  value={index}
                  disabled={isSaved}
                />
                {suggestion.category} ·{" "}
                {isSaved ? "Saved" : `Select task ${index + 1}`}
              </label>

              <label className="grid gap-1 text-sm">
                Task title
                <input
                  name={`title-${index}`}
                  defaultValue={suggestion.title}
                  maxLength={160}
                  disabled={isSaved}
                  className="w-full min-w-0 rounded-lg border border-current/25 p-2"
                />
              </label>

              <label className="grid gap-1 text-sm">
                Due date (optional)
                <input
                  type="date"
                  name={`date-${index}`}
                  disabled={isSaved}
                  className="w-full min-w-0 rounded-lg border border-current/25 p-2"
                />
              </label>
            </div>
          );
        })}

        <button
          type="submit"
          disabled={savedIndexes.length === suggestions.length}
          className="justify-self-start rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] disabled:opacity-60"
        >
          {isSaving ? "Saving…" : "Preview Daily Schedule"}
        </button>
      </fieldset>
      {schedule.length > 0 && (
        <section className="mt-5 rounded-xl border border-current/20 p-4">
          <h3 className="font-semibold">Daily Schedule</h3>
          <ul className="mt-3 space-y-2">
            {schedule.map((session) => (
              <li key={`${session.index}-${session.scheduledDate}`}>
                <strong>
                  {new Date(
                    `${session.scheduledDate}T00:00:00Z`,
                  ).toLocaleDateString("en-KE", {
                    weekday: "long",
                    day: "numeric",
                    month: "short",
                    timeZone: "UTC",
                  })}
                </strong>
                {"."}
                {session.title}
                {"."}
                {session.minutes} min
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={saveSchedule}
            disabled={isSaving}
            className="mt-4 rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] disabled:opacity-60"
          >
            {isSaving ? "Saving..." : "Save Sessions to Dashboard"}
          </button>
        </section>
      )}

      {message && (
        <p role={message.error ? "alert" : "status"} className="mt-3 text-sm">
          {message.text}
        </p>
      )}
    </form>
  );
}
