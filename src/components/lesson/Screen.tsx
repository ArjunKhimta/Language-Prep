// Full-screen layer over the app header, used by the lesson and review players.
export function Screen({ children }: { children: React.ReactNode }) {
  // Scrolls when a screen (e.g. results on a short phone) is taller than the viewport.
  return <div className="fixed inset-0 z-20 flex flex-col overflow-y-auto bg-cream">{children}</div>;
}
