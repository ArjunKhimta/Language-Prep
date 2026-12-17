"use client";

type Props = {
  answered: number;
  total: number;
  hearts: number;
  onQuit: () => void;
};

export function TopBar({ answered, total, hearts, onQuit }: Props) {
  const percent = total > 0 ? Math.round((answered / total) * 100) : 0;

  return (
    <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 pt-3">
      <button
        type="button"
        onClick={onQuit}
        className="flex size-12 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        aria-label="Quit lesson"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden="true" className="size-6">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <div
        role="progressbar"
        aria-label="Lesson progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={answered}
        aria-valuetext={`${answered} of ${total} exercises answered`}
        className="h-4 flex-1 overflow-hidden rounded-full bg-slate-200"
      >
        <div className="h-full rounded-full bg-teal-500 transition-[width] duration-500 ease-out" style={{ width: `${percent}%` }} />
      </div>

      <div className="flex shrink-0 items-center gap-1 font-bold text-rose-600" aria-label={`${hearts} hearts left`}>
        <HeartIcon className="size-6" />
        <span aria-hidden="true">{hearts}</span>
      </div>
    </div>
  );
}

export function HeartIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" />
    </svg>
  );
}
