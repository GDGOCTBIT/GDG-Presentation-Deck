import { createTheme, CssBaseline, ThemeProvider } from "@mui/material";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

/**
 * GDG brand: Google's four colours, ink outlines, pill shapes, Google Sans.
 * Text-bearing colours use Google's accessible shades (#1A73E8, #D93025, #188038) rather than the logo hues.
 */
const ink = "#1E1E1E";

const theme = createTheme({
  palette: {
    primary: { main: "#1A73E8" },
    secondary: { main: ink },
    error: { main: "#D93025" },
    success: { main: "#188038" },
    warning: { main: "#F9AB00" },
    background: { default: "#FFFFFF", paper: "#FFFFFF" },
    text: { primary: ink, secondary: "#5F6368" },
    divider: "#DADCE0",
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

export function Themed({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}

/** Renders into `el` inside the GDG theme. Call `render` again to update. */
export function mount(el: Element) {
  const root = createRoot(el);
  return (node: ReactNode) => root.render(<Themed>{node}</Themed>);
}
