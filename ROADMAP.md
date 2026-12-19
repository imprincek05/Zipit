# Zipit Roadmap

This roadmap aligns with the GitHub Project board columns (`Backlog` → `Ready` → `In Progress` → `In Review` → `Done`).

## Phase 0 — Setup & Coordination
- [x] Create `imprincek05/Zipit` fork of `shaquib01/Zipit`
- [x] Add `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, issue & PR templates
- [x] Create starter web app scaffold in `web/`
- [ ] Confirm final tech stack (stay vanilla or migrate to Vite + React / TypeScript)
- [ ] Assign initial owners on the GitHub Project board

## Phase 1 — Core Web Experience
- [x] Drag-and-drop file upload zone & file metadata inspector
- [x] Modular tab layout for Archives, PDF/Docs, Images, and Text/CSV
- [ ] Multi-file queue & batch actions bar
- [ ] Theme polish (light/dark toggle) & mobile layout QA

## Phase 2 — File Editing Modules
### Archives / ZIP (`web/modules/archives.js`)
- [ ] Bundle multiple uploaded files into a downloadable `.zip` (e.g., `jszip`)
- [ ] Open and inspect `.zip` archive contents
- [ ] Extract individual files or entire archives

### Images (`web/modules/images.js`)
- [x] Preview, resize, quality control & format conversion (`PNG`, `JPEG`, `WebP`)
- [ ] Interactive crop tool & aspect ratio presets
- [ ] Rotate, flip & basic filters (brightness/contrast/grayscale)

### Text / Code / CSV (`web/modules/text.js`)
- [x] Load, live-edit, word/line count & download text/code/CSV files
- [ ] CSV table viewer & inline cell editor
- [ ] Find & replace + JSON formatter/validator

### PDF & Documents (`web/modules/pdf.js`)
- [ ] Merge multiple PDFs & split by page range (e.g., `pdf-lib`)
- [ ] Preview pages (e.g., `pdf.js`), rotate & reorder
- [ ] Compress PDF & convert images to PDF

## Phase 3 — Desktop Software & Offline Mode
- [ ] Choose wrapper: **Tauri** (lightweight Rust shell) or **Electron**
- [ ] Native file picker & drag-and-drop OS integration
- [ ] Offline-first PWA support for the web app

## Phase 4 — Testing, Docs & Release
- [ ] End-to-end tests across sample files
- [ ] Deploy public website (GitHub Pages / Vercel / Cloudflare Pages)
- [ ] Publish first tagged release (`v0.1.0`)
