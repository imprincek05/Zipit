# Zipit Desktop App (Planned)

This directory is reserved for packaging the **Zipit** web studio as an installable desktop app (Windows, macOS, Linux).

## Options to Evaluate Together
1. **Tauri** (Recommended for small binary size & fast startup)
2. **Electron** (Widest Node.js ecosystem if native filesystem/archive libraries are needed)

## Planned Milestones
- Wrap `web/` inside the desktop shell
- Add native file open/save dialogs
- Support offline file processing with zero cloud dependency
- Set up automated release builds via GitHub Actions
