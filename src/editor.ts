import { widgets } from "../widgets";

const slug = location.pathname.split("/")[2]!;
const bar = document.querySelector<HTMLElement>("#bar")!;
const area = document.querySelector<HTMLTextAreaElement>("#src")!;
const frame = document.querySelector<HTMLIFrameElement>("#preview")!;

area.value = await (await fetch(`/d/${slug}/raw`)).text();
frame.src = `/d/${slug}?preview`;

const status = Object.assign(document.createElement("span"), { className: "status" });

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

bar.append(
  Object.assign(document.createElement("a"), { href: "/", textContent: "← Library" }),
  Object.assign(document.createElement("a"), { href: `/d/${slug}`, textContent: "Open deck" }),
  button("+ Slide", () => insert("\n\n---\n\n## Title\n\n")),
  button("+ Step", () => insert(" {step}")),
  button("+ Image / video", () => picker.click()),
  ...Object.entries(widgets).map(([name, w]) => button(`+ ${name}`, () => insert(`\n${w.snippet}`))),
  status,
);
