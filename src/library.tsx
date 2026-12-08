import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import EditRounded from "@mui/icons-material/EditRounded";
import LinkRounded from "@mui/icons-material/LinkRounded";
import LoginRounded from "@mui/icons-material/LoginRounded";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Link,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { type FormEvent, type ReactNode, useState } from "react";
import { Lockup } from "./ui/Logo";
import { mount } from "./ui/mui";

type Deck = { slug: string; title: string; unpublished: boolean };

const ACCENTS = ["#4285F4", "#EA4335", "#F9AB00", "#34A853"];

function Login() {
  const [password, setPassword] = useState("");
  const [wrong, setWrong] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/login", { method: "POST", body: JSON.stringify({ password }) });
    if (res.ok) location.reload();
    else setWrong(true);
  }
  return (
    <Card variant="outlined" sx={{ p: { xs: 3, sm: 5 } }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Presenter login
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Log in to present, edit or create decks.
      </Typography>
      <Stack component="form" onSubmit={submit} spacing={2} sx={{ maxWidth: 480 }}>
        <TextField
          type="password"
          label="Presenter password"
          autoComplete="current-password"
          autoFocus
          slotProps={{ htmlInput: { required: true } }}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setWrong(false);
          }}
          error={wrong}
          helperText={wrong ? "That password is not right." : " "}
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          startIcon={<LoginRounded />}
          sx={{ alignSelf: "flex-start" }}
        >
          Log in
        </Button>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 4 }}>
        Here to watch? Open the deck link the presenter shared.
      </Typography>
    </Card>
  );
}

function CreateDeck() {
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/decks", { method: "POST", body: JSON.stringify({ title }) });
    if (res.ok) location.href = `/d/${(await res.json()).slug}/edit`;
    else setError(await res.text());
  }
  return (
    <Stack
      component="form"
      onSubmit={submit}
      direction={{ xs: "column", sm: "row" }}
      spacing={1.5}
      sx={{ alignItems: { sm: "flex-start" } }}
    >
      <TextField
        label="Name a new deck"
        fullWidth
        size="small"
        slotProps={{ htmlInput: { maxLength: 100, required: true } }}
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          setError("");
        }}
        error={!!error}
        helperText={error || undefined}
      />
      <Button type="submit" variant="contained" startIcon={<AddRounded />} sx={{ flexShrink: 0, height: 40 }}>
        Create deck
      </Button>
    </Stack>
  );
}

function DeleteDialog({ deck, onClose }: { deck: Deck | null; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    setBusy(true);
    const res = await fetch(`/d/${deck!.slug}`, { method: "DELETE" });
    if (res.ok) return location.reload();
    setError(await res.text());
    setBusy(false);
  }
  return (
    <Dialog open={!!deck} onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Delete “{deck?.title}”?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Its slides and media are removed from GitHub. You can still recover them from the repository's history.
        </DialogContentText>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 2.5, pt: 0 }}>
        <Button onClick={onClose} disabled={busy} color="secondary">
          Cancel
        </Button>
        <Button onClick={remove} disabled={busy} variant="contained" color="error" startIcon={<DeleteOutlineRounded />}>
          {busy ? "Deleting…" : "Delete deck"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function DeckRow({
  deck,
  accent,
  onCopy,
  onDelete,
}: {
  deck: Deck;
  accent: string;
  onCopy: () => void;
  onDelete: () => void;
}) {
  const { slug, title, unpublished } = deck;
  return (
    <Card variant="outlined" sx={{ p: 2, pl: 2.5 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", flex: 1, minWidth: 0 }}>
          <Box
            aria-hidden
            sx={{
              width: 14,
              height: 40,
              flexShrink: 0,
              borderRadius: 999,
              bgcolor: accent,
              border: 2,
              borderColor: "text.primary",
            }}
          />
          <Box sx={{ minWidth: 0 }}>
            <Link
              href={`/d/${slug}`}
              underline="hover"
              color="inherit"
              sx={{ fontSize: "1.15rem", fontWeight: 500, display: "block" }}
              noWrap
            >
              {title}
            </Link>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <Typography variant="body2" color="text.secondary" sx={{ fontFamily: '"Google Sans Code", monospace' }}>
                /d/{slug}
              </Typography>
              {unpublished && <Chip size="small" label="Unpublished draft" color="warning" variant="outlined" />}
            </Stack>
          </Box>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Button href={`/d/${slug}`} variant="contained" startIcon={<PlayArrowRounded />}>
            Present
          </Button>
          <Button href={`/d/${slug}/edit`} variant="outlined" color="secondary" startIcon={<EditRounded />}>
            Edit
          </Button>
          <Tooltip title="Copy viewer link">
            <IconButton onClick={onCopy} aria-label={`Copy viewer link for ${title}`}>
              <LinkRounded />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete deck">
            <IconButton onClick={onDelete} aria-label={`Delete ${title}`} color="error">
              <DeleteOutlineRounded />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>
    </Card>
  );
}

function Library({ decks }: { decks: Deck[] }) {
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState<Deck | null>(null);
  return (
    <>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", mb: 3 }}>
        <Typography variant="h3" component="h1">
          Decks
        </Typography>
        <Typography color="text.secondary">
          {decks.length} {decks.length === 1 ? "deck" : "decks"}
        </Typography>
      </Stack>
      <Box sx={{ mb: 4 }}>
        <CreateDeck />
      </Box>
      {decks.length ? (
        <Stack spacing={1.5}>
          {decks.map((d, i) => (
            <DeckRow
              key={d.slug}
              deck={d}
              accent={ACCENTS[i % ACCENTS.length]!}
              onDelete={() => setDeleting(d)}
              onCopy={async () => {
                await navigator.clipboard.writeText(`${location.origin}/d/${d.slug}`);
                setCopied(true);
              }}
            />
          ))}
        </Stack>
      ) : (
        <Typography color="text.secondary">No decks yet. Name one above to start.</Typography>
      )}
      <Snackbar open={copied} autoHideDuration={2500} onClose={() => setCopied(false)} message="Viewer link copied" />
      <DeleteDialog deck={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}

const Page = ({ children }: { children: ReactNode }) => (
  <Container maxWidth={false} sx={{ py: { xs: 3, sm: 5 }, px: { xs: 2, sm: 4, md: 6 } }}>
    <Box component="header" sx={{ mb: { xs: 4, sm: 7 } }}>
      <Lockup />
    </Box>
    <main>{children}</main>
  </Container>
);

const render = mount(document.querySelector("#app")!);
const res = await fetch("/api/decks");
if (res.ok)
  render(
    <Page>
      <Library decks={await res.json()} />
    </Page>,
  );
else if (res.status === 403)
  render(
    <Page>
      <Login />
    </Page>,
  );
else
  render(
    <Page>
      <Alert severity="error">Could not load decks: {await res.text()}</Alert>
    </Page>,
  );
