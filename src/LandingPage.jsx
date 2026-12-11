import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  NotebookPen,
  MessageSquare,
} from "lucide-react";
const features = [
  {
    Icon: BookOpen,
    title: "Add your material",
    text: "Paste lecture notes or upload a PDF.",
  },
  {
    Icon: CalendarDays,
    title: "Plan your study time",
    text: "Turn your assignment and revision into dated study sessions.",
  },
  {
    Icon: MessageSquare,
    title: "Ask My Notes",
    text: "Ask a question and see the excerpt behind the answer.",
  },
];
export default function LandingPage({ onSignIn, onGetStarted }) {
  return (
    <main className="min-h-screen bg-[#0A0F14] text-white">
      <div className="mx-auto max-w-6xl px-6 py-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <NotebookPen
              aria-hidden="true"
              className="size-10 rounded-lg bg-[#22E5FF]/15 p-2 text-[#22E5FF]"
            />
            <span className="text-xl font-bold">LexiAction</span>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="rounded-lg border border-white/25 px-4 py-2"
          >
            Sign In
          </button>
        </header>
        <section className="max-w-3xl py-16 sm:py-24">
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            Turn your lecture notes into a study plan.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-300">
            See what to revise,when to do it, and how much time to set aside.
          </p>
          <button
            type="button"
            onClick={onGetStarted}
            className="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#22E5FF] px-5 py-3 font-semibold text-[#0A0F14]"
          >
            Get Started <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </section>
        <div className="grid gap-4 md:grid-cols-3">
          {features.map(({ Icon, title, text }) => (
            <section
              key={title}
              className="rounded-2xl border border-white/15 bg-[#141C23] p-5"
            >
              <Icon aria-hidden="true" className="size-6 text-[#22E5FF]"></Icon>
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="mt-2 text-slate-300">{text}</p>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
