/*
 * Entry point of the M7 demonstrator (`pnpm demo`).
 *
 * When PDF.js loads under Node.js it tries its optional native canvas package,
 * which RiseWise deliberately does not install (pnpm-workspace.yaml; DR-082:
 * text-layer extraction only, nothing is rendered), and prints three warnings
 * about rendering. Exactly those three known messages are replaced, while the
 * modules load, by one line that says what they mean; every other message is
 * passed through unchanged.
 */
const KNOWN_PDFJS_LOAD_WARNINGS = [
  'Warning: Cannot load "@napi-rs/canvas" package:',
  "Warning: Cannot polyfill `DOMMatrix`, rendering may be broken.",
  "Warning: Cannot polyfill `Path2D`, rendering may be broken.",
];

const warn = console.warn;
let replaced = 0;
console.warn = (...args: unknown[]) => {
  const first = args[0];
  if (typeof first === "string" && KNOWN_PDFJS_LOAD_WARNINGS.some((w) => first.startsWith(w))) {
    replaced++;
    return;
  }
  warn(...args);
};
let cli: typeof import("./cli.js").cli;
try {
  ({ cli } = await import("./cli.js"));
} finally {
  console.warn = warn;
}
if (replaced > 0) {
  process.stderr.write(
    "Note: PDF.js page rendering is not installed (by design); text extraction does not use it.\n",
  );
}
await cli();
