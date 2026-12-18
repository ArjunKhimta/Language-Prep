import type { MetadataRoute } from "next";

// "Add to Home Screen": the app's name, colours and icon (src/app/icon.svg,
// with PNG copies in public/ for browsers that need a fixed size).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Language Prep",
    short_name: "LangPrep",
    description: "Bite-sized German lessons for English speakers.",
    start_url: "/learn",
    display: "standalone",
    background_color: "#fceeda",
    theme_color: "#9f1d2b",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
