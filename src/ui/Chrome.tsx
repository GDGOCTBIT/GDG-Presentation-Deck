import AdsClickRounded from "@mui/icons-material/AdsClickRounded";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import EditRounded from "@mui/icons-material/EditRounded";
import FullscreenExitRounded from "@mui/icons-material/FullscreenExitRounded";
import FullscreenRounded from "@mui/icons-material/FullscreenRounded";
import GridViewRounded from "@mui/icons-material/GridViewRounded";
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import HomeRounded from "@mui/icons-material/HomeRounded";
import KeyboardArrowDownRounded from "@mui/icons-material/KeyboardArrowDownRounded";
import KeyboardRounded from "@mui/icons-material/KeyboardRounded";
import LoginRounded from "@mui/icons-material/LoginRounded";
import QrCode2Rounded from "@mui/icons-material/QrCode2Rounded";
import SensorsRounded from "@mui/icons-material/SensorsRounded";
import SettingsRemoteRounded from "@mui/icons-material/SettingsRemoteRounded";
import SpeakerNotesRounded from "@mui/icons-material/SpeakerNotesRounded";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { type FormEvent, type ReactElement, type ReactNode, useState } from "react";
import { REACTIONS } from "../shared";
import { Lockup } from "./Logo";

export type Overlay = "qr" | "help" | null;

export type ChromeState = {
  preview: boolean;
  presenter: boolean;
  slug: string;
  slide: number;
  total: number;
  following: boolean;
  online: number;
  hasBelow: boolean;
  notes: string | null;
  laser: boolean;
  overlay: Overlay;
  qrSvg: string;
};

export type ChromeActions = {
  prev(): void;
  next(): void;
  down(): void;
  backToLive(): void;
  canvas(): void;
  fullscreen(): void;
  toggle(o: Exclude<Overlay, null>): void;
  close(): void;
  notes(): void;
  laser(): void;
  react(emoji: string): void;
};

type ToolProps = {
  title: string;
  onClick?: () => void;
  pressed?: boolean;
  href?: string;
  desktop?: boolean;
  children: ReactElement;
};

const Tool = ({ title, onClick, pressed, href, desktop, children }: ToolProps) => {
  const sx = desktop ? { display: { xs: "none", sm: "inline-flex" } } : undefined;
  return (
    <Tooltip title={title}>
      {href ? (
        <IconButton href={href} aria-label={title} sx={sx}>
          {children}
        </IconButton>
      ) : (
        <IconButton
          onClick={onClick}
          aria-label={title}
          aria-pressed={pressed}
          color={pressed ? "primary" : "default"}
          sx={sx}
        >
          {children}
        </IconButton>
      )}
    </Tooltip>
  );
};

const Pill = ({ children }: { children: ReactNode }) => (
  <Paper
    variant="outlined"
    sx={{
      borderRadius: 999,
      px: 0.5,
      py: 0.25,
      display: "flex",
      alignItems: "center",
      gap: 0.25,
      flexWrap: "wrap",
      "& .MuiIconButton-root": { p: 0.75 },
      "& .MuiIconButton-root:not([aria-pressed=true])": { color: "text.primary" },
      "& .MuiSvgIcon-root": { fontSize: "1.05rem" },
    }}
  >
    {children}
  </Paper>
);

const Counter = ({ slide, total }: { slide: number; total: number }) => (
  <Typography sx={{ px: 0.75, fontSize: "0.75rem", fontVariantNumeric: "tabular-nums" }}>
    {slide + 1} / {total}
  </Typography>
);

const KEYS: [string, string][] = [
  ["Space →", "Next, in order"],
  ["←", "Previous"],
  ["↑ ↓", "Up or down a column"],
  ["O", "All slides on a canvas"],
  ["F", "Fullscreen"],
  ["?", "This list"],
  ["Esc", "Close"],
];
const PRESENTER_KEYS: [string, string][] = [
  ["N", "Speaker notes"],
  ["L", "Laser pointer"],
  ["C", "Confetti for everyone"],
  ["Q", "Join QR code"],
];

function LoginDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [wrong, setWrong] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/login", { method: "POST", body: JSON.stringify({ password }) });
    if (res.ok) location.reload();
    else setWrong(true);
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { component: "form", onSubmit: submit } }}
    >
      <DialogTitle>Presenter login</DialogTitle>
      <DialogContent>
        <TextField
          type="password"
          label="Presenter password"
          autoComplete="current-password"
          autoFocus
          required
          fullWidth
          sx={{ mt: 1 }}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setWrong(false);
          }}
          error={wrong}
          helperText={wrong ? "That password is not right. Ask the person running the workshop." : " "}
        />
      </DialogContent>
      <DialogActions sx={{ p: 2.5, pt: 0 }}>
        <Button color="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" startIcon={<LoginRounded />}>
          Log in
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** The stage remote: two full-height buttons and nothing else, so the presenter can walk around with a phone. */
export function Remote({
  presenter,
  ready,
  prev,
  next,
}: {
  presenter: boolean;
  ready: boolean;
  prev(): void;
  next(): void;
}) {
  const [login, setLogin] = useState(!presenter);
  if (!presenter)
    return (
      <Box sx={{ position: "fixed", inset: 0, display: "grid", placeItems: "center" }}>
        <Button variant="contained" size="large" startIcon={<LoginRounded />} onClick={() => setLogin(true)}>
          Presenter login
        </Button>
        <LoginDialog open={login} onClose={() => setLogin(false)} />
      </Box>
    );
  const half = {
    flex: 1,
    borderRadius: 0,
    bgcolor: "background.paper",
    color: "text.primary",
    "&:active": { bgcolor: "action.selected" },
  };
  return (
    <Box sx={{ position: "fixed", inset: 0, display: "flex", gap: "3px", bgcolor: "text.primary" }}>
      <Button aria-label="Previous" disabled={!ready} onClick={prev} sx={half}>
        <ChevronLeftRounded sx={{ fontSize: "min(56vw, 18rem)" }} />
      </Button>
      <Button aria-label="Next" disabled={!ready} onClick={next} sx={half}>
        <ChevronRightRounded sx={{ fontSize: "min(56vw, 18rem)" }} />
      </Button>
    </Box>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <IconButton aria-label="Close" onClick={onClick} sx={{ position: "absolute", right: 12, top: 12 }}>
      <CloseRounded />
    </IconButton>
  );
}

export function Chrome({ s, a }: { s: ChromeState; a: ChromeActions }) {
  const [login, setLogin] = useState(false);
  const progress = (
    <LinearProgress
      variant="determinate"
      value={((s.slide + 1) / s.total) * 100}
      color="warning"
      sx={{ position: "fixed", inset: "0 0 auto 0", height: 4, bgcolor: "transparent" }}
    />
  );

  if (s.preview) {
    return (
      <>
        {progress}
        <Box id="hud" sx={{ position: "fixed", right: 12, bottom: 12 }}>
          <Pill>
            <Counter slide={s.slide} total={s.total} />
            <Tool title="All slides (O)" onClick={a.canvas}>
              <GridViewRounded />
            </Tool>
          </Pill>
        </Box>
      </>
    );
  }

  const fullscreen = !!document.fullscreenElement;
  const url = `${location.origin}/d/${s.slug}`;
  return (
    <>
      {progress}
      <Box
        aria-hidden
        sx={{ position: "fixed", top: { xs: 14, sm: 18 }, left: { xs: 16, sm: 22 }, pointerEvents: "none" }}
      >
        <Lockup size={36} />
      </Box>

      <Box
        id="hud"
        component="footer"
        sx={{
          position: "fixed",
          inset: "auto 0 0 0",
          display: "flex",
          gap: 1,
          p: 1.5,
          flexDirection: { xs: "column-reverse", sm: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "center", sm: "flex-end" },
        }}
      >
        <Pill>
          {REACTIONS.map((emoji) => (
            <IconButton
              key={emoji}
              aria-label={`React ${emoji}`}
              onClick={() => a.react(emoji)}
              sx={{ fontSize: "0.95rem", width: "1.9em", height: "1.9em", "&:active": { transform: "scale(1.3)" } }}
            >
              {emoji}
            </IconButton>
          ))}
        </Pill>
        <Stack
          direction="row"
          sx={{ alignItems: "center", flexWrap: "wrap", justifyContent: { xs: "center", sm: "flex-end" }, gap: 1 }}
        >
          {!s.presenter && !s.following && (
            <Button variant="contained" color="warning" startIcon={<SensorsRounded />} onClick={a.backToLive}>
              Back to live
            </Button>
          )}
          <Pill>
            <Tool title="Previous" onClick={a.prev}>
              <ChevronLeftRounded />
            </Tool>
            <Counter slide={s.slide} total={s.total} />
            <Tool title="Next (Space)" onClick={a.next}>
              <ChevronRightRounded />
            </Tool>
            {s.hasBelow && (
              <Tool title="Slide below (↓)" onClick={a.down}>
                <KeyboardArrowDownRounded />
              </Tool>
            )}
            <Divider orientation="vertical" flexItem sx={{ mx: 0.5, my: 1 }} />
            <Tooltip title="People watching">
              <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", px: 0.75 }}>
                <GroupsRounded />
                <Typography sx={{ fontSize: "0.75rem", fontVariantNumeric: "tabular-nums" }}>{s.online}</Typography>
              </Stack>
            </Tooltip>
            <Tool title="All slides (O)" onClick={a.canvas}>
              <GridViewRounded />
            </Tool>
            <Tool title={fullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"} onClick={a.fullscreen} desktop>
              {fullscreen ? <FullscreenExitRounded /> : <FullscreenRounded />}
            </Tool>
            <Tool title="Keyboard shortcuts (?)" onClick={() => a.toggle("help")} desktop>
              <KeyboardRounded />
            </Tool>
          </Pill>
          <Pill>
            {s.presenter ? (
              <>
                <Tool title="Speaker notes (N)" onClick={a.notes} pressed={s.notes !== null}>
                  <SpeakerNotesRounded />
                </Tool>
                <Tool title="Laser pointer (L)" onClick={a.laser} pressed={s.laser}>
                  <AdsClickRounded />
                </Tool>
                <Tool title="Join QR code (Q)" onClick={() => a.toggle("qr")} pressed={s.overlay === "qr"}>
                  <QrCode2Rounded />
                </Tool>
                <Tool title="Phone remote" href={`/d/${s.slug}?remote`}>
                  <SettingsRemoteRounded />
                </Tool>
                <Tool title="Edit deck" href={`/d/${s.slug}/edit`}>
                  <EditRounded />
                </Tool>
                <Tool title="All decks" href="/">
                  <HomeRounded />
                </Tool>
              </>
            ) : (
              <Tool title="Presenter login" onClick={() => setLogin(true)}>
                <LoginRounded />
              </Tool>
            )}
          </Pill>
        </Stack>
      </Box>

      {s.notes !== null && (
        <Paper
          variant="outlined"
          aria-label="Speaker notes"
          sx={{
            position: "fixed",
            left: 16,
            bottom: 76,
            width: "min(42ch, 90vw)",
            maxHeight: "45vh",
            overflow: "auto",
            px: 2.5,
            py: 1.5,
            fontSize: "0.85rem",
            "& p:first-of-type": { mt: 0 },
          }}
          dangerouslySetInnerHTML={{ __html: s.notes }}
        />
      )}

      <Dialog open={s.overlay === "qr"} onClose={a.close} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ textAlign: "center" }}>Join on your phone</DialogTitle>
        <CloseButton onClick={a.close} />
        <DialogContent sx={{ textAlign: "center" }}>
          <Box
            sx={{
              bgcolor: "#fff",
              p: 1.5,
              borderRadius: 4,
              border: 2,
              borderColor: "text.primary",
              "& svg": { display: "block", width: "100%", height: "auto" },
            }}
            dangerouslySetInnerHTML={{ __html: s.qrSvg }}
          />
          <Typography
            sx={{ mt: 2, fontFamily: '"Google Sans Code", monospace', fontWeight: 600, wordBreak: "break-all" }}
          >
            {url}
          </Typography>
        </DialogContent>
      </Dialog>

      <Dialog open={s.overlay === "help"} onClose={a.close} maxWidth="xs" fullWidth>
        <DialogTitle>Keyboard shortcuts</DialogTitle>
        <CloseButton onClick={a.close} />
        <DialogContent>
          <Box
            component="dl"
            sx={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "10px 20px", m: 0, alignItems: "center" }}
          >
            {[...KEYS, ...(s.presenter ? PRESENTER_KEYS : [])].map(([k, d]) => (
              <Box key={k} sx={{ display: "contents" }}>
                <dt>
                  <kbd>{k}</kbd>
                </dt>
                <Box component="dd" sx={{ m: 0, color: "text.secondary" }}>
                  {d}
                </Box>
              </Box>
            ))}
          </Box>
        </DialogContent>
      </Dialog>

      <LoginDialog open={login} onClose={() => setLogin(false)} />
    </>
  );
}
