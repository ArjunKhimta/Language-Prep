"use client";

import { useId, useState } from "react";
import type { ClientExercise } from "@/lib/exercises";
import { ExerciseView } from "../exercises/ExerciseView";
import { secondaryButton } from "../styles";

/**
 * "Preview as learner": the exercise rendered by the same component learners
 * get, from the same data the browser receives (answers removed). You can tap
 * and type; nothing is sent or scored.
 */
export function ExercisePreview({ exercise }: { exercise: ClientExercise }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [words, setWords] = useState<number[]>([]);
  const [skipped, setSkipped] = useState(false);
  const id = useId();
  const promptId = `${id}-prompt`;

  return (
    <div className="mt-4">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className={`${secondaryButton} w-full sm:w-auto`}>
        {open ? "Hide preview" : "Preview as learner"}
      </button>
      {open && (
        <div id={id} className="mt-4 rounded-2xl border-2 border-stone-200 bg-cream p-4 sm:p-6">
          <p className="text-base text-stone-700">What learners see. Try it: nothing is sent or scored here.</p>
          <h4 id={promptId} className="mt-4 mb-6 text-2xl text-stone-900">
            {exercise.prompt}
          </h4>
          <ExerciseView
            exercise={exercise}
            text={text}
            onText={setText}
            words={words}
            onWords={setWords}
            disabled={false}
            promptId={promptId}
            correctAnswer={null}
            onSkip={() => setSkipped(true)}
          />
          {skipped && <p className="mt-4 text-base text-stone-700">In a lesson, this skips the exercise: no XP, no heart lost.</p>}
        </div>
      )}
    </div>
  );
}
