# Intero-PPT

An engine for interactive, live-synced slide decks, plus the decks themselves. Prototype: password login, in-memory room state.

```sh
bun install
cp .env.example .env   # set PRESENTER_PASSWORD
bun run dev            # http://localhost:3000
bun test
```

Open **`decks/feature-tour`** in the editor: every feature below is shown there, with its source.

Agents: read [`llms.txt`](llms.txt) for the full deck format and how to convert PowerPoint decks, and validate with `bun run check <slug>`.

## Using it

- `/` is the presenter library: log in, see every deck, create one, copy its viewer link.
- `/d/<slug>` is the deck. Viewers follow live (arrow keys leave the feed, **Back to live** rejoins). Only a logged-in presenter drives the room.
- `/d/<slug>/edit` is the editor: Markdown on the left, live preview on the right that follows your cursor, autosave. **Canvas** shows the whole deck in the preview; click a slide to jump the cursor to it. **Media** opens the deck's library: upload, click or drag to insert, delete. Dropping or pasting a file onto the text uploads it too.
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
