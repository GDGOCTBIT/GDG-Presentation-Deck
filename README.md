<div align="center">

<img src="public/favicon.svg" alt="GDG" width="96">

# GDG Presentation Deck

**Live, interactive slide decks for GDG On Campus TBIT workshops.**<br>
Write slides in Markdown. Present from any browser. Your audience follows along on their phones, votes, asks and reacts in real time.

[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflareworkers&logoColor=white)](https://workers.cloudflare.com/)
[![Durable Objects](https://img.shields.io/badge/Durable-Objects-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/durable-objects/)
[![Bun](https://img.shields.io/badge/Bun-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![MUI](https://img.shields.io/badge/MUI-Material%20Icons-007FFF?logo=mui&logoColor=white)](https://mui.com/)
[![Biome](https://img.shields.io/badge/Biome-lint%20%26%20format-60A5FA?logo=biome&logoColor=white)](https://biomejs.dev/)

<img src="docs/screenshots/cover.png" alt="The cover slide of the Git workshop deck" width="100%">

</div>

## Highlights

- **Live rooms.** The presenter drives; every viewer follows. Viewers can browse away and jump **Back to live**.
- **Audience in the loop.** Polls with live counts, open questions as a word cloud, emoji reactions, a synced timer, confetti and a mirrored laser pointer.
- **Slides that move.** Diagrams, git graphs, code walkthroughs and terminals animate step by step, all written as plain text.
- **Markdown editor.** Live preview that follows your cursor, a media library, drafts everyone sees at once and a **Publish** button that commits to GitHub.
- **GitHub is the database.** Each deck is a folder in this repository. Edit in the app, or commit Markdown directly.
- **GDG On Campus look.** Google's colours, Google Sans, ink outlines, MUI with Material Icons. Works on phones too: swipe between slides.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/git-graph.png" alt="An animated git graph of stacked pull requests"><br><sub><b>Git graph</b>: commits, branches, merges and rebases, step by step</sub></td>
    <td width="50%"><img src="docs/screenshots/poll.png" alt="A live poll with answer counts"><br><sub><b>Poll</b>: live counts, the right answer revealed</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/scene.png" alt="An animated diagram of the working directory, staging area and repository"><br><sub><b>Scene</b>: diagrams written as code</sub></td>
    <td><img src="docs/screenshots/canvas.png" alt="Every slide of a deck on a zoomable board"><br><sub><b>Canvas</b>: the whole deck on one board (press <kbd>O</kbd>)</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/editor.png" alt="The Markdown editor with a live preview"><br><sub><b>Editor</b>: Markdown on the left, live preview on the right</sub></td>
    <td><img src="docs/screenshots/library.png" alt="The deck library"><br><sub><b>Library</b>: present, edit, share or delete decks</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/mobile.png" alt="A poll on a phone" width="260"></p>

## Quick start

```sh
bun install
cp .dev.vars.example .dev.vars   # set PRESENTER_PASSWORD, SESSION_SECRET, GITHUB_TOKEN
bun run build && bun run dev     # http://localhost:8787
```

Local development reads and commits decks on GitHub with the token in `.dev.vars`. Add `GITHUB_BRANCH=<a test branch>` there to keep test commits off `main`.

| Script                 | Does                                          |
| ---------------------- | --------------------------------------------- |
| `bun run dev`          | Local Worker with live reload                 |
| `bun run build`        | Bundles the browser code into `public/`       |
| `bun run deploy`       | Deploys to Cloudflare                         |
| `bun test`             | Unit tests                                    |
| `bun run typecheck`    | TypeScript, browser and Worker                |
| `bun run lint`         | Biome lint and format check (`format` to fix) |
| `bun run check <slug>` | Validates a deck the way the server will      |

## Using it

| Where            | What                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| `/`              | Presenter library: log in, create, present, edit, copy the viewer link, delete                   |
| `/d/<slug>`      | The deck. Share this link; only a logged-in presenter drives the room                            |
| `/d/<slug>/edit` | The editor. Drafts save within a second and reach viewers at once; **Publish** commits to GitHub |

**Everyone:** <kbd>Space</kbd> <kbd>→</kbd> next · <kbd>←</kbd> previous · <kbd>↑</kbd> <kbd>↓</kbd> within a column · <kbd>O</kbd> canvas · <kbd>F</kbd> fullscreen · <kbd>?</kbd> shortcuts · swipe on phones<br>
**Presenter:** <kbd>N</kbd> notes · <kbd>L</kbd> laser · <kbd>C</kbd> confetti · <kbd>Q</kbd> join QR code<br>
**Phone remote:** open `/d/<slug>?remote` on your phone (or the remote button in the presenter bar) for two full-screen buttons, ← and →, that move the deck for everyone.

The QR code shows the address the presenter's browser uses, so present from the public address, not `localhost`.

## Writing a deck

A deck is `decks/<slug>/deck.md` plus `decks/<slug>/assets/`. Open **feature-tour** in the editor to see every feature with its source. Agents converting PowerPoint decks: read [`llms.txt`](llms.txt).

| Write                            | Get                                                                                           |
| -------------------------------- | --------------------------------------------------------------------------------------------- |
| `---` on its own line            | A new column of slides                                                                        |
| `--` on its own line             | A slide below the current one                                                                 |
| `- text {step}`                  | Revealed on the next press; also `{step:left}`, `{step:zoom}`, `{step:mark}`, `{step:strike}` |
| `\|\|\|` on its own line         | Side-by-side columns                                                                          |
| `![](meme.gif)`, `![](clip.mp4)` | Image or looping video from the deck's assets                                                 |
| `???` on its own line            | Speaker notes, sent only to the presenter                                                     |

One widget per slide, as a fenced block. Full syntax in [`llms.txt`](llms.txt).

| Block         | What it does                                                              |
| ------------- | ------------------------------------------------------------------------- |
| `scene`       | Boxes, chips, circles and arrows that show, move, glow and pulse per step |
| `git-graph`   | A live commit graph; `sandbox: true` lets viewers type git commands       |
| `walkthrough` | Code with a moving focus                                                  |
| `terminal`    | Commands type out, then print their output                                |
| `poll`        | Multiple choice with live counts                                          |
| `ask`         | Open question; answers form a word cloud                                  |
| `timer`       | Countdown synced to when the room reached the slide                       |
| `embed`       | A live web page in a frame                                                |

New widgets go in `widgets/<name>.ts` (the `Widget` type in `widgets/types.ts`) and are registered in `widgets/index.ts`. Add `accept` and `tally` to collect audience answers.

## How it works

```mermaid
flowchart LR
  P["Presenter<br/>library · editor · player"]
  V["Viewers<br/>phones and laptops"]

  subgraph CF["Cloudflare"]
    W["Worker<br/>worker/index.ts<br/>login, pages, media"]
    R[("Room Durable Object<br/>one per deck<br/>live slide, answers, draft")]
    C[("Edge cache<br/>media and code")]
  end

  GH[("GitHub repository<br/>decks/slug/deck.md<br/>decks/slug/assets")]

  P -- "HTTPS + WebSocket" --> W
  V -- "HTTPS + WebSocket" --> W
  W -- "forwards deck traffic" --> R
  W <--> C
  R -- "load, publish" --> GH
  W -- "list, upload, delete" --> GH
  R -. "slide, step, results,<br/>reactions, laser" .-> V
```

- **Worker** checks the HMAC-signed presenter cookie, serves pages, the library and media through Cloudflare's cache, and hands each deck's traffic to its room.
- **Room** keeps the viewers' WebSockets (hibernating while idle), the live position, answers and the editing draft in Durable Object storage, so restarts and deploys keep the room.
- **GitHub** stores decks and media. **Publish** commits the draft; commits made outside the app show up within a minute.
- **Browser** uses React and MUI for the controls and plain DOM and SVG for slides and widgets. Shared code ships as hashed chunks cached for a year.

## Deploying

1. Create a fine-grained GitHub token (_Settings → Developer settings → Fine-grained tokens_): owner `GDGOCTBIT`, only `GDG-Presentation-Deck`, **Contents: Read and write**, and a lifetime of 366 days or less (the organisation refuses longer ones).
2. Set the secrets and deploy:

   ```sh
   bunx wrangler login
   bunx wrangler secret put PRESENTER_PASSWORD
   bunx wrangler secret put SESSION_SECRET   # openssl rand -hex 32
   bunx wrangler secret put GITHUB_TOKEN
   bun run build && bun run deploy
   ```

To deploy on every push, connect the repository under _Workers & Pages → your Worker → Settings → Builds_ with build command `bun run build` and deploy command `bunx wrangler deploy`, and leave `decks/*` out of the watch paths so publishing a deck does not redeploy the site.

Everything runs on the Workers Free plan; one room comfortably holds 200 viewers.

<div align="center"><sub>Made by GDG On Campus TBIT</sub></div>
