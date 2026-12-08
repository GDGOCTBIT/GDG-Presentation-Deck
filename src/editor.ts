import { widgets } from "../widgets";
import { themeButton } from "./theme";

const slug = location.pathname.split("/")[2]!;
const bar = document.querySelector<HTMLElement>("#bar")!;
const area = document.querySelector<HTMLTextAreaElement>("#src")!;
const frame = document.querySelector<HTMLIFrameElement>("#preview")!;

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
}

let timer: ReturnType<typeof setTimeout>;
async function save() {
  const res = await fetch(`/d/${slug}/raw`, { method: "PUT", body: area.value });
  status.classList.toggle("err", !res.ok);
  status.textContent = res.ok ? "Saved" : await res.text();
  if (res.ok) frame.contentWindow?.location.reload();
}
area.addEventListener("input", () => {
  status.classList.remove("err");
  status.textContent = "Editing…";
  clearTimeout(timer);
  timer = setTimeout(save, 600);
});

area.addEventListener("dragover", (e) => e.preventDefault());
area.addEventListener("drop", (e) => {
  e.preventDefault();
  upload(e.dataTransfer?.files ?? []);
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
    button("Slide", () => insert("\n\n---\n\n## Title\n\n")),
    button("Reveal step", () => insert(" {step}")),
    button("Notes", () => insert("\n???\nWhat to say on this slide.\n")),
    button("Image or video", () => picker.click()),
    button("Columns", () => insert("\n|||\n")),
    widgetPicker(),
  ),
  status,
  themeButton(),
);

// Keep the preview on the slide being edited. Mirrors parseDeck: slides split on "---" lines, empty ones dropped.
let lastSlide = -1;
function follow() {
  const before = area.value.slice(0, area.selectionStart).split(/^---$/m);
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
