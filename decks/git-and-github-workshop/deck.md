# Git and GitHub Workshop

Stop emailing `final_v2_REAL.zip`.

GDG On Campus TBIT × hack-IT-on · Thursday, 10 December 2026 · TBIT Seminar Hall

???
Put this on the projector while people walk in. Press Q to show the join QR code once the hall is mostly full.

--

## Join the live deck

Scan the QR code on screen. Polls, quizzes and reactions happen **on your phone**. {step}

Tap an emoji any time. The whole hall sees it. {step}

```ask
q: In one word, what is Git to you right now?
```

???
Press Q for the QR code. Let the word cloud fill up: expect "confusing", "no idea", "GitHub". We ask the same question at the very end.

---

## Today's commits

```terminal
title: ~/workshop
$ git log --oneline --reverse
a1f9c2e  Opening: welcome and speeches
7c3e81b  GDG On Campus and hack-IT-on
e42d09a  Git and GitHub, from zero
5b8f1d4  Setup and your first commit
9c0ffee  Branching, merging and pull requests
d00d1e5  Open source and hands-on
f4ce0ff  Quiz, swag and goodbye
```

Laptop open? GitHub account ready? Let's go. {step}

---

# Welcome

Glad you're here. {step}

Two clubs, one afternoon, and your first pull request. {step}

|||

![Git + GitHub Workshop badge](event-logo.png)

???
Host welcomes the guests and the audience, then invites the first speaker.

--

## A word from Shanta Ma'am

![Git + GitHub Workshop](event-logo.png)

???
Invite Shanta Ma'am to the stage.

--

## A word from Sabyasachi Sir

![Git + GitHub Workshop](event-logo.png)

???
Invite Sabyasachi Sir to the stage.

---

## GDG On Campus TBIT

A student community, supported by Google, for anyone who wants to **learn, build and ship** technology. {step}

- Workshops like today's {step}
- Study jams and speaker sessions {step}
- Hackathons and team projects {step}
- A place to meet people who build things {step}

???
GDGoC orientation. Keep it short and friendly: what we do and how to join (Instagram @gdgtbit).

--

## The people behind it

| Team | Members |
|---|---|
| Organizers | Ritam Saha, Soham Maity, Tanisha Naskar {step:left} |
| Leads | Aritra Mondal, Surajit Sadhukhan, Susobhan Pradhan, Sayan Mahato, Pushkar Nath, Mehul Kumar Shingh, Sayantani Manna, Yashwant Shingh {step:left} |
| Core team | Aman Imam, Swagato Ghosh, Dhrub Dubey, Aritra Das, Sayan Karmakar, Sankalan Pal {step:left} |
| Rookie team | Ananda Koiri, Ayush Shaw, Sohini Biswas, Souvik Saha {step:left} |

???
Ask each group to wave as their row appears.

---

## Our partner for today

![hack-IT-on, the official coding club of TBIT](hack-it-on.png)

The official coding club of TBIT. {step}

???
Hand over to the hack-IT-on representative for their introduction.

---

# git checkout -b you

Today you go from zero to your first pull request.

???
This is the start of the main event. Pause on this slide for a second: it's the poster line.

--

## The plan

```scene
chip p1 "What Git is" 12 30 18 12 l0
chip p2 "Setup and commands" 35 30 22 12 l2
chip p3 "Branching and PRs" 61 30 22 12 l1
chip p4 "Open source" 86 30 18 12 l3
text s1 "Sayantani" 12 62 hidden
text s2 "Yashwant and Dhrub" 35 62 hidden
text s3 "Mehul" 61 62 hidden
text s4 "Puskar and Soham" 86 62 hidden
arrow a1 p1 p2 hidden
arrow a2 p2 p3 hidden
arrow a3 p3 p4 hidden
step: show s1, pulse p1
step: show a1 s2, pulse p2
step: show a2 s3, pulse p3
step: show a3 s4, pulse p4
```

---

## So, what problem are we solving?

You and three friends are building a college project.

```scene
box fe "Frontend" 18 22 l0
box be "Backend" 50 22 l2
box au "Login" 82 22 l3
box main "project folder" 50 78 28 18 l5
arrow f1 fe main hidden
arrow f2 be main hidden
arrow f3 au main hidden
step: show f1 f2 f3
step: pulse fe be au, glow main
step: color main l1, label main "nothing works"
step: pulse main
```

???
Sayantani's part starts here. Everyone edits the same folder, shares it on WhatsApp or a pen drive, and one day it simply stops working.

--

## And then...

- Someone changes a file that worked perfectly **yesterday** {step}
- Nobody remembers what the original looked like {step}
- Two people have **different versions** of the same file {step}

```ask
q: What would you do?
```

???
Let them answer: "Ctrl+Z", "undo", "restore a backup", "keep copies". All reasonable, all painful at scale.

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

Think of it as a **save-history** for your project: every save point is called a **commit**. {step}

```git-graph
- commit
- commit
- commit
- commit
```

???
Each dot is a save point with a message. You can jump back to any of them.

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
```

???
Every developer has the complete project and its whole history on their own machine. Laptop dies? Nothing is lost. No internet? Git still works.

--

## Distributed, explained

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

## Not the same thing

![Spider-Man pointing at Spider-Man: Git and GitHub](meme-git-vs-github.jpg)

--

## What GitHub gives you

- Your projects online, safe and backed up {step}
- Collaboration with anyone, anywhere {step}
- Code review and discussion {step}
- Open source: millions of projects you can join {step}
- A public profile that works like a portfolio {step}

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

- `.env`: passwords, API keys, tokens {step}
- `node_modules/`, build output: huge and rebuildable {step}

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

![Branches diverging from main](branches.jpg)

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
- merge feature-login
- checkout -b fix-navbar
- commit
- checkout main
- merge fix-navbar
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
- checkout develop
- merge feature-cart
- checkout main
- merge develop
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

## Real life: branches on GitHub

![A GitHub repository page with the current branch, branch count, commits and files labelled](github-repo-tour.png)

???
Point out the branch dropdown, "14 Branches", and "233 commits ahead of master".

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

--

## Putting it together: Uber

![Uber's development flow: ride, navigation and payment on separate branches merged into main](uber-flow.jpg)

???
Three teams, three branches: feature-ride, feature-navigation, feature-payment. Nobody waits for anybody, and the live app never breaks. When a feature is ready it merges into main. That's next.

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

```text
<<<<<<< HEAD
<h1>Hello BIT</h1>
=======
<h1>Hello GDGoC</h1>
>>>>>>> feature-login
```

- Git can't guess, so it asks you {step}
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

![Original repository forked into your fork](fork.jpg)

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

![GitHub workflow: create a branch, add commits, open a pull request, discuss and review, merge and deploy](github-workflow.jpg)

--

## Why PRs are needed

- **Review:** a second pair of eyes catches bugs {step}
- **Discussion:** comments right next to the code {step}
- **Checks:** tests run before anything lands {step}
- **Access:** the only way in from a fork {step}

--

## The whole journey

```scene
chip fork "Fork" 10 30 14 12 l0
chip clone "Clone" 28 30 14 12 l0
chip br "Branch" 46 30 14 12 l2
chip push "Push" 64 30 14 12 l2
chip pr "Pull request" 85 30 20 12 l1
chip rev "Review" 64 74 14 12 l3 hidden
chip mrg "Merge" 85 74 14 12 l5 hidden
arrow a1 fork clone hidden
arrow a2 clone br hidden
arrow a3 br push hidden
arrow a4 push pr hidden
arrow a5 pr rev hidden
arrow a6 rev mrg hidden
step: glow fork
step: show a1, unglow fork, glow clone
step: show a2, unglow clone, glow br
step: show a3, unglow br, glow push
step: show a4, unglow push, glow pr
step: show rev a5, unglow pr, glow rev
step: show mrg a6, unglow rev, glow mrg
```

--

## The guide, in one picture

![A beginner's guide to GitHub collaboration: fork, clone, create branch, push and pull request](collaboration-guide.jpg)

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

## Swag time

![Shut up and take my money: free GDG swag](meme-swag.jpg)

???
Announce winners and hand out swag.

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

## Keep going

- Pro Git book: [git-scm.com/book](https://git-scm.com/book) {step}
- Learn branching, as a game: [learngitbranching.js.org](https://learngitbranching.js.org) {step}
- GitHub Docs: [docs.github.com](https://docs.github.com) {step}
- Follow us: **@gdgtbit** {step}

--

# Thank you

GDG On Campus TBIT × hack-IT-on

`git push origin main` 🚀

|||

![Git + GitHub Workshop badge](event-logo.png)
