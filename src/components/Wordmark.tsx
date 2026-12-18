// The "Language Prep" logo: big, chunky Nunito 900. "Prep" is gold.
// On the wine header it's gold text (4.7:1). On the cream, gold text would be
// too faint, so "Prep" sits on a gold block with dark wine text (10.5:1).
export function Wordmark({ onDark = false, className = "" }: { onDark?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-2 font-display font-black leading-none tracking-tight ${className}`}>
      <span className={onDark ? "text-white" : "text-wine-700"}>Language</span>
      {onDark ? (
        <span className="text-gold-400">Prep</span>
      ) : (
        <span className="-rotate-2 rounded-[0.25em] bg-gold-400 px-2 pb-1 text-wine-900">Prep</span>
      )}
    </span>
  );
}
