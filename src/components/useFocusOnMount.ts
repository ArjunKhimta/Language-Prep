"use client";

import { useEffect, useRef } from "react";

/**
 * Focuses the element once it's shown, so Enter presses its button, without
 * scrolling to it. Used instead of `autoFocus`, which can't pass preventScroll:
 * on a screen taller than the phone, scrolling down to the button would hide
 * the headline.
 */
export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return ref;
}
