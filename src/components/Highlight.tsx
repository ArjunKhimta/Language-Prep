// A gold block behind a few words of a headline. box-decoration-clone keeps the
// block's padding and corners on each line when it wraps at 375 px.
// Dark wine on gold-300 is 10.5:1.
export function Highlight({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-[0.3em] bg-gold-300 box-decoration-clone px-2 text-wine-900">{children}</span>
  );
}
