# Contributing to Zipit

Welcome! This guide keeps collaboration between **Prince Kumar** (`@imprincek05`) and **Shaquib Nawaid** (`@shaquib01`) — and any future contributors — smooth and conflict-free.

---

## 1. Repository Setup (One-Time)

Clone your fork (`imprincek05/Zipit`) and connect `upstream` to `shaquib01/Zipit`:

```bash
git clone https://github.com/imprincek05/Zipit.git
cd Zipit
git remote add upstream https://github.com/shaquib01/Zipit.git
git remote -v
```

You should see:
- `origin` → `https://github.com/imprincek05/Zipit.git`
- `upstream` → `https://github.com/shaquib01/Zipit.git`

*(If you are pushing directly to `shaquib01/Zipit`, clone it directly and still create feature branches rather than committing straight to `main`.)*

---

## 2. Daily Collaboration Workflow

1. **Pick a card** on the GitHub Project board and move it to **In Progress** (assign yourself so we don't duplicate work).
2. **Sync `main` with `upstream`** before starting new work:
   ```bash
   git checkout main
   git fetch upstream
   git merge upstream/main
   git push origin main
   ```
3. **Create a feature branch** using a clear prefix:
   ```bash
   git checkout -b feat/zip-compress-module
   ```
   Prefixes: `feat/`, `fix/`, `docs/`, `ui/`, `refactor/`, `chore/`
4. **Commit small, clear changes** using Conventional Commits:
   ```bash
   git add .
   git commit -m "feat(archives): add file list preview for zip bundles"
   ```
5. **Push your branch** and **open a Pull Request** against `shaquib01/Zipit:main` (or your fork's `main` when testing internally):
   ```bash
   git push -u origin feat/zip-compress-module
   ```
6. **Review & Merge:**
   - Move the Project card to **In Review**.
   - Share the PR link for review.
   - Once approved and tested, merge it and move the card to **Done**.

---

## 3. Coding & Privacy Guidelines

- **Prefer client-side processing** whenever possible so user files stay private on their own device.
- **Keep modules isolated** inside `web/modules/` so both collaborators can edit different file tools without merge conflicts.
- **Never commit** uploaded sample personal files, API keys, `.env` files, or `node_modules/`.
- **Keep UI responsive** and test changes in Chrome/Edge before opening a PR.

---

## 4. Reporting Bugs & Suggesting Features

Use the templates under `.github/ISSUE_TEMPLATE/` so every issue has clear context and acceptance criteria.
