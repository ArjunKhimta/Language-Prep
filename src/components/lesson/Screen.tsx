"use client";

import { createPortal } from "react-dom";

// Full-screen layer over the app header, used by the lesson and review players.
// Rendered straight into <body> (a portal), so no wrapper on the page, such as
// a card with `isolate` or a transform, can trap it under the sticky header.
// Players only mount after a tap in the browser, so `document` is always there.
export function Screen({ children }: { children: React.ReactNode }) {
  // Scrolls when a screen (e.g. results on a short phone) is taller than the viewport.
  const layer = <div className="fixed inset-0 z-20 flex flex-col overflow-y-auto bg-cream">{children}</div>;
  return typeof document === "undefined" ? layer : createPortal(layer, document.body);
}
