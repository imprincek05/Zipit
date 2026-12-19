# Zipit

> An all-in-one, privacy-first **web & desktop studio** where anyone can upload their files and edit, convert, inspect, and bundle them in seconds.

---

## Core Modules

| Module | Planned Features | Status |
| --- | --- | --- |
| **Archives / ZIP** | Compress files into `.zip`, extract archives, inspect archive contents, rename/bundle | Planned |
| **PDF & Documents** | Merge, split, compress, reorder pages, annotate, export | Planned |
| **Images** | Resize, crop, compress, convert format (`PNG`, `JPG`, `WebP`) | Starter ready |
| **Text / Code / CSV** | Live inline editor, syntax/table preview, find & replace, export | Starter ready |

---

## Repositories & Collaboration

- **Upstream Repository:** [`shaquib01/Zipit`](https://github.com/shaquib01/Zipit)
- **Fork (Prince Kumar):** [`imprincek05/Zipit`](https://github.com/imprincek05/Zipit)
- **Project Board:** [Zipit Project Board](https://github.com/users/imprincek05/projects/1)

### Team

| Name | GitHub | Role |
| --- | --- | --- |
| **Shaquib Nawaid** | [@shaquib01](https://github.com/shaquib01) | Co-creator & Maintainer |
| **Prince Kumar** | [@imprincek05](https://github.com/imprincek05) | Co-creator & Maintainer |

---

## Repository Structure

```text
Zipit/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   └── pull_request_template.md
├── web/                  # Browser web app starter (zero-build HTML/CSS/JS)
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── modules/
│       ├── archives.js   # ZIP / archive workspace module
│       ├── images.js     # Image resize, compress & format convert module
│       ├── pdf.js        # PDF & document workspace module
│       └── text.js       # Text / code / CSV editor module
├── desktop/              # Planned desktop app wrapper (Tauri / Electron)
│   └── README.md
├── CONTRIBUTING.md       # Fork, branch, PR & sync workflow
├── CODE_OF_CONDUCT.md    # Collaboration standards
├── ROADMAP.md            # Phased milestones
├── LICENSE               # AGPL-3.0
└── README.md
```

---

## Quick Start

No build step is required for the starter scaffold:

1. Open `web/index.html` directly in any modern browser (Chrome, Edge, Firefox), **or** serve `web/` with a local static server (e.g., VS Code **Live Server**).
2. Drag and drop any file into the upload zone (or click **Browse files**).
3. Files are processed **locally in your browser** — nothing is uploaded to a remote server in the starter scaffold.

---

## How to Contribute

Please read [CONTRIBUTING.md](./CONTRIBUTING.md) for our Git workflow, branching rules, commit conventions, and Project board process.

---

## License

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See [LICENSE](./LICENSE) for details.
