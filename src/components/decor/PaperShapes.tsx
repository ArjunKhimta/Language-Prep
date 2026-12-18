// Big flat shapes behind a few screens (login, onboarding, results, empty
// review, out of hearts), cut off at the edges like paper cutouts. Pure
// decoration: hidden from screen readers, can't be tapped, never move.
//
// Use inside a parent with `relative isolate overflow-clip`: the shapes sit
// at -z-10, behind everything in that parent, and can't widen the page. Clip,
// not hidden: an overflow-hidden parent is a scroll box of its own, so a tall
// screen gets cut off at the phone's height and focusing a button scrolls it
// with no way to scroll back. A clipped parent grows, and the page scrolls.
// On a phone only two shapes show, half off-screen in the top corners (about
// 88 px of each is visible), clear of the content. The rest appear from lg (1024 px), where
// the content column leaves wide empty sides. "panel" is for inside a card
// that clips them, so it has only the two corner pieces.

type Shape = "circle" | "triangle" | "half" | "star";
type Colour = "gold" | "wine" | "blue" | "pink";
type Piece = { shape: Shape; colour: Colour; className: string };

const FILL: Record<Colour, string> = {
  gold: "fill-shape-gold",
  wine: "fill-shape-wine",
  blue: "fill-shape-blue",
  pink: "fill-shape-pink",
};

function ShapeSvg({ shape, className }: { shape: Shape; className: string }) {
  switch (shape) {
    case "circle":
      return (
        <svg viewBox="0 0 100 100" className={className}>
          <circle cx="50" cy="50" r="50" />
        </svg>
      );
    case "triangle":
      return (
        <svg viewBox="0 0 100 87" className={className}>
          <polygon points="50,0 100,87 0,87" />
        </svg>
      );
    case "half":
      return (
        <svg viewBox="0 0 100 50" className={className}>
          <path d="M0 50a50 50 0 0 1 100 0z" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 100 100" className={className}>
          <path d="M50 0C54 34 66 46 100 50 66 54 54 66 50 100 46 66 34 54 0 50 34 46 46 34 50 0z" />
        </svg>
      );
  }
}

// Phone corners: the visible part is about 88 px square.
const CORNER_LEFT = "-left-14 -top-14 size-36 sm:-left-16 sm:-top-16 sm:size-40";
const CORNER_RIGHT = "-right-8 top-2 size-26 rotate-12 sm:-right-8 sm:top-8 sm:size-28";
// Wide screens only.
const WIDE = "hidden lg:block";

const PRESETS = {
  auth: [
    { shape: "circle", colour: "gold", className: CORNER_LEFT },
    { shape: "star", colour: "pink", className: CORNER_RIGHT },
    { shape: "triangle", colour: "wine", className: `${WIDE} -left-16 bottom-24 w-72 -rotate-12` },
    { shape: "half", colour: "blue", className: `${WIDE} -bottom-2 right-[6%] w-80` },
  ],
  onboarding: [
    { shape: "half", colour: "blue", className: "-left-14 -top-1 w-36 rotate-180 sm:-left-16 sm:w-44" },
    { shape: "star", colour: "gold", className: CORNER_RIGHT },
    { shape: "circle", colour: "pink", className: `${WIDE} -left-24 bottom-16 size-72` },
    { shape: "triangle", colour: "wine", className: `${WIDE} -right-12 bottom-1/4 w-64 rotate-[20deg]` },
  ],
  celebrate: [
    { shape: "star", colour: "gold", className: "-left-10 -top-10 size-32 sm:size-36" },
    { shape: "circle", colour: "pink", className: "-right-14 -top-14 size-36 sm:size-40" },
    { shape: "triangle", colour: "blue", className: `${WIDE} -left-10 bottom-1/4 w-64 rotate-[-18deg]` },
    { shape: "half", colour: "wine", className: `${WIDE} -bottom-2 right-[12%] w-72` },
  ],
  empty: [
    { shape: "half", colour: "pink", className: "-left-14 -top-1 w-36 rotate-180 sm:w-40" },
    { shape: "circle", colour: "blue", className: "-right-14 -top-14 size-36" },
    { shape: "star", colour: "gold", className: `${WIDE} -left-6 bottom-20 size-44` },
    { shape: "triangle", colour: "wine", className: `${WIDE} -right-10 bottom-10 w-60 rotate-12` },
  ],
  panel: [
    { shape: "half", colour: "pink", className: "-left-8 -top-1 w-32 rotate-180" },
    { shape: "circle", colour: "blue", className: "-right-10 -top-10 size-32" },
  ],
} satisfies Record<string, Piece[]>;

export type PaperShapesPlacement = keyof typeof PRESETS;

export function PaperShapes({ placement }: { placement: PaperShapesPlacement }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {PRESETS[placement].map((piece: Piece, i) => (
        <ShapeSvg key={i} shape={piece.shape} className={`absolute ${FILL[piece.colour]} ${piece.className}`} />
      ))}
    </div>
  );
}
