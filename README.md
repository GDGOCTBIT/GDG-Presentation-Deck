# Intero-PPT

Interactive, synced slide decks for the Git/GitHub workshop. Prototype: password login, in-memory state.

```sh
bun install
cp .env.example .env   # set PRESENTER_PASSWORD
bun run dev            # http://localhost:3000
bun test
```

- Decks are Markdown in `decks/`, slides split by `---`. Widgets are fenced blocks: `git-graph` (steps, optional `sandbox: true`) and `poll`.
- Open the site and press **Presenter login** to drive the room. Viewers follow live; if they navigate away, **Back to live** rejoins.
- Restart the server after editing a deck.
