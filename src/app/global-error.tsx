"use client";

// Last resort, when the root layout itself fails. It replaces the whole page,
// so it brings its own <html> and inline styles (the app's CSS may not load).
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#fceeda", fontFamily: "system-ui, sans-serif", color: "#1c1917" }}>
        <main style={{ maxWidth: 400, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, margin: 0 }}>Something went wrong</h1>
          <p style={{ fontSize: 16, lineHeight: "24px", color: "#57534e" }}>Your progress is saved. Please try again.</p>
          <button
            type="button"
            onClick={reset}
            style={{ minHeight: 48, padding: "0 24px", fontSize: 16, fontWeight: 800, borderRadius: 16, border: 0, background: "#f5b301", color: "#4a0d14", cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
