export type Mode = "light" | "dark";

// The <head> script on each page sets the first value, before anything paints.
export const getMode = () => document.documentElement.dataset.theme as Mode;

const listeners = new Set<() => void>();
export const subscribeMode = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

function apply(mode: Mode) {
  document.documentElement.dataset.theme = mode;
  listeners.forEach((f) => f());
}

export function toggleTheme() {
  const next = getMode() === "light" ? "dark" : "light";
  localStorage.setItem("theme", next);
  apply(next);
}

// Another page of the site switched (the editor and its preview follow each other).
window.addEventListener("storage", (e) => {
  if (e.key === "theme" && (e.newValue === "light" || e.newValue === "dark")) apply(e.newValue);
});
