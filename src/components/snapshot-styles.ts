// The style properties the transition pictures copy from the page (html-to-image's includeStyleProperties).
// Left to itself the library copies every computed property, about 400, of every element: a few hundred ms of
// frozen page. These are the ones this site's pages are drawn with; the rest stay at their defaults, which is what
// they are on the page anyway. Adding a new kind of styling (a blend mode, a mask, columns) means adding it here,
// or the transition's first frame won't match the page.
export const SNAPSHOT_STYLES = [
  // box and layout
  "display", "position", "top", "right", "bottom", "left", "z-index", "float", "box-sizing",
  "width", "height", "min-width", "min-height", "max-width", "max-height",
  "margin-top", "margin-right", "margin-bottom", "margin-left",
  "padding-top", "padding-right", "padding-bottom", "padding-left",
  "overflow-x", "overflow-y", "visibility", "opacity", "isolation",
  "flex-direction", "flex-wrap", "flex-grow", "flex-shrink", "flex-basis", "order",
  "justify-content", "justify-items", "justify-self", "align-items", "align-self", "align-content",
  "row-gap", "column-gap",
  "grid-template-columns", "grid-template-rows", "grid-auto-flow", "grid-auto-columns", "grid-auto-rows",
  "grid-column-start", "grid-column-end", "grid-row-start", "grid-row-end",
  "aspect-ratio", "object-fit", "object-position", "vertical-align",
  "transform", "transform-origin", "translate", "scale", "rotate",
  // borders, backgrounds, effects
  "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
  "border-top-style", "border-right-style", "border-bottom-style", "border-left-style",
  "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
  "border-top-left-radius", "border-top-right-radius", "border-bottom-left-radius", "border-bottom-right-radius",
  "outline-width", "outline-style", "outline-color", "outline-offset",
  "box-shadow", "filter", "mix-blend-mode", "clip-path",
  "background-color", "background-image", "background-size", "background-position-x", "background-position-y",
  "background-repeat", "background-clip", "background-origin",
  // text
  "color", "-webkit-text-fill-color", "font-family", "font-size", "font-weight", "font-style", "font-stretch",
  "font-variant-ligatures", "font-variant-numeric", "font-feature-settings", "font-variation-settings",
  "font-kerning", "font-optical-sizing", "line-height", "letter-spacing", "word-spacing", "text-align",
  "text-transform", "text-indent", "text-shadow", "text-rendering", "-webkit-font-smoothing",
  "text-decoration-line", "text-decoration-color", "text-decoration-style", "text-decoration-thickness",
  "text-underline-offset", "text-decoration-skip-ink",
  "white-space-collapse", "text-wrap-mode", "text-wrap-style", "word-break", "overflow-wrap", "hyphens",
  "list-style-type", "list-style-position",
  // pseudo-elements and svg icons
  "content", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin",
  "scrollbar-width", "scrollbar-color",
];
