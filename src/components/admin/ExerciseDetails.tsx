import { exerciseDataSchemas, type ExerciseTypeName } from "@/lib/content/schema";

// An exercise's data written out for admins, answers included.

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-base font-semibold text-stone-600">{label}</dt>
      <dd className="min-w-0 text-base text-stone-900">{children}</dd>
    </div>
  );
}

const de = (text: string) => (
  <span lang="de" className="font-medium">
    {text}
  </span>
);
const list = (items: string[]) => (items.length ? items.map((item, i) => <span key={i}>{i > 0 && ", "}{de(item)}</span>) : <span className="text-stone-600">none</span>);

export function ExerciseDetails({ type, data }: { type: ExerciseTypeName; data: unknown }) {
  const rows = details(type, data);
  if (!rows) return <p className="text-base text-red-700">This exercise&apos;s data doesn&apos;t match its type.</p>;
  return <dl className="space-y-2">{rows}</dl>;
}

function details(type: ExerciseTypeName, data: unknown): React.ReactNode {
  switch (type) {
    case "MULTIPLE_CHOICE": {
      const parsed = exerciseDataSchemas.MULTIPLE_CHOICE.safeParse(data);
      if (!parsed.success) return null;
      return (
        <>
          <Row label="Options">{list(parsed.data.options)}</Row>
          <Row label="Answer">{de(parsed.data.answer)}</Row>
        </>
      );
    }
    case "WORD_BANK": {
      const parsed = exerciseDataSchemas.WORD_BANK.safeParse(data);
      if (!parsed.success) return null;
      const extra = [...parsed.data.words];
      for (const word of parsed.data.answer) extra.splice(extra.indexOf(word), 1);
      return (
        <>
          <Row label="Answer">{de(parsed.data.answer.join(" "))}</Row>
          <Row label="Extra words">{list(extra)}</Row>
        </>
      );
    }
    case "FILL_BLANK": {
      const parsed = exerciseDataSchemas.FILL_BLANK.safeParse(data);
      if (!parsed.success) return null;
      return (
        <>
          <Row label="Sentence">{de(parsed.data.sentence)}</Row>
          <Row label="Answer">{de(parsed.data.answer)}</Row>
          <Row label="Also accepted">{list(parsed.data.alternatives)}</Row>
          <Row label="Nouns">{list(parsed.data.nouns)}</Row>
        </>
      );
    }
    case "LISTENING": {
      const parsed = exerciseDataSchemas.LISTENING.safeParse(data);
      if (!parsed.success) return null;
      return (
        <>
          <Row label="Read aloud">{de(parsed.data.text)}</Row>
          <Row label="Nouns">{list(parsed.data.nouns)}</Row>
        </>
      );
    }
    case "SPEAKING": {
      const parsed = exerciseDataSchemas.SPEAKING.safeParse(data);
      if (!parsed.success) return null;
      return (
        <>
          <Row label="Say">{de(parsed.data.text)}</Row>
          <Row label="Meaning">{parsed.data.translation}</Row>
        </>
      );
    }
  }
}
