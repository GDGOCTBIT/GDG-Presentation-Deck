export {};
const app = document.querySelector<HTMLElement>("#app")!;

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Node[]) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};

function loginForm() {
  const input = h("input", { type: "password", placeholder: "Presenter password", autocomplete: "current-password" });
  const err = h("p", { className: "err" });
  const form = h("form", { className: "row" }, input, h("button", { textContent: "Log in" }));
  form.onsubmit = async (e) => {
    e.preventDefault();
    const res = await fetch("/login", { method: "POST", body: JSON.stringify({ password: input.value }) });
    if (res.ok) location.reload();
    else err.textContent = "Wrong password";
  };
  app.replaceChildren(h("section", { className: "library" }, h("h1", { textContent: "Presenter login" }), form, err,
    h("p", { className: "hint", textContent: "Viewers: open the deck link you were given." })));
}

function library(decks: { slug: string; title: string }[]) {
  const title = h("input", { placeholder: "New deck title", required: true });
  const create = h("form", { className: "row" }, title, h("button", { textContent: "Create" }));
  create.onsubmit = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/decks", { method: "POST", body: JSON.stringify({ title: title.value }) });
    if (res.ok) location.href = `/d/${(await res.json()).slug}/edit`;
  };

  const cards = decks.map(({ slug, title }) => {
    const copy = h("button", { textContent: "Copy link" });
    copy.onclick = async () => {
      await navigator.clipboard.writeText(`${location.origin}/d/${slug}`);
      copy.textContent = "Copied";
    };
    return h("li", { className: "card" },
      h("a", { href: `/d/${slug}`, textContent: title, className: "title" }),
      h("a", { href: `/d/${slug}/edit`, textContent: "Edit" }),
      copy);
  });
  app.replaceChildren(h("section", { className: "library" }, h("h1", { textContent: "Decks" }), h("ul", { className: "cards" }, ...cards), create));
}

const res = await fetch("/api/decks");
if (res.ok) library(await res.json());
else loginForm();
