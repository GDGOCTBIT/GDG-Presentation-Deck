# Git & GitHub, visually

A workshop on branching, merging, rebasing and stacked PRs.

Press **→** to step through. Every diagram is live.

???
Welcome everyone. Ask who has used git before, then open the viewer link on the projector.

---

## Three places your work lives

```scene
box wd "Working dir" 15 30
box stage "Staging area" 50 30 l2
box repo "Repository" 85 30 l3
chip f "README.md" 15 78 hidden
arrow a1 wd stage "git add" hidden
arrow a2 stage repo "git commit" hidden
step: show f, pulse f
step: show a1, move f 50 78, glow stage
step: show a2, move f 85 78, unglow stage, glow repo
```

---

## A commit is a snapshot

Each dot is a commit. It points back to its parent.

```git-graph
- commit
- commit
- commit
```

---

## A branch is just a label

`git checkout -b feature` adds a **sticky note** on the current commit. Nothing is copied.

```git-graph
- commit
- commit
- checkout -b feature
- commit
- commit
- checkout main
- commit
```

---

## Quick check

```poll
q: What is a branch in git?
options: A full copy of the repo | A movable pointer to a commit | A folder on disk
answer: 1
```

---

## Merge keeps history as it happened

The merge commit has **two parents**.

```git-graph
- commit
- commit
- checkout -b feature
- commit
- commit
- checkout main
- commit
- merge feature
```

---

## Rebase rewrites it

The faded commits are the originals. The primed ones (`'`) are **new commits** with new parents.

```git-graph
- commit
- commit
- checkout -b feature
- commit
- commit
- checkout main
- commit
- checkout feature
- rebase main
```

---

## Stacked PRs

Each PR builds on the previous branch. Then `main` moves...

```git-graph
- commit
- checkout -b feat-a
- commit
- checkout -b feat-b
- commit
- checkout -b feat-c
- commit
- checkout main
- commit
- checkout feat-a
- rebase main
- checkout feat-b
- rebase feat-a
- checkout feat-c
- rebase feat-b
```

Every branch above the change must be rebased, in order.

---

## Making a branch, for real

```terminal
$ git switch -c feature
Switched to a new branch 'feature'
$ git commit -am "Add login page"
[feature 9c1e4b2] Add login page
$ git log --oneline --graph
* 9c1e4b2 (HEAD -> feature) Add login page
* 41d07aa (main) Initial commit
```

---

## Your turn

Try commands below. Use `commit`, `checkout -b name`, `checkout name`, `merge name`, `rebase name`.

```git-graph
sandbox: true
- commit
- commit
- checkout -b feature
- commit
- checkout main
- commit
```

---

## Try it on your machine

```timer
minutes: 3
label: Make a branch, commit on it, then merge it into main
```

---

## Last one

```poll
q: After `git rebase main`, what happens to your old commits?
options: They are edited in place | They are copied as new commits | They are deleted from disk immediately
answer: 1
```