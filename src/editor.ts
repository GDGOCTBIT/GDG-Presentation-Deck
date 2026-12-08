import { widgets } from "../widgets";
import { themeButton } from "./theme";
import { h } from "../widgets/types";

const slug = location.pathname.split("/")[2]!;
const bar = document.querySelector<HTMLElement>("#bar")!;
const area = document.querySelector<HTMLTextAreaElement>("#src")!;
const frame = document.querySelector<HTMLIFrameElement>("#preview")!;
const drawer = document.querySelector<HTMLElement>("#media")!;

area.value = await (await fetch(`/d/${slug}/raw`)).text();
frame.src = `/d/${slug}?preview`;

const status = Object.assign(document.createElement("span"), { className: "status", role: "status" });

function insert(text: string) {
  area.setRangeText(text, area.selectionStart, area.selectionEnd, "end");
  area.dispatchEvent(new Event("input"));
  area.focus();
}

async function upload(files: Iterable<File>) {
  for (const file of files) {
    const name = file.name === "image.png" ? `paste-${Date.now()}.png` : file.name; // pasted clipboard images are all called image.png
    const res = await fetch(`/d/${slug}/upload?name=${encodeURIComponent(name)}`, { method: "POST", body: file });
    if (res.ok) insert(`\n![](${(await res.json()).name})\n`);
    else status.textContent = await res.text();
  }
  if (!drawer.hidden) loadMedia();
}

// Saving keeps a draft on the server (everyone watching sees it); Publish commits it to GitHub.
const publish = Object.assign(document.createElement("button"), { type: "button", className: "primary", textContent: "Publish", disabled: true });

function showSaved(unpublished: boolean) {
  status.classList.remove("err");
  status.textContent = unpublished ? "Draft saved, not published" : "Published";
  publish.disabled = !unpublished;
}

publish.onclick = async () => {
  publish.disabled = true;
  status.textContent = "Publishing to GitHub…";
  const res = await fetch(`/d/${slug}/publish`, { method: "POST" });
  if (res.ok) return showSaved(false);
  status.classList.add("err");
  status.textContent = await res.text();
  publish.disabled = false;
};

let timer: ReturnType<typeof setTimeout>;
async function save() {
  const res = await fetch(`/d/${slug}/raw`, { method: "PUT", body: area.value });
  if (!res.ok) {
    status.classList.add("err");
    status.textContent = await res.text();
    return;
  }
  showSaved((await res.json()).unpublished);
  frame.contentWindow?.location.reload();
}
area.addEventListener("input", () => {
  status.classList.remove("err");
  status.textContent = "Editing…";
  clearTimeout(timer);
  timer = setTimeout(save, 600);
});

area.addEventListener("dragover", (e) => e.preventDefault());
area.addEventListener("drop", (e) => {
  const files = [...(e.dataTransfer?.files ?? [])];
  if (!files.length) return; // text dragged from the media library drops in as usual
  e.preventDefault();
  upload(files);
});
area.addEventListener("paste", (e) => {
  const files = [...(e.clipboardData?.files ?? [])];
  if (!files.length) return;
  e.preventDefault();
  upload(files);
});

const button = (text: string, onclick: () => void) =>
  Object.assign(document.createElement("button"), { textContent: text, onclick, type: "button" });
const picker = Object.assign(document.createElement("input"), { type: "file", accept: "image/*,video/mp4,video/webm", multiple: true });
picker.onchange = () => upload([...(picker.files ?? [])]);

function widgetPicker() {
  const select = Object.assign(document.createElement("select"), { ariaLabel: "Insert a widget" });
  select.append(new Option("Insert widget…", ""), ...Object.keys(widgets).map((name) => new Option(name, name)));
  select.onchange = () => {
    const w = widgets[select.value];
    if (w) insert(`\n${w.snippet}`);
    select.value = "";
  };
  return select;
}

const link = (text: string, href: string) => Object.assign(document.createElement("a"), { href, textContent: text, className: "btn" });
const group = (...kids: Node[]) => {
  const g = Object.assign(document.createElement("div"), { className: "group" });
  g.append(...kids);
  return g;
};

bar.append(
  group(link("Decks", "/"), link("Present", `/d/${slug}`)),
  group(
    button("New column", () => insert("\n\n---\n\n## Title\n\n")),
    button("Slide below", () => insert("\n\n--\n\n## Title\n\n")),
    button("Reveal step", () => insert(" {step}")),
    button("Notes", () => insert("\n???\nWhat to say on this slide.\n")),
    button("Media", toggleMedia),
    button("Columns", () => insert("\n|||\n")),
    widgetPicker(),
  ),
  status,
  publish,
  button("Canvas", () => frame.contentWindow?.postMessage({ canvas: true }, location.origin)),
  themeButton(),
);

// ---------- media library ----------

const fmtSize = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.ceil(n / 1e3)} kB`);

async function loadMedia() {
  const files: { name: string; size: number }[] = await (await fetch(`/d/${slug}/assets`)).json();
  const list = h("ul", { className: "media-list" },
    ...files.map(({ name, size }) => {
      const src = `/d/${slug}/assets/${encodeURIComponent(name)}`;
      const preview = /\.(mp4|webm)$/i.test(name)
        ? h("video", { src, muted: true, loop: true, autoplay: true, playsInline: true })
        : h("img", { src, alt: "", loading: "lazy" });
      const del = h("button", { type: "button", className: "danger", ariaLabel: `Delete ${name}` }, "Delete");
      del.onclick = async () => {
        const used = area.value.includes(`](${name})`);
        if (!confirm(used ? `${name} is still used in this deck. Delete it anyway? The slide will show a broken image.` : `Delete ${name}?`)) return;
        await fetch(src, { method: "DELETE" });
        loadMedia();
      };
      const item = h("li", { draggable: true, title: "Click to insert, or drag into the text" },
        h("div", { className: "media-thumb" }, preview),
        h("div", { className: "media-meta" }, h("span", {}, name), h("small", {}, fmtSize(size))),
        del);
      item.addEventListener("dragstart", (e) => e.dataTransfer?.setData("text/plain", `\n![](${name})\n`));
      item.addEventListener("click", (e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        insert(`\n![](${name})\n`);
      });
      return item;
    }));
  drawer.replaceChildren(
    h("header", {},
      h("h2", {}, "Media"),
      h("button", { type: "button", className: "primary", onclick: () => picker.click() }, "Upload"),
      h("button", { type: "button", ariaLabel: "Close media", onclick: toggleMedia }, "×")),
    files.length ? list : h("p", { className: "muted" }, "Nothing uploaded yet. Upload, drop a file on the text, or paste an image."),
  );
}

function toggleMedia() {
  drawer.hidden = !drawer.hidden;
  if (!drawer.hidden) loadMedia();
}

// ---------- preview sync ----------

// Mirrors parseDeck: slides split on "---" and "--" lines, in document order, empty ones dropped.
const SEP = /^---?$/m;

let lastSlide = -1;
function follow() {
  const before = area.value.slice(0, area.selectionStart).split(SEP);
  const slide = before.slice(0, -1).filter((s) => s.trim()).length;
  if (slide === lastSlide) return;
  lastSlide = slide;
  frame.contentWindow?.postMessage({ slide }, location.origin);
}
for (const ev of ["click", "keyup", "focus"]) area.addEventListener(ev, follow);
frame.addEventListener("load", () => {
  lastSlide = -1;
  follow();
});

// A slide picked on the preview's canvas moves the cursor to that slide's text.
addEventListener("message", (e: MessageEvent) => {
  const i = e.data?.pick;
  if (e.origin !== location.origin || !Number.isInteger(i)) return;
  let at = 0;
  let n = 0;
  for (const piece of area.value.split(SEP)) {
    if (piece.trim() && n++ === i) {
      const pos = at + piece.search(/\S/);
      area.focus();
      area.setSelectionRange(pos, pos);
      area.scrollTop = area.value.slice(0, pos).split("\n").length * 23 - 60;
      lastSlide = i;
      return;
    }
    at += piece.length + (area.value.slice(at + piece.length).match(/^\n?---?/)?.[0].length ?? 0);
  }
});

showSaved((await (await fetch(`/d/${slug}/meta`)).json()).unpublished);
