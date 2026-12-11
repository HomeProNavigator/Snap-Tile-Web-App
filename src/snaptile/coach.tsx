import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useSnap } from "./store";

const STEPS = [
  { title: "Pick a tile", body: "Tap Floor, Wall, or Roof." },
  { title: "Place it", body: "Tap the table." },
  { title: "Turn it", body: "Use the turn button, then tap." },
  { title: "Look around", body: "Drag the table. Undo takes the last tile off." },
];

const LESSON_MS = 20_000;
const STEP_MS = LESSON_MS / STEPS.length;

export function FreeCoach() {
  const coachSeen = useSnap((s) => s.coachSeen);
  const markCoach = useSnap((s) => s.markCoach);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (coachSeen) return;
    const end = window.setTimeout(markCoach, LESSON_MS);
    const advance = window.setInterval(() => {
      setStep((current) => (current + 1) % STEPS.length);
    }, STEP_MS);
    return () => {
      window.clearTimeout(end);
      window.clearInterval(advance);
    };
  }, [coachSeen, markCoach]);

  if (coachSeen) return null;
  const current = STEPS[step] ?? STEPS[0]!;
  return (
    <div className="snap-coach" role="dialog" aria-label="How to build">
      <button type="button" className="snap-coach-x" aria-label="Close the lesson" onClick={markCoach}>
        <X />
      </button>
      <p className="snap-kicker">
        {step + 1} of {STEPS.length}
      </p>
      <p className="snap-coach-title">{current.title}</p>
      <p>{current.body}</p>
    </div>
  );
}
