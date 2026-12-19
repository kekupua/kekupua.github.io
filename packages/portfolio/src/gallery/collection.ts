export type Model = {
  id: string;
  name: string;
  note: string;
  tint: string;
  ink: string;
  triangles: number;
  // Orbit's initial azimuth and elevation in degrees.
  view: [number, number];
};

export const collection: Model[] = [
  {
    id: "jelly-shark",
    name: "Jelly Shark",
    note: "A reef shark with a sea-glass sheen. Tap its nose or tail to send a ripple through the jelly.",
    tint: "#b3e2df",
    ink: "#175957",
    triangles: 3276,
    view: [-31, 12],
  },
  {
    id: "red-fox",
    name: "Red Fox",
    note: "The fox wraps its tail around its paws. Look for painted leaves just below its ears.",
    tint: "#f6ceb0",
    ink: "#80472a",
    triangles: 1512,
    view: [33, 10],
  },
  {
    id: "black-bear",
    name: "Black Bear",
    note: "A black bear lifts its nose to the wind. Look along its flank for a mountain range at dusk.",
    tint: "#bcd1ba",
    ink: "#2e5139",
    triangles: 1720,
    view: [-52, 11],
  },
  {
    id: "great-horned-owl",
    name: "Great Horned Owl",
    note: "Two tufts give this owl its name. Turn it to see the gold feathers layered along each wing.",
    tint: "#d3cbdf",
    ink: "#564567",
    triangles: 1856,
    view: [-26, 8],
  },
  {
    id: "black-tailed-deer",
    name: "Black‑tailed Deer",
    note: "A moment of stillness at the edge of the trees. Slender antlers echo the painted stems below.",
    tint: "#e8d4a7",
    ink: "#674e27",
    triangles: 1956,
    view: [-50, 7],
  },
  {
    id: "raccoon",
    name: "Raccoon",
    note: "One paw raised, a striped tail for balance. Catch this little forager halfway through a step.",
    tint: "#c4d5e4",
    ink: "#36526a",
    triangles: 1564,
    view: [-43, 12],
  },
];

export const isShark = (model: Model) => model.id === "jelly-shark";
