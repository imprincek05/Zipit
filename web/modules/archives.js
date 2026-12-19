window.ZipitModules = window.ZipitModules || {};

/**
 * Archives / ZIP module — scaffold for future JSZip integration.
 * TODO: Bundle queued files into .zip and inspect/extract uploaded .zip archives.
 */
window.ZipitModules.archives = {
  render(container, ctx) {
    const fileListHtml = ctx.files.length
      ? ctx.files.map((f) => `<li><code>${ctx.escapeHtml(f.name)}</code> — ${ctx.formatBytes(f.size)}</li>`).join('')
      : '<li>No files queued yet. Drop any files above to prepare a bundle.</li>';

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h3>Archives / ZIP Workspace</h3>
          <p>Scaffold ready for client-side archive compression, inspection, and extraction.</p>
        </div>
        <span class="badge planned">Planned (Phase 2)</span>
      </div>
      <p style="margin-top: 0; color: var(--text-muted); font-size: 0.9rem;">
        Next step for contributors: integrate <code>JSZip</code> in <code>web/modules/archives.js</code> to build real <code>.zip</code> bundles and extract uploaded archives in the browser.
      </p>
      <div class="roadmap-grid">
        <div class="roadmap-card">
          <h4>Compress &amp; Bundle</h4>
          <p>Pack queued files into a single downloadable <code>.zip</code> archive with custom folder names.</p>
        </div>
        <div class="roadmap-card">
          <h4>Inspect Contents</h4>
          <p>Browse files inside an uploaded <code>.zip</code> before extracting anything.</p>
        </div>
        <div class="roadmap-card">
          <h4>Extract Files</h4>
          <p>Download individual items or extract the full archive locally.</p>
        </div>
      </div>
      <h4 style="margin: 1.25rem 0 0.45rem;">Queued files ready for archive integration (${ctx.files.length})</h4>
      <ul style="margin: 0; padding-left: 1.2rem; color: var(--text-muted); font-size: 0.88rem;">
        ${fileListHtml}
      </ul>
    `;
  },
};
