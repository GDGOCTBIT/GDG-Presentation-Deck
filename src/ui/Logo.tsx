import { Box, Stack, Typography } from "@mui/material";

/** The chapter line under "Google Developer Group" in the GDG On Campus lockup. */
export const CHAPTER = "On Campus TBIT";

const BRAND = { blue: "#4285F4", red: "#EA4335", green: "#34A853", yellow: "#F9AB00" };

/** One bracket of the mark: a short arm tucked under a long one, both outlined in ink. */
const Bracket = ({ short, long, transform }: { short: string; long: string; transform: string }) => (
  <g transform={transform} strokeLinecap="round">
    <line x1="22" y1="33" x2="47" y2="14" stroke="var(--logo-ink)" strokeWidth="20" />
    <line x1="22" y1="33" x2="47" y2="14" stroke={short} strokeWidth="16.5" />
    <line x1="17" y1="36" x2="46" y2="58" stroke="var(--logo-ink)" strokeWidth="20" />
    <line x1="17" y1="36" x2="46" y2="58" stroke={long} strokeWidth="16.5" />
  </g>
);

/** The GDG bracket mark, drawn as vectors so it stays sharp and follows the theme's ink colour. */
export const Mark = ({ size = 32 }: { size?: number }) => (
  <Box component="svg" viewBox="5 2 110 68" role="img" aria-label="Google Developer Group" sx={{ height: size, width: "auto", display: "block", "--logo-ink": (t) => t.palette.text.primary }}>
    <Bracket short={BRAND.red} long={BRAND.blue} transform="" />
    <Bracket short={BRAND.yellow} long={BRAND.green} transform="rotate(180 60 36)" />
  </Box>
);

export const Lockup = ({ size = 36 }: { size?: number }) => (
  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
    <Mark size={size} />
    <Box sx={{ lineHeight: 1.15 }}>
      <Typography component="div" sx={{ fontSize: size * 0.5, fontWeight: 400 }}>Google Developer Group</Typography>
      <Typography component="div" sx={{ fontSize: size * 0.36, color: BRAND.blue, fontWeight: 500 }}>{CHAPTER}</Typography>
    </Box>
  </Stack>
);
