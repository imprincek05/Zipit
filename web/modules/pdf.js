window.ZipitModules = window.ZipitModules || {};

/**
 * PDF & Documents module — scaffold for future pdf-lib / pdf.js integration.
 * TODO: Implement merge, split, compress, reorder, annotate & images-to-PDF.
 */
window.ZipitModules.pdf = {
  render(container, ctx) {
    const pdfFiles = ctx.files.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    const listHtml = pdfFiles.length
      ? pdfFiles.map((f) => `<li><code>${ctx.escapeHtml(f.name)}</code> — ${ctx.formatBytes(f.size)}</li>`).join('')
      : '<li>No PDF files queued yet. Drop one or more <code>.pdf</code> files above.</li>';

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h3>PDF &amp; Documents Workspace</h3>
          <p>Scaffold ready for client-side PDF merge, split, compression, and page annotation.</p>
        </div>
        <span class="badge planned">Planned (Phase 2)</span>
      </div>
      <p style="margin-top: 0; color: var(--text-muted); font-size: 0.9rem;">
        Next step for contributors: integrate <code>pdf-lib</code> (editing) and <code>pdf.js</code> (page previews) in <code>web/modules/pdf.js</code>.
      </p>
      <div class="roadmap-grid">
        <div class="roadmap-card">
          <h4>Merge &amp; Split</h4>
          <p>Combine multiple PDFs or extract selected page ranges.</p>
        </div>
        <div class="roadmap-card">
          <h4>Compress &amp; Optimize</h4>
          <p>Shrink large PDF files for email and web uploads.</p>
        </div>
        <div class="roadmap-card">
          <h4>Reorder &amp; Annotate</h4>
          <p>Rotate, rearrange pages, add text notes, and convert images to PDF.</p>
        </div>
      </div>
      <h4 style="margin: 1.25rem 0 0.45rem;">Queued PDFs (${pdfFiles.length})</h4>
      <ul style="margin: 0; padding-left: 1.2rem; color: var(--text-muted); font-size: 0.88rem;">
        ${listHtml}
      </ul>
    `;
  },
};
