import { createTheme, CssBaseline, IconButton, ThemeProvider, Tooltip } from "@mui/material";
import DarkModeRounded from "@mui/icons-material/DarkModeRounded";
import LightModeRounded from "@mui/icons-material/LightModeRounded";
import { useMemo, useSyncExternalStore, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { getMode, subscribeMode, toggleTheme, type Mode } from "../theme";

/**
 * GDG brand: Google's four colours, ink outlines, pill shapes, Google Sans.
 * Text-bearing colours use Google's accessible shades (#1A73E8, #D93025, #188038) rather than the logo hues.
 */
function makeTheme(mode: Mode) {
  const dark = mode === "dark";
  const ink = dark ? "#E3E3E3" : "#1E1E1E";
  return createTheme({
    palette: {
      mode,
      primary: { main: dark ? "#8AB4F8" : "#1A73E8" },
      secondary: { main: ink },
      error: { main: dark ? "#F28B82" : "#D93025" },
      success: { main: dark ? "#81C995" : "#188038" },
      warning: { main: "#F9AB00" },
      background: { default: dark ? "#131314" : "#FFFFFF", paper: dark ? "#1E1F20" : "#FFFFFF" },
      text: { primary: ink, secondary: dark ? "#A8ABAF" : "#5F6368" },
      divider: dark ? "#3C4043" : "#DADCE0",
    },
    shape: { borderRadius: 16 },
    typography: {
      fontFamily: '"Google Sans", system-ui, sans-serif',
      h1: { fontWeight: 400 }, h2: { fontWeight: 400 }, h3: { fontWeight: 400 }, h4: { fontWeight: 400 },
      button: { textTransform: "none", fontWeight: 500, letterSpacing: 0 },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { borderRadius: 999, paddingInline: "1.1em" }, outlined: { borderWidth: 2, "&:hover": { borderWidth: 2 } } },
      },
      MuiCard: { styleOverrides: { root: { borderRadius: 24 } } },
      MuiPaper: { styleOverrides: { outlined: { borderWidth: 2, borderColor: ink } } },
      MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 999 }, multiline: { borderRadius: 16 } } },
      MuiTooltip: { defaultProps: { arrow: true } },
      MuiDialog: { styleOverrides: { paper: { borderRadius: 28 } } },
      MuiChip: { styleOverrides: { root: { fontWeight: 500 } } },
    },
  });
}

export function Themed({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(subscribeMode, getMode);
  const theme = useMemo(() => makeTheme(mode), [mode]);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      {children}
    </ThemeProvider>
  );
}

/** Renders into `el` inside the GDG theme. Call `render` again to update. */
export function mount(el: Element) {
  const root = createRoot(el);
  return (node: ReactNode) => root.render(<Themed>{node}</Themed>);
}

export function ThemeToggle() {
  const mode = useSyncExternalStore(subscribeMode, getMode);
  const label = mode === "light" ? "Switch to dark theme (T)" : "Switch to light theme (T)";
  return (
    <Tooltip title={label}>
      <IconButton onClick={toggleTheme} aria-label={label}>
        {mode === "light" ? <DarkModeRounded /> : <LightModeRounded />}
      </IconButton>
    </Tooltip>
  );
}
