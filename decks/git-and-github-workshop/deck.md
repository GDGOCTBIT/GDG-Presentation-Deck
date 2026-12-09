

--

## Title

# Git And GitHub Workshop 

Stop emailing `final_v2_REAL.zip`

GDG On Campus TBIT × hack-IT-on 

--

## Powered by React Kolkata & InnovateX



---

## The plan

```scene
chip p1 "1 · What is Git?" 33 12 44 16 l0
chip p2 "2 · Setup and commands" 33 37 44 16 l2
chip p3 "3 · Branching and PRs" 33 62 44 16 l1
chip p4 "4 · Open source" 33 87 44 16 l3
text s1 "Sayantani" 74 12 hidden
text s2 "Yashwant & Dhrub" 74 37 hidden
text s3 "Mehul" 74 62 hidden
text s4 "Puskar & Soham" 74 87 hidden
arrow a1 p1 p2 hidden
arrow a2 p2 p3 hidden
arrow a3 p3 p4 hidden
step: show s1, pulse p1
step: show a1 s2, pulse p2
step: show a2 s3, pulse p3
step: show a3 s4, pulse p4
```

---

# So, what problem are we solving?

--

## Imagine: a college project with three friends

![Friend 1](friend-1-logo.png)

### Friend 1

Frontend

|||

![Friend 2](friend-2-logo.png)

### Friend 2

Backend

|||

![Friend 3](friend-3-logo.png)

### Friend 3

Authentication

--

## Now put it all together

Everyone sends their files to one shared folder: WhatsApp, pen drive, email.

```scene
box fe "Frontend" 17 14 24 15 l0
box be "Backend" 50 14 24 15 l2
box au "Authentication" 83 14 24 15 l3
zone folder "Shared project folder" 50 76 92 40 l5
chip f1 "index.html" 17 40 20 11 l0 hidden
chip f2 "app.js" 50 40 16 11 l2 hidden
chip f3 "app.js" 83 40 16 11 l3 hidden
text lost "Backend's app.js is gone" 50 88 hidden
step: show f1 f2 f3, pulse fe be au
step: move f1 27 71, move f2 57 71
step: move f3 57 71, hide f2, pulse f3
step: show lost, color folder l1, label folder "Shared project folder · nothing works"
```

???
Both Backend and Authentication had a file called app.js. Whoever sent theirs last wins; the other person's work silently disappears. Nobody even knows which version is in the folder now.

--

## And then...

- Someone changes a file that worked perfectly **yesterday** {step}
- Nobody remembers what the original file 
looked like {step}
- Two people have **different versions** of the same file {step}

```ask
q: What would you do?
```

--

## Be honest. Is this your folder?

```terminal
title: ~/college-project
$ ls
Assignment.docx
Assignment_final.docx
Assignment_final_updated.docx
Assignment_final_REAL_final.docx
Assignment_final_REAL_final(1).docx
```

That's **version control**, done by hand. {step}

--

## There is a better way

![Drake: no to project_final_v2_REAL_final, yes to git](meme-drake-folders.jpg)

---

## Version control

A system that **remembers every change** to your files over time. {step}

- Go back to any earlier version {step}
- See **who** changed **what**, and **why** {step}
- Many people work on the same files without overwriting each other {step}

--

## Meet Git

Free, open source, and the version control system almost every developer uses. {step}

Think of it as a **save-history** for your project, every save point is called a **commit**. {step}

```git-graph
- commit
- commit
- commit
- commit
```

--

## The very first commit

2005: Linux lost its version control tool (BitKeeper), so Linus Torvalds, who created Linux, wrote his own. {step}

```terminal
title: ~/git
$ git log --reverse | head -5
commit e83c5163316f89bfbde7d9ab23ca2e25604af290
Author: Linus Torvalds <torvalds@linux-foundation.org>
Date:   Thu Apr 7 15:13:13 2005 -0700

    Initial revision of "git", the information manager from hell
```

???
This is Git's own history: the very first commit of Git, stored in Git, still there 20 years later. Every commit has an ID, an author, a date and a message.

--
## "Every single project I have started has always started from me being frustrated  with other people being incompetant"
![](linus-torvalds.jpg)
 - Linus Torvalds
--

## Distributed means everyone has everything

```scene
box gh "Shared copy" 50 16 24 16 l5
box a "Your laptop" 16 60 22 16 l0
box b "Friend's laptop" 50 60 22 16 l2
box c "Another laptop" 84 60 22 16 l3
chip ha "full history" 16 88 20 12 l0 hidden
chip hb "full history" 50 88 20 12 l2 hidden
chip hc "full history" 84 88 20 12 l3 hidden
arrow x1 gh a hidden
arrow x2 gh b hidden
arrow x3 gh c hidden
step: show x1 x2 x3
step: show ha hb hc, pulse a b c
step: dim a ha x1, label a "Your laptop · broke", glow hb hc
```

???
Every developer has the complete project and its whole history on their own machine. Laptop dies? Nothing is lost. No internet? Git still works.

--

## Distributed, explained XD

![Oprah: you get the full history, everyone gets the full history](meme-oprah.jpg)

---

# If Git already tracks our code, why do we need GitHub?

???
Pause. Let the room guess before moving on.

--

## Git vs GitHub

### Git {step}

- A **tool** on your laptop
- Tracks every change
- Works offline
- Like your **camera**

|||

### GitHub {step}

- A **website** in the cloud
- Hosts your repositories
- Share, review, collaborate
- Like **Instagram**

Git takes the photo. GitHub is where you post it. {step:mark}

--

## Same same but different

![Spider-Man pointing at Spider-Man: Git and GitHub](meme-git-vs-github.jpg)

--

## What GitHub gives you

- Your projects online, safe and backed up {step}
- Collaboration with anyone, anywhere {step}
- Code review and discussion {step}
- Open source: millions of projects you can join {step}
- A public profile that works like a portfolio {step}

|||

![Github Logo](github-logo.wine.png)

--

## A tour of a GitHub repository

![A GitHub repository page with the repository name, current branch, branches and tags, commits, files and last commit messages labelled](github-repo-tour.png)

???
Walk the room around the page, top to bottom. The next slide lists each part.

--

## What's where on a repo page

- **`owner / repo`**, top left: whose project it is, and its name {step}
- **Tabs**: Code, Issues for bugs and ideas, Pull requests for proposed changes {step}
- **Watch, Fork, Star**: follow it, copy it to your account, bookmark it {step}
- **Branch dropdown**: which branch you're looking at {step}
- **Branches and Tags**: every line of work, every release {step}
- **Commits**: the full history, one snapshot at a time {step}
- **File list**: each file with its last commit message and date {step}
- **Green Code button**: the link to clone it {step}
- **About**, on the right: description, website, topics, licence {step}

--

## Four words you'll hear all day

```scene
box repo "Repository" 14 30 21 22 l0
box com "Commit" 38 30 21 22 l2
box br "Branch" 62 30 21 22 l1
box mg "Merge" 86 30 21 22 l3
chip r1 "tracked folder" 14 76 21 14 l0 hidden
chip c1 "a snapshot" 38 76 21 14 l2 hidden
chip b1 "a side path" 62 76 21 14 l1 hidden
chip m1 "paths joined" 86 76 21 14 l3 hidden
step: glow repo, show r1
step: unglow repo, glow com, show c1
step: unglow com, glow br, show b1
step: unglow br, glow mg, show m1
```

--

## Quick check

```poll
q: Which one is a website?
options: Git | GitHub | Both | Neither
answer: 1
```

--

## Quick check

```poll
q: What is a commit?
options: An upload to GitHub | A saved snapshot of your project | A copy of the folder | A new file
answer: 1
```

---

## Install Git

### Windows

- Download from **git-scm.com**
- Run the installer, keep the defaults
- Open **Git Bash**

|||

### macOS

- Open Terminal, run `git --version`
- Click **Install** on the pop-up
- Or `brew install git`

|||

### Linux

- `sudo apt install git`
- `sudo dnf install git`
- `sudo pacman -S git`

Check it worked: `git --version`

???
Yashwant and Dhrub's part starts here. Walk the room: anyone without Git, pair them with a neighbour.

--

## The installer asks about an editor

![Left exit 12: keep Vim as the editor or pick VS Code, me installing Git](meme-vim-exit.jpg) 

???
Seriously: choose VS Code or Notepad in the installer unless you already know Vim.

--

## Tell Git who you are

Git signs **every commit** with your name and email. Use your GitHub email.

```terminal
title: ~
$ git config --global user.name "Your Name"
$ git config --global user.email "you@example.com"
$ git config --global --list
user.name=Your Name
user.email=you@example.com
```

---

## Think of a school project report

- Your teacher gives you and a friend **one report** to finish {step}
- You split the work {step}
- You need a way to **save** your part and **combine** it with your friend's {step}

That's exactly what Git and GitHub do. {step:mark}

???
This analogy runs through the rest of this part: desk, submission file, bag, school.

--

## Three places your work lives

```scene
box wd "Your desk" 15 30 22 20 l0
box st "Submission file" 50 30 22 20 l2
box rp "Your bag" 85 30 22 20 l3
chip f "report.txt" 15 78 hidden
arrow a1 wd st "git add" hidden
arrow a2 st rp "git commit" hidden
step: show f, pulse f
step: show a1, move f 50 78, glow st
step: show a2, move f 85 78, unglow st, glow rp
step: label wd "Working directory", label st "Staging area", label rp "Repository"
```

???
Desk: where you work. Submission file: only the pages that are ready (staging). Bag: saved safely (a commit). Last step reveals the real names.

--

## Your first commit

```terminal
title: ~/my-project
$ git init
Initialized empty Git repository in ~/my-project/.git/
$ echo "Hello Git" > notes.txt
$ git status
Untracked files:
  notes.txt
$ git add notes.txt
$ git commit -m "Add notes file"
[main (root-commit) a1f9c2e] Add notes file
 1 file changed, 1 insertion(+)
$ git log --oneline
a1f9c2e Add notes file
```

???
Do it live alongside the replay. Stop after each command and ask what they expect to happen.

--

## The commands you'll use every day

| Command | What it does |
|---|---|
| `git init` | Start tracking this folder {step:left} |
| `git status` | What changed? Run it whenever unsure {step:left} |
| `git add .` | Pick changes for the next snapshot {step:left} |
| `git commit -m "msg"` | Save the snapshot {step:left} |
| `git log --oneline` | See the history {step:left} |
| `git diff` | See exactly which lines changed {step:left} |

--

## Write messages future you can read

![Tuxedo Pooh: git commit -m fix versus a real message](meme-commit-message.jpg)

---

## Put it on GitHub

1. Go to **github.com** and click **New repository** {step}
2. Give it a name, keep it public {step}
3. Don't tick "Add a README" (we already have files) {step}
4. Copy the URL GitHub shows you {step}

--

## Connect your laptop to GitHub

Like knowing the route to school before you carry your report there.

```terminal
title: ~/my-project
$ git remote add origin https://github.com/you/my-project.git
$ git branch -M main
$ git push -u origin main
To https://github.com/you/my-project.git
 * [new branch]      main -> main
```

Refresh the GitHub page. Your code is there. {step}

???
`origin` is just the nickname for the GitHub copy. The `-u` remembers it, so next time `git push` is enough.

---

## Keep secrets out of Git

Some files must **never** be uploaded:

- `.env` : passwords, API keys, tokens {step}
- `node_modules/` , build output: huge and rebuildable {step}

List them in a file called `.gitignore` and Git pretends they don't exist. {step}

```walkthrough
focus: 1-2 | 4-5 | 7
# secrets
.env

# dependencies
node_modules/

.DS_Store
```

--

## Why it matters

![Hide the pain Harold: pushed my .env to a public repo, deleted it in the next commit](meme-env-leak.jpg)

???
Deleting it later doesn't help: the old commit still has it, and bots scan GitHub for keys within minutes. If it ever happens, change the password or key immediately.

---

## Push, pull, clone

```scene
box me "Your laptop" 15 50 22 20 l0
box gh "GitHub" 50 50 22 20 l5
box fr "Friend's laptop" 85 50 22 20 l2
arrow p1 me gh "push" hidden
arrow p2 gh fr "pull" hidden
chip c "report.txt" 15 84 hidden
step: show c, show p1, move c 50 84, glow gh
step: show p2, move c 85 84, unglow gh, glow fr
step: label fr "New laptop", label p2 "clone", pulse fr
```

???
Push: upload your commits. Pull: download your friend's new commits into your copy. Clone: download a whole repository for the first time.

--

## The three commands

| | Command | Report analogy |
|---|---|---|
| Push | `git push` | Bring your finished part to school {step:left} |
| Pull | `git pull` | Get your friend's latest part {step:left} |
| Clone | `git clone <url>` | Photocopy someone's whole report {step:left} |

Pull **before** you start working, every time. {step:mark}

--

## Evolution of sharing code

![Galaxy brain: email the zip, Google Drive, pen drive, git push](meme-galaxy-brain.jpg)

--

## Quick check

```poll
q: Your friend pushed new work to GitHub. How do you get it?
options: git push | git pull | git commit | git init
answer: 1
```

---

## Branching

A branch is a **separate line of work** inside the same repository. {step}

You change things on your branch while `main` stays safe. {step}

```git-graph
- commit
- commit
- checkout -b feature-login
- commit
- commit
- checkout main
- commit
```

???
Mehul's part starts here. Walk the graph: main has two commits, we branch off, the feature gets two commits, main keeps moving on its own.

--

## A branch is just a label

- It points at one commit {step}
- Making a branch copies the whole project {step:strike}
- Creating one is instant and free {step:mark}

```scene
circle c1 "C1" 12 72 7 14
circle c2 "C2" 30 72 7 14
circle c3 "C3" 48 72 7 14
circle c4 "C4" 66 72 7 14 l2 hidden
circle c5 "C5" 82 72 7 14 l2 hidden
arrow h1 c1 c2
arrow h2 c2 c3
arrow h3 c3 c4 hidden
arrow h4 c4 c5 hidden
chip main "main" 40 22 14 13 l0
arrow pm main c3
chip fb "feature/login" 76 22 22 13 l2 hidden
arrow p3 fb c3 hidden
arrow p4 fb c4 hidden
arrow p5 fb c5 hidden
step: show fb p3, pulse fb
step: show c4 h3 p4, hide p3, move fb 66 22
step: show c5 h4 p5, hide p4, move fb 80 22
step: pulse main, glow main
```

???
Git doesn't duplicate files. A branch is a tiny file holding one commit ID.

--

## Why branching matters

- **Safety:** `main` always works {step}
- **Parallel work:** four features at once, no waiting {step}
- **Experiments:** try a wild idea, throw it away if it fails {step}
- **Reviews:** teammates check your work before it lands {step}

--

## What you need before you branch

- Git installed and configured {step}
- A repository with **at least one commit** {step}
- Your current work committed {step}
- A clear name: `feature-login`, `fix-navbar` {step}

--

## Every single time

![Two buttons: push straight to main or make a branch first](meme-two-buttons.jpg)

--

## Branching strategies

| Strategy | How it works | Good for |
|---|---|---|
| GitHub Flow | `main` + short feature branches | College projects, hackathons {step:left} |
| Git Flow | `main`, `develop`, `feature`, `release`, `hotfix` | Apps with planned releases {step:left} |
| Trunk-based | Everyone merges into `main` daily | Fast teams with strong tests {step:left} |
| Release branches | `main` + `release-1.x` | Big projects like Kubernetes {step:left} |

--

## GitHub Flow

Branch, commit, open a PR, merge, delete the branch. Repeat.

```git-graph
- commit
- checkout -b feature-login
- commit
- commit
- checkout main
- merge --no-ff feature-login
- branch -d feature-login
- checkout -b fix-navbar
- commit
- checkout main
- merge --no-ff fix-navbar
- branch -d fix-navbar
```

--

## Git Flow

A `develop` branch collects features. `main` only gets releases.

```git-graph
- commit
- checkout -b develop
- commit
- checkout -b feature-cart
- commit
- commit
- checkout develop
- merge --no-ff feature-cart
- branch -d feature-cart
- checkout main
- merge --no-ff develop
```

--

## How not to do it

![Gru's plan: commit everything to main, push at 2 AM, demo breaks on stage](meme-gru-plan.jpg)

--

## Hot take

![Change my mind: short-lived branches beat long-lived ones](meme-change-my-mind.jpg)

???
The longer a branch lives, the further it drifts from main, and the bigger the merge at the end.

--

## Your team, your call

```poll
q: Four friends, one hackathon, 36 hours. Which strategy?
options: Everyone pushes to main | GitHub Flow | Git Flow | One branch per person forever
answer: 1
```

--

## Real life: how Uber builds features

Many features, one codebase.

```scene
box main "main · the Uber app" 50 11 34 15 l5
box ride "feature-ride" 17 42 26 15 l0 hidden
box nav "feature-navigation" 50 42 30 15 l3 hidden
box pay "feature-payment" 83 42 26 15 l1 hidden
arrow b1 main ride hidden
arrow b2 main nav hidden
arrow b3 main pay hidden
text t1 "Ride booking" 17 60 hidden
text t2 "Driver navigation" 50 60 hidden
text t3 "Payments" 83 60 hidden
box app "main · updated Uber app" 50 88 34 15 l5 hidden
arrow m1 ride app hidden
arrow m2 nav app hidden
arrow m3 pay app hidden
step: show ride nav pay b1 b2 b3
step: show t1 t2 t3, pulse ride nav pay
step: hide t1 t2 t3, show app m1 m2 m3, glow app
step: pulse app
```

???
Three teams, three branches: feature-ride, feature-navigation, feature-payment. Nobody waits for anybody, and the live app never breaks. When a feature is ready it merges back into main.

--

## Screencast: how Kubernetes branches

- `master` is where all new work lands {step}
- `release-1.xx` branches are cut for every version {step}
- Contributors work in their **own forks** {step}
- Every change is a pull request, reviewed by bots and humans {step}

[github.com/kubernetes/kubernetes/branches](https://github.com/kubernetes/kubernetes/branches)

???
Switch to the screencast now, then come back.

--

## Kubernetes, every day

![Buzz: branches, branches everywhere](meme-buzz-branches.jpg)

--

## Live demo: create a branch

```terminal
title: ~/college-project
$ git branch
* main
$ git switch -c feature-login
Switched to a new branch 'feature-login'
$ git branch
* feature-login
  main
```

???
`git switch -c` creates the branch and moves you onto it. The star marks where you are. Make a change and commit it, then `git switch main` to show main doesn't have it.

--

## Me, right now

![One does not simply do a live demo without a typo](meme-live-demo.jpg)

--

## Your turn: drive the graph

Type below: `commit`, `checkout -b name`, `checkout name`, `merge name`.

```git-graph
sandbox: true
- commit
- commit
```

???
Everyone types on their own phone. Ask them to make a branch, two commits, then go back to main.

---

## Merging

Merging brings the work from one branch **into another**. {step}

```scene
chip main "main" 16 30 l0
chip feat "feature-login" 16 72 24 12 l2
box m "Updated main" 80 50 22 20 l5 hidden
arrow a1 main m hidden
arrow a2 feat m "git merge" hidden
step: pulse feat
step: show m, show a1 a2, glow m
```

--

## Why and when to merge

- **Why:** your branch is useless until it reaches `main` {step}
- **When:** the feature is finished and tested {step}
- **When:** a teammate has reviewed it {step}
- "It half works, I'll fix it later" {step:strike}

--

## The best moment of the day

![Epic handshake: feature-login and main, git merge](meme-handshake.jpg)

--

## Fast-forward merge

`main` didn't move, so Git just slides the label forward.

```git-graph
- commit
- checkout -b feature-login
- commit
- commit
- checkout main
- merge feature-login
```

--

## Three-way merge

Both branches moved, so Git makes a **merge commit** with two parents.

```git-graph
- commit
- checkout -b feature-login
- commit
- checkout main
- commit
- merge feature-login
```

--

## Live demo: merge it

```terminal
title: ~/college-project
$ git switch main
Switched to branch 'main'
$ git merge feature-login
Updating 3f2a1c4..9b7e0d2
Fast-forward
 login.html | 24 ++++++++++++++++++++++++
 1 file changed, 24 insertions(+)
```

???
Always switch to the branch you merge INTO first.

--

## When both sides change the same line

```scene
box orig "index.html: Hello" 50 12 34 15 l5
box m "main: Hello BIT" 18 46 30 15 l0 hidden
box f "feature-login: Hello GDGoC" 79 46 38 15 l2 hidden
arrow a1 orig m "edit" hidden
arrow a2 orig f "edit" hidden
box mg "git merge" 50 86 34 15 l5 hidden
arrow b1 m mg hidden
arrow b2 f mg hidden
step: show m a1, pulse m
step: show f a2, pulse f
step: show mg b1 b2, color mg l1, label mg "CONFLICT: which line?", pulse mg
step: color mg l2, label mg "You pick: Hello BIT & GDGoC", glow mg
```

???
Git merges different lines on its own. It only stops when both branches changed the same line, because it can't know which one you want. You decide, and you can even write a mix of both.

--

## What a conflict looks like

```text
<<<<<<< HEAD
<h1>Hello BIT</h1>
=======
<h1>Hello GDGoC</h1>
>>>>>>> feature-login
```

- Top: what `main` has. Bottom: what the branch has {step}
- Keep one, keep both, or write something new {step}
- Delete the markers, then `git add` and `git commit` {step}

--

## Merge conflicts, honestly

![Panik kalm panik: merge conflict](meme-panik.jpg)

--

## Quick check

```poll
q: You want feature-login's work in main. Where do you run git merge?
options: On feature-login | On main | Anywhere | On GitHub only
answer: 1
```

---

## Forking

A fork is **your own copy of someone else's repository**, on your GitHub account. {step}

```scene
box orig "Original repo · them/project" 25 24 34 18 l0
box fork "Your fork · you/project" 75 24 34 18 l2 hidden
box lap "Your laptop" 75 80 26 16 l3 hidden
arrow f orig fork "fork" hidden
arrow c fork lap "git clone" hidden
text t "stays untouched" 25 52 hidden
step: show fork f, pulse fork
step: show lap c, pulse lap
step: show t, glow orig
```

--

## Branch or fork?

### Branch {step}

- Inside the same repo
- You need write access
- Your team's project

|||

### Fork {step}

- A new repo on your account
- No access needed
- Someone else's project

--

## When do you fork?

- To contribute to a project you don't own {step}
- To experiment without asking anyone {step}
- Your changes go back through a **pull request** {step:mark}

--

## Every open source contributor

![Distracted boyfriend: you, looking at that cool open source repo instead of your own half-done project](meme-distracted-fork.jpg)

--

## Live demo: fork it

1. Open the repository on GitHub {step}
2. Click **Fork** (top right) {step}
3. Clone **your** fork {step}
4. Branch, edit, commit, push {step}
5. GitHub shows **Compare & pull request** {step}

???
Do this live on a demo repo. Stop at the Compare & pull request button.

---

## Pull requests

A pull request says: **"I made changes on my branch. Please review them and pull them in."** {step}

```scene
box br "1 · Create a branch" 15 22 26 16 l0 hidden
box cm "2 · Commit & push" 50 22 26 16 l2 hidden
box pr "3 · Open a PR" 85 22 26 16 l3 hidden
box rv "4 · Discuss & review" 85 78 26 16 l4 hidden
box mg "5 · Merge" 50 78 26 16 l5 hidden
arrow a1 br cm hidden
arrow a2 cm pr hidden
arrow a3 pr rv hidden
arrow fx rv cm "fixes" hidden
arrow a4 rv mg hidden
step: show br, pulse br
step: show cm a1, pulse cm
step: show pr a2, pulse pr
step: show rv a3, pulse rv
step: show fx, pulse cm
step: show mg a4, glow mg
```

--

## Why PRs are needed

- **Review:** a second pair of eyes catches bugs {step}
- **Discussion:** comments right next to the code {step}
- **Checks:** tests run before anything lands {step}
- **Access:** the only way in from a fork {step}

--

## The whole journey

```scene
zone gh "On GitHub" 50 24 96 44 l5
zone pc "On your laptop" 50 77 96 40 l3
box orig "Original repo" 22 27 26 18 l0
box fork "Your fork" 80 27 24 18 l2 hidden
box local "Your copy" 80 79 22 16 l2 hidden
chip br "new commit" 24 79 22 13 l1 hidden
arrow af orig fork "1 · fork" hidden
arrow ac fork local "2 · clone" hidden
arrow ab local br "3 · branch & commit" hidden
arrow ap br fork "4 · push" hidden
arrow apr fork orig "5 · pull request" hidden
step: show fork af, pulse fork
step: show local ac, pulse local
step: show br ab, pulse br
step: show ap, pulse fork
step: hide af, show apr, pulse orig
step: label orig "Original repo · merged!", glow orig
```

???
Top half happens on github.com, bottom half on your laptop. Fork and pull request are buttons on GitHub; clone, branch, commit and push are commands. This is exactly what everyone does in the hands-on in a few minutes.

--

## Write PRs people want to review

- Small: one feature or one fix {step}
- A clear title: `Add login page` {step}
- Say **what** changed and **why** {step}

![Is this a pigeon: me looking at a 2,000-line PR asking if this is a small fix](meme-pigeon-pr.jpg)

--

## The secret

![Roll Safe: main can't break if every change goes through a PR](meme-rollsafe.jpg)

--

## Quick check

```poll
q: You pushed a fix to your fork. How does it reach the original repo?
options: git push to the original | Open a pull request | Email the maintainer | It syncs automatically
answer: 1
```

---

## Open source

Code that **anyone** can read, use, change and share. {step}

You already use it every day: {step}

- **Android** runs on it {step}
- **Linux** runs most of the internet {step}
- **VS Code**, **Python**, **React**, **Chromium** {step}

???
Puskar and Soham's part starts here.

--

## Think of it like Wikipedia

- Anyone can read it {step}
- Anyone can suggest an edit {step}
- Editors review the edit before it goes live {step}
- Your name stays in the history forever {step:mark}

That review step is the pull request you just learned. {step}

--

## Who builds all this?

![Philosoraptor: if Linux is free, who wrote it?](meme-open-source.jpg)

???
Answer: thousands of people like you, many of them students. Some paid by companies, many volunteers.

--

## Why contribute?

- Learn from real code and real reviewers {step}
- Build a public profile recruiters can see {step}
- Fix the tool **you** use {step}
- Meet developers around the world {step}

--

## You don't need to write code

- Fix a typo in the docs {step}
- Translate a page {step}
- Report a bug clearly {step}
- Improve a README {step}

Look for the label **good first issue**. {step:mark}

--

## Be a good contributor

- Read `README` and `CONTRIBUTING` first {step}
- Comment on the issue before you start {step}
- Keep the PR small {step}
- Be patient and polite with reviewers {step}

---

## Hands-on: your first open source PR

1. Fork today's workshop repository {step}
2. Clone your fork {step}
3. `git switch -c add-your-name` {step}
4. Add your name to the contributors file {step}
5. Commit, push, and open a pull request {step}

???
Show the workshop repository link and its QR code. Volunteers walk the rows. Pair anyone without a laptop.

--

## Go

```timer
minutes: 15
label: Fork, clone, branch, commit, push, pull request
```

???
Watch the PR tab on the projector as PRs come in. Merge a few live.

--

## You, after this

![Stonks: opened my first pull request](meme-stonks.jpg)

---

## Final quiz

Fastest correct answers win. Phones out. {step}

```poll
q: Which command saves a snapshot of your staged changes?
options: git push | git commit | git add | git save
answer: 1
```

--

## Round 2

```poll
q: Where should your .env file go?
options: In the commit | In .gitignore | In the README | On GitHub
answer: 1
```

--

## Round 3

```poll
q: Which command creates a branch and switches to it?
options: git branch new | git switch -c new | git merge new | git clone new
answer: 1
```

--

## Round 4

```poll
q: How do you propose changes to a repo you don't own?
options: git push --force | Fork it and open a pull request | Email a zip | Ask for the password
answer: 1
```

---

## What you learned today

- **Git** saves every version, **GitHub** shares it {step}
- `add` → `commit` → `push` {step}
- Branch, merge, and pull request {step}
- Fork and contribute to open source {step}

--

## In one word, again

```ask
q: In one word, what is Git to you now?
```

???
Compare with the word cloud from the start.

--

## Mission accomplished

![Success kid: made a branch, merged it, and nobody's code broke](meme-success.jpg)

--