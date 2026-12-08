import {
  Alert, AppBar, Avatar, Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Divider,
  IconButton, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, Menu, MenuItem, Stack, Toolbar, Tooltip, Typography,
} from "@mui/material";
import ArrowDownwardRounded from "@mui/icons-material/ArrowDownwardRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import GridViewRounded from "@mui/icons-material/GridViewRounded";
import PermMediaRounded from "@mui/icons-material/PermMediaRounded";
import PublishRounded from "@mui/icons-material/PublishRounded";
import SlideshowRounded from "@mui/icons-material/SlideshowRounded";
import SpeakerNotesRounded from "@mui/icons-material/SpeakerNotesRounded";
import UploadRounded from "@mui/icons-material/UploadRounded";
import ViewWeekRounded from "@mui/icons-material/ViewWeekRounded";
import VisibilityRounded from "@mui/icons-material/VisibilityRounded";
import WidgetsRounded from "@mui/icons-material/WidgetsRounded";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { widgets } from "../widgets";
import { Mark } from "./ui/Logo";
import { mount, ThemeToggle } from "./ui/mui";

type Asset = { name: string; size: number };
type Status = "editing" | "invalid" | "draft" | "publishing" | "published";

const STATUS: Record<Status, string> = {
  editing: "Editing…",
  invalid: "Not saved",
  draft: "Draft saved, not published",
  publishing: "Publishing to GitHub…",
  published: "Published",
};

const slug = location.pathname.split("/")[2]!;
const [source, meta] = await Promise.all([
  fetch(`/d/${slug}/raw`).then((r) => r.text()),
  fetch(`/d/${slug}/meta`).then((r) => r.json() as Promise<{ title: string; unpublished: boolean }>),
]);
document.title = `Edit: ${meta.title}`;

// Mirrors parseDeck: slides split on "---" and "--" lines, in document order, empty ones dropped.
const SEP = /^---?$/m;
const fmtSize = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.ceil(n / 1e3)} kB`);
const assetUrl = (name: string) => `/d/${slug}/assets/${encodeURIComponent(name)}`;

const Insert = ({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) => (
  <Button size="small" color="secondary" startIcon={icon} onClick={onClick}>{label}</Button>
);

function MediaPanel({ files, onInsert, onUpload, onDelete, onClose }: {
  files: Asset[] | null; onInsert: (name: string) => void; onUpload: () => void; onDelete: (a: Asset) => void; onClose: () => void;
}) {
  return (
    <Box component="aside" aria-label="Media library" sx={{ borderLeft: 1, borderColor: "divider", overflow: "auto", p: 2 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1 }}>
        <Typography variant="h6" component="h2" sx={{ flex: 1 }}>Media</Typography>
        <Button variant="contained" size="small" startIcon={<UploadRounded />} onClick={onUpload}>Upload</Button>
        <IconButton aria-label="Close media" onClick={onClose}><CloseRounded /></IconButton>
      </Stack>
      {files?.length === 0 && (
        <Typography variant="body2" color="text.secondary">Nothing uploaded yet. Upload, drop a file on the text, or paste an image.</Typography>
      )}
      <List dense>
        {files?.map((a) => (
          <ListItem
            key={a.name} disablePadding
            secondaryAction={<IconButton edge="end" aria-label={`Delete ${a.name}`} onClick={() => onDelete(a)}><DeleteOutlineRounded /></IconButton>}
          >
            <ListItemButton
              draggable title="Click to insert, or drag into the text" sx={{ borderRadius: 3 }}
              onClick={() => onInsert(a.name)} onDragStart={(e) => e.dataTransfer.setData("text/plain", `\n![](${a.name})\n`)}
            >
              <ListItemAvatar>
                <Avatar variant="rounded" sx={{ width: 64, height: 48, mr: 1.5, bgcolor: "action.hover" }}>
                  {/\.(mp4|webm)$/i.test(a.name)
                    ? <video src={assetUrl(a.name)} muted loop autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <img src={assetUrl(a.name)} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                </Avatar>
              </ListItemAvatar>
              <ListItemText primary={a.name} secondary={fmtSize(a.size)} slotProps={{ primary: { noWrap: true } }} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );
}

function Editor() {
  const area = useRef<HTMLTextAreaElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastSlide = useRef(-1);
  const [status, setStatus] = useState<Status>(meta.unpublished ? "draft" : "published");
  const [error, setError] = useState("");
  const [files, setFiles] = useState<Asset[] | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [widgetMenu, setWidgetMenu] = useState<HTMLElement | null>(null);
  const [deleting, setDeleting] = useState<Asset | null>(null);

  async function save() {
    const res = await fetch(`/d/${slug}/raw`, { method: "PUT", body: area.current!.value });
    if (!res.ok) {
      setError(await res.text()); // the server keeps the last good draft
      return setStatus("invalid");
    }
    setError("");
    setStatus((await res.json()).unpublished ? "draft" : "published");
    frame.current?.contentWindow?.location.reload();
  }

  function changed() {
    setStatus("editing");
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 600);
  }

  function insert(text: string) {
    const a = area.current!;
    a.setRangeText(text, a.selectionStart, a.selectionEnd, "end");
    a.focus();
    changed();
  }

  async function publish() {
    setStatus("publishing");
    const res = await fetch(`/d/${slug}/publish`, { method: "POST" });
    if (res.ok) {
      setError("");
      return setStatus("published");
    }
    setError(await res.text());
    setStatus("draft");
  }

  const loadMedia = async () => setFiles(await (await fetch(`/d/${slug}/assets`)).json());

  async function upload(list: Iterable<File>) {
    for (const file of list) {
      const name = file.name === "image.png" ? `paste-${Date.now()}.png` : file.name; // pasted clipboard images are all called image.png
      const res = await fetch(`/d/${slug}/upload?name=${encodeURIComponent(name)}`, { method: "POST", body: file });
      if (res.ok) insert(`\n![](${(await res.json()).name})\n`);
      else setError(await res.text());
    }
    if (mediaOpen) loadMedia();
  }

  async function removeAsset() {
    await fetch(assetUrl(deleting!.name), { method: "DELETE" });
    setDeleting(null);
    loadMedia();
  }

  function toggleMedia() {
    if (!mediaOpen) loadMedia();
    setMediaOpen(!mediaOpen);
  }

  /** Tells the preview which slide the cursor is in. */
  function follow() {
    const a = area.current!;
    const slide = a.value.slice(0, a.selectionStart).split(SEP).slice(0, -1).filter((s) => s.trim()).length;
    if (slide === lastSlide.current) return;
    lastSlide.current = slide;
    frame.current?.contentWindow?.postMessage({ slide }, location.origin);
  }

  // A slide picked on the preview's canvas moves the cursor to that slide's text.
  useEffect(() => {
    const onPick = (e: MessageEvent) => {
      const i = e.data?.pick;
      if (e.origin !== location.origin || !Number.isInteger(i)) return;
      const a = area.current!;
      let at = 0;
      let n = 0;
      for (const piece of a.value.split(SEP)) {
        if (piece.trim() && n++ === i) {
          const pos = at + piece.search(/\S/);
          a.focus();
          a.setSelectionRange(pos, pos);
          a.scrollTop = a.value.slice(0, pos).split("\n").length * 23 - 60;
          lastSlide.current = i;
          return;
        }
        at += piece.length + (a.value.slice(at + piece.length).match(/^\n?---?/)?.[0].length ?? 0);
      }
    };
    addEventListener("message", onPick);
    return () => removeEventListener("message", onPick);
  }, []);

  const statusColor = status === "invalid" ? "error.main" : status === "published" ? "success.main" : "text.secondary";

  return (
    <Box sx={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Toolbar variant="dense" sx={{ gap: 1.5, flexWrap: "wrap", py: 1 }}>
          <Tooltip title="All decks">
            <IconButton href="/" aria-label="All decks"><Mark size={24} /></IconButton>
          </Tooltip>
          <Typography noWrap sx={{ fontWeight: 500, maxWidth: 220 }}>{meta.title}</Typography>
          <Divider orientation="vertical" flexItem />
          <Stack direction="row" sx={{ flexWrap: "wrap" }}>
            <Insert icon={<ArrowForwardRounded />} label="New column" onClick={() => insert("\n\n---\n\n## Title\n\n")} />
            <Insert icon={<ArrowDownwardRounded />} label="Slide below" onClick={() => insert("\n\n--\n\n## Title\n\n")} />
            <Insert icon={<VisibilityRounded />} label="Reveal step" onClick={() => insert(" {step}")} />
            <Insert icon={<ViewWeekRounded />} label="Columns" onClick={() => insert("\n|||\n")} />
            <Insert icon={<SpeakerNotesRounded />} label="Notes" onClick={() => insert("\n???\nWhat to say on this slide.\n")} />
            <Button size="small" color="secondary" startIcon={<WidgetsRounded />} onClick={(e) => setWidgetMenu(e.currentTarget)} aria-haspopup="menu">Widget</Button>
            <Insert icon={<PermMediaRounded />} label="Media" onClick={toggleMedia} />
          </Stack>
          <Typography role="status" variant="body2" sx={{ ml: "auto", color: statusColor }}>{STATUS[status]}</Typography>
          <Button variant="contained" startIcon={<PublishRounded />} disabled={status !== "draft"} onClick={publish}>Publish</Button>
          <Tooltip title="All slides">
            <IconButton aria-label="Show all slides in the preview" onClick={() => frame.current?.contentWindow?.postMessage({ canvas: true }, location.origin)}>
              <GridViewRounded />
            </IconButton>
          </Tooltip>
          <Tooltip title="Present">
            <IconButton href={`/d/${slug}`} aria-label="Present"><SlideshowRounded /></IconButton>
          </Tooltip>
          <ThemeToggle />
        </Toolbar>
      </AppBar>
      {error && <Alert severity="error" onClose={() => setError("")} sx={{ borderRadius: 0, whiteSpace: "pre-wrap" }}>{error}</Alert>}
      <Box sx={{
        flex: 1, minHeight: 0, display: "grid",
        gridTemplate: { xs: "1fr 1fr / 1fr", md: `1fr / minmax(0, 1fr) minmax(0, 1.2fr)${mediaOpen ? " 340px" : ""}` },
      }}>
        <Box
          component="textarea" ref={area} defaultValue={source} spellCheck={false} aria-label="Deck source"
          onInput={changed} onClick={follow} onKeyUp={follow} onFocus={follow}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const dropped = [...e.dataTransfer.files];
            if (!dropped.length) return; // text dragged from the media library drops in as usual
            e.preventDefault();
            upload(dropped);
          }}
          onPaste={(e) => {
            const pasted = [...e.clipboardData.files];
            if (!pasted.length) return;
            e.preventDefault();
            upload(pasted);
          }}
          sx={{
            resize: "none", border: 0, borderRight: 1, borderColor: "divider", p: 2.5, m: 0, outline: "none", tabSize: 2,
            font: '14px/1.65 "Google Sans Code", ui-monospace, monospace', fontVariantLigatures: "none",
            bgcolor: "background.default", color: "text.primary",
          }}
        />
        <Box
          component="iframe" ref={frame} src={`/d/${slug}?preview`} title="Preview"
          onLoad={() => { lastSlide.current = -1; follow(); }}
          sx={{ width: "100%", height: "100%", border: 0 }}
        />
        {mediaOpen && (
          <MediaPanel files={files} onInsert={(n) => insert(`\n![](${n})\n`)} onUpload={() => picker.current!.click()} onDelete={setDeleting} onClose={toggleMedia} />
        )}
      </Box>
      <input ref={picker} type="file" hidden multiple accept="image/*,video/mp4,video/webm" onChange={(e) => upload([...(e.target.files ?? [])])} />
      <Menu anchorEl={widgetMenu} open={!!widgetMenu} onClose={() => setWidgetMenu(null)}>
        {Object.entries(widgets).map(([name, w]) => (
          <MenuItem key={name} onClick={() => { setWidgetMenu(null); insert(`\n${w.snippet}`); }}>{name}</MenuItem>
        ))}
      </Menu>
      <Dialog open={!!deleting} onClose={() => setDeleting(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete {deleting?.name}?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {deleting && area.current?.value.includes(`](${deleting.name})`)
              ? "This file is still used in the deck. Its slide will show a broken image."
              : "It is removed from GitHub."}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button color="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={removeAsset}>Delete file</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

mount(document.querySelector("#app")!)(<Editor />);
