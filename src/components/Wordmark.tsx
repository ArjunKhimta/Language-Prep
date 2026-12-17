// The "Language Prep" logo text, in Nunito. `onDark` is for the wine header.
export function Wordmark({ onDark = false, className = "" }: { onDark?: boolean; className?: string }) {
  return (
    <span className={`font-display font-black tracking-tight ${className}`}>
      <span className={onDark ? "text-white" : "text-wine-700"}>Language</span>{" "}
      <span className={onDark ? "text-gold-400" : "text-gold-600"}>Prep</span>
    </span>
  );
}
