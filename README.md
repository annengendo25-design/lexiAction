# LexiAction

LexiAction helps students turn lecture notes and PDFs into daily study plans. Students can see what to revise, estimate how much time they’ll need, and ask questions about their saved materials.

**[Try LexiAction](https://lexiaction-project.vercel.app)**

## Features

- **Study materials** — Organize lecture notes and PDFs with selectable text by course.
- **AI summaries and study schedules** — Identify assignments and revision tasks, set a daily time budget, and preview a schedule before saving sessions.
- **Task dashboard** — View deadlines and study sessions, filter by course, and mark tasks complete.
- **Ask My Notes** — Type or speak a question about a saved material, see the supporting excerpt, and listen to the answer in supported browsers.
- **Guided tour** — Learn where to add materials, find tasks, and ask questions.

## Tech Stack

React, Vite, React Router, Tailwind CSS, Firebase Authentication, Cloud Firestore, OpenRouter, PDF.js, and Vercel.

## Run Locally

```bash
git clone https://github.com/annengendo25-design/lexiAction.git
cd lexiAction
npm install
npm run dev
```

Use the [live app](https://lexiaction-project.vercel.app) to try the AI features.

## Screenshots

![Dashboard with saved study sessions](doc/dashboard.png)
![My Courses page with saved courses](doc/courses.png)
![Ask My Notes answer with a supporting excerpt](doc/ask-my-notes.png)

## Challenges and Lessons Learned

- **Scheduling study time** — I used AI to suggest tasks and estimate durations, then used app logic to fit those tasks around the student’s daily time budget and deadlines.
- **Showing evidence for answers** — I checked AI-generated excerpts against the saved material so students could see where an answer came from.
- **Debugging deployment** — I learned to verify that Vercel was serving the intended Git commit and to test the API routes separately from the React pages.

## Current limitations

PDF extraction works with selectable text. Image-only scans need to be transcribed or converted to text first. Voice features depend on browser support and microphone access.