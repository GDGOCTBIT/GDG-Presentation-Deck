import { themeButton } from "./theme";

const app = document.querySelector<HTMLElement>("#app")!;

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};

const page = (...kids: Node[]) =>
  app.replaceChildren(h("section", { className: "library" }, h("header", { className: "lib-head" }, h("h1", {}, "Decks"), themeButton()), ...kids));

function loginForm() {
  const input = h("input", { type: "password", placeholder: "Presenter password", autocomplete: "current-password", ariaLabel: "Presenter password" });
  const err = h("p", { className: "err", role: "alert" });
  const form = h("form", { className: "row" }, input, h("button", { className: "primary" }, "Log in"));
  form.onsubmit = async (e) => {
    e.preventDefault();
    const res = await fetch("/login", { method: "POST", body: JSON.stringify({ password: input.value }) });
    if (res.ok) location.reload();
    else err.textContent = "That password is not right.";
  };
  page(
    h("p", { className: "lede" }, "Log in to present, edit or create decks."),
    form,
    err,
    h("p", { className: "hint" }, "Here to watch? Open the deck link the presenter shared."),
  );
}

function library(decks: { slug: string; title: string }[]) {
  const title = h("input", { placeholder: "Name a new deck", required: true, maxLength: 100, ariaLabel: "New deck name" });
  const create = h("form", { className: "row" }, title, h("button", { className: "primary" }, "Create deck"));
  create.onsubmit = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/decks", { method: "POST", body: JSON.stringify({ title: title.value }) });
    if (res.ok) location.href = `/d/${(await res.json()).slug}/edit`;
  };

  const rows = decks.map(({ slug, title }) => {
    const copy = h("button", { type: "button" }, "Copy viewer link");
    copy.onclick = async () => {
      await navigator.clipboard.writeText(`${location.origin}/d/${slug}`);
      copy.textContent = "Link copied";
    };
    const del = h("button", { type: "button", className: "danger" }, "Delete");
    del.onclick = async () => {
      if (!confirm(`Delete "${title}"? Its slides and media are removed from GitHub (still recoverable from git history).`)) return;
      del.disabled = true;
      del.textContent = "Deleting…";
      const res = await fetch(`/d/${slug}`, { method: "DELETE" });
      if (res.ok) return location.reload();
      alert(`Could not delete: ${await res.text()}`);
      del.disabled = false;
      del.textContent = "Delete";
    };
    return h("li", { className: "deck" },
      h("a", { href: `/d/${slug}`, className: "title" }, title, h("small", {}, `/d/${slug}`)),
      h("a", { href: `/d/${slug}`, className: "btn primary" }, "Present"),
      h("a", { href: `/d/${slug}/edit`, className: "btn" }, "Edit"),
      copy,
      del);
  });

  page(
    rows.length ? h("ul", { className: "decks" }, ...rows) : h("p", { className: "lede" }, "No decks yet. Name one below to start."),
    create,
  );
}

const res = await fetch("/api/decks");
if (res.ok) library(await res.json());
else if (res.status === 403) loginForm();
else document.body.append(Object.assign(document.createElement("p"), { className: "err", textContent: `Could not load decks: ${await res.text()}` }));
