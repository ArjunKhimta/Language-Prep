"use client";

type Props = {
  options: string[];
  value: string | null;
  onChange: (value: string) => void;
  disabled: boolean;
  labelledBy: string;
};

export function MultipleChoice({ options, value, onChange, disabled, labelledBy }: Props) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid gap-3 sm:grid-cols-2">
      {options.map((option) => {
        const selected = option === value;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(option)}
            className={`min-h-14 rounded-2xl border-2 bg-white px-4 py-3 text-left text-lg font-medium transition ${
              selected ? "border-teal-600 bg-teal-50 text-teal-900" : "border-slate-200 hover:border-slate-300"
            } disabled:cursor-default`}
            lang="de"
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
