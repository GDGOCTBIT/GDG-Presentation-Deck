export function toggleTheme() {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
}

export const themeButton = () =>
  Object.assign(document.createElement("button"), {
    type: "button",
    className: "icon",
    textContent: "◐",
    title: "Switch theme (T)",
    ariaLabel: "Switch light or dark theme",
    onclick: toggleTheme,
  });
