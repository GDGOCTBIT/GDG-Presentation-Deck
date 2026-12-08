# Intero-PPT

An engine for interactive, live-synced slide decks, plus the decks themselves. It runs on Cloudflare Workers: one Durable Object per deck holds the live room, and decks are read from and published to this GitHub repository.

```sh
bun install
cp .dev.vars.example .dev.vars   # fill in the three secrets
bun run build && bun run dev     # http://localhost:8787
bun test && bun run typecheck
```

Local development reads and publishes decks on GitHub too, using the token in `.dev.vars`. To avoid committing to `main` while testing, add `GITHUB_BRANCH=<a test branch>` to `.dev.vars`.

Open **`decks/feature-tour`** in the editor: every feature below is shown there, with its source.

Agents: read [`llms.txt`](llms.txt) for the full deck format and how to convert PowerPoint decks, and validate with `bun run check <slug>`.

## Using it

- `/` is the presenter library: log in, see every deck, create one, copy its viewer link, or delete one (its files are removed from GitHub; git history keeps them).
- `/d/<slug>` is the deck. Viewers follow live (arrow keys leave the feed, **Back to live** rejoins). Only a logged-in presenter drives the room.
- `/d/<slug>/edit` is the editor: Markdown on the left, live preview on the right that follows your cursor. Changes save as a draft within a second, and everyone watching sees them; **Publish** commits the draft to GitHub. **Canvas** shows the whole deck in the preview; click a slide to jump the cursor to it. **Media** opens the deck's library: upload, click or drag to insert, delete. Dropping or pasting a file onto the text uploads it too.
- Press `O` anywhere for the canvas: every slide as a live thumbnail on a board. Drag to pan, scroll or pinch to zoom, click to open.
- Everyone: reactions float up on every screen. Keys: `Space` next in order, `← →` between columns, `↑ ↓` within a column, `O` canvas, `F` fullscreen, `T` theme, `?` shortcuts.
- Presenter: `N` speaker notes, `L` laser pointer (mirrored to everyone), `C` confetti for everyone, `Q` join QR code.

The QR code shows the address the presenter's browser uses, so present from the public or LAN address, not `localhost`.

## Writing a deck

A deck is a folder: `decks/<slug>/deck.md` and `decks/<slug>/assets/`. Slides form a grid: `---` on its own line starts a new column, `--` stacks the next slide below the current one. A deck with only `---` is a plain row of slides.

| Write | Get |
|---|---|
| `- text {step}` | Revealed on the next press. Also `{step:left}`, `{step:zoom}`, `{step:mark}` (highlighter), `{step:strike}` |
| `\|\|\|` on its own line | Two (or more) columns; a leading heading stays on top |
| `![](meme.gif)`, `![](clip.mp4)` | Image or looping video from the deck's assets |
| `???` on its own line | Speaker notes for the rest of the slide, sent only to the presenter |

### Widgets (one fenced block per slide)

| Block | What it does |
|---|---|
| `scene` | Animated diagram written as code: `box`/`chip`/`circle`/`text`/`arrow`, then `step:` lines that `show`, `hide`, `move`, `glow`, `dim`, `pulse`, `color`, `label`. Syntax at the top of `widgets/scene.ts` |
| `git-graph` | Live commit graph driven by `- commit`, `- checkout -b x`, `- merge x`, `- rebase x`; `sandbox: true` lets viewers type commands |
| `walkthrough` | Code with a moving focus: `focus: 1-2 \| 4 \| 6-8`, then the code |
| `terminal` | Each `$ command` types out on a step, followed by its output |
| `poll` | Multiple choice with live counts and the answer revealed after voting |
| `ask` | Open question; answers form a live word cloud |
| `timer` | Countdown synced to when the room reached the slide |
| `embed` | A live https page in a frame (sites that forbid framing will not show) |

### Adding a widget

Write `widgets/<name>.ts` implementing `Widget` (`widgets/types.ts`) and register it in `widgets/index.ts`; the editor's insert menu picks it up. Add `accept` and `tally` to collect answers from the audience; the server stores one answer per viewer and broadcasts the tally.

Edit decks before the workshop: every save reloads connected viewers.

## Look and feel

The app follows the GDG On Campus brand: Google's four colours, their pastels as slide backgrounds (each column takes the next one), ink outlines, pill shapes and Google Sans. The library, editor and player controls are [MUI](https://mui.com/) with Material Icons; the theme is in `src/ui/mui.tsx`, the slide styles in `public/style.css`, and the chapter name in the logo is `CHAPTER` in `src/ui/Logo.tsx`.

## How it is built

- `worker/index.ts` handles requests: login (an HMAC-signed cookie), pages, the deck library and media, and forwards each deck's traffic to its room.
- `worker/room.ts` is a Durable Object per deck: WebSockets (with hibernation), live position, answers and the editing draft, all in Durable Object storage, so restarts and redeploys keep the room.
- `worker/github.ts` reads and commits files with the GitHub Contents API. A commit made on GitHub directly is picked up within a minute, unless the deck has an unpublished draft. Publishing over a newer GitHub version asks you to publish a second time.
- Media is committed to `decks/<slug>/assets/` and served by the Worker through Cloudflare's cache.
- `src/` and `widgets/` are shared by the browser and the Worker; `bun run build` bundles the browser code (React and MUI included) into `public/`.

## Deploying to Cloudflare

1. Create a fine-grained GitHub token: *Settings → Developer settings → Fine-grained tokens*. Resource owner `GDGOCTBIT`, only the repository `GDG-Presentation-Deck`, permission **Contents: Read and write**. If the organisation requires approval for fine-grained tokens, an owner must approve it.
2. Log in and set the secrets:
   ```sh
   bunx wrangler login
   bunx wrangler secret put PRESENTER_PASSWORD
   bunx wrangler secret put SESSION_SECRET   # e.g. the output of: openssl rand -hex 32
   bunx wrangler secret put GITHUB_TOKEN
   ```
3. `bun run deploy`. Wrangler prints the `*.workers.dev` address; add a custom domain in the Cloudflare dashboard if you want one.

To deploy on every push instead, connect the repository in the dashboard (*Workers & Pages → your Worker → Settings → Builds*): build command `bun run build`, deploy command `bunx wrangler deploy`, and exclude `decks/*` from the build watch paths so publishing a deck does not redeploy the site.

Durable Objects with SQLite storage are available on the Workers Free plan; 60 to 200 viewers in one room is well within a single Durable Object.
