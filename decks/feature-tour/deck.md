# Everything this deck can do

Press **→** to step. Press **?** for shortcuts, **O** for all slides.

???
This deck is the reference. Open it in the editor to see how each slide is written.

---

## Reveal one thing at a time

- Rises into place {step}
- Slides in from the left {step:left}
- Zooms in {step:zoom}
- Gets highlighted, like a marker pen {step:mark}
- Gets crossed out when it stops being true {step:strike}

--

## Go deeper with ↓

Slides can stack. `---` starts a new column; `--` puts the next slide **below** this one.

- **← →** move between topics {step}
- **↑ ↓** move within a topic {step}
- **Space** walks through everything in order {step}
- Press **O** to see the whole deck as a canvas {step:mark}

---

## Two columns

Write `|||` on its own line to split a slide. The heading stays on top.

- Merge keeps history as it happened {step}
- One extra commit with two parents {step}

|||

- Rebase rewrites history into a line {step}
- Every rebased commit gets a new id {step}

---

## Diagrams that move, written as code

```scene
box wd "Working dir" 15 30
box stage "Staging area" 50 30 l2
box repo "Repository" 85 30 l3
chip f "app.js" 15 78 hidden
arrow a1 wd stage "git add" hidden
arrow a2 stage repo "git commit" hidden
text done "Saved in history" 85 78 hidden
step: show f, pulse f
step: show a1, move f 50 78, glow stage
step: show a2, move f 85 78, unglow stage, glow repo, glow a2
step: hide f, show done, pulse repo
```

---

## Walk through code

```walkthrough
focus: 1 | 3-5 | 7
const branch = await git.currentBranch()

if (branch === "main") {
  throw new Error("Make a branch first")
}

await git.push("origin", branch)
```

---

## Replay a terminal

```terminal
title: ~/project
$ git switch -c fix-typo
Switched to a new branch 'fix-typo'
$ git commit -am "Fix typo in README"
[fix-typo 3f2a91c] Fix typo in README
 1 file changed, 1 insertion(+), 1 deletion(-)
$ git push -u origin fix-typo
To github.com:you/project.git
 * [new branch]      fix-typo -> fix-typo
```

---

## Git history, live

```git-graph
- commit
- checkout -b feature
- commit
- checkout main
- commit
- merge feature
```

---

## Ask the room

```ask
q: In one word, how does git feel right now?
```

---

## Quick poll

```poll
q: Which command creates a new branch and switches to it?
options: git branch new | git switch -c new | git checkout new
answer: 1
```

---

## Your turn

```timer
minutes: 2
label: Make a branch, commit, and push it
```

---

## Embed a live page

```embed
url: https://learngitbranching.js.org/?NODEMO
height: 55
```

---

# Thanks!

Presenter: press **C** for confetti, **L** for a laser pointer, **Q** to show a join QR code.

> Images and videos work too: drop them into the editor, or write `![](meme.gif)`.
