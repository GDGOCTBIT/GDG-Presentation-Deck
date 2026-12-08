# Intero-PPT

A small engine for interactive, live-synced slide decks, plus the decks themselves. Prototype: password login, in-memory room state.

```sh
bun install
cp .env.example .env   # set PRESENTER_PASSWORD
bun run dev            # http://localhost:3000
bun test
```

## Using it

- `/` is the presenter library: log in, see every deck, create one, copy its viewer link.
- `/d/<slug>` is the deck. Viewers open this link and follow live (arrow keys leave the feed, **Back to live** rejoins). Only a logged-in presenter drives the room.
- `/d/<slug>/edit` is the editor: Markdown on the left, live preview on the right that follows your cursor, autosave. Drop or paste images, GIFs and mp4/webm onto the text to upload them.
- Everyone can send reactions; they float up on every screen. The bar shows how many people are watching and hides itself when the mouse rests.
- Keys: `→`/`Space` next, `←` back, `F` fullscreen, `T` light/dark theme, `N` speaker notes (presenter).

## A deck is a folder

```
decks/<slug>/deck.md      slides separated by ---
decks/<slug>/assets/      uploaded media; reference by bare name: ![](meme.gif)
```

- `- text {step}` reveals that line on the next press (works on images too).
- A `.mp4`/`.webm` in image syntax becomes a looping video.
- A line of `???` starts the slide's speaker notes. Only the presenter receives them.
- Fenced widgets: `git-graph` (script of git commands, optional `sandbox: true`) and `poll`.

## Adding a widget

Write `widgets/<name>.ts` implementing `Widget` (`widgets/types.ts`), register it in `widgets/index.ts`. The editor gets an insert button for it automatically. Polls are the one widget the server knows about (it counts votes).

Edit decks before the workshop: every save reloads connected viewers.
