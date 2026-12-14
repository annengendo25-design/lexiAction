import { useState } from "react";
import SaveStudyPlanTasks from "../SaveStudyPlanTasks.jsx";
import { auth } from "../firebase";
import { LoaderCircle } from "lucide-react";
export default function StudyPlanPreview({ text, userId, courseId }) {
  const [plan, setPlan] = useState("");
  const [error, setError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  async function generatePlan() {
    setIsGenerating(true);
    setError("");
    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Sign in to generate a study plan.");
      const token = await user.getIdToken();
      const response = await fetch("/api/study-plan", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || typeof data?.plan !== "string") {
        throw new Error(
          data?.error || "The study plan API did not return a valid response.",
        );
      }
      setPlan(data.plan);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsGenerating(false);
    }
  }
  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={generatePlan}
        disabled={isGenerating}
        className="inline-flex items-center gap-2 rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] disabled:opacity-60"
      >
        {isGenerating && (
          <LoaderCircle
            aria-hidden="true"
            className="size-5 animate-spin motion-reduce:animate-none"
          />
        )}
        {isGenerating
          ? "Generating..."
          : plan
            ? "Regenerate Study Plan"
            : "Generate Study Plan"}
      </button>
      {error && (
        <p role="alert" className="mt-2">
          {error}
        </p>
      )}
      {plan && (
        <section className="mt-4 rounded-lg border p-4">
          <h3 className="font-semibold">Study Plan</h3>
          <p className="mt-2 whitespace-pre-wrap break-words">{plan}</p>

          <SaveStudyPlanTasks
            key={plan}
            plan={plan}
            userId={userId}
            courseId={courseId}
          />
        </section>
      )}
    </div>
  );
}
