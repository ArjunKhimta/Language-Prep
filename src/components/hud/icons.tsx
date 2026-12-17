// Icons for the stats bar. Filled shapes, drawn for this app.

type IconProps = { className?: string };

export function FlameIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12.6 2.3c.4 3-1 4.8-2.6 6.6C8.4 10.7 6.5 12.6 6.5 15.6 6.5 19 9 21.7 12 21.7s5.5-2.5 5.5-6c0-2.4-1.1-4.2-2.3-5.6-.2 1.4-.9 2.5-2 3.1.6-3.5-.2-7.1-.6-10.9z" />
    </svg>
  );
}

export function BoltIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 2 4.8 13.2c-.3.4 0 .9.5.9H11l-1.3 7.6c-.1.5.6.8.9.4l8.7-11.3c.3-.4 0-.9-.5-.9H13l1.4-7.5c.1-.5-.6-.8-.9-.4z" />
    </svg>
  );
}

export function TargetIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}
