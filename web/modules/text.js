window.ZipitModules = window.ZipitModules || {};

/**
 * Text / Code / CSV module — starter inline editor, CSV table preview & export.
 * Collaborators: extend with find & replace, JSON formatting, and CSV cell editing.
 */
window.ZipitModules.text = {
  render(container, ctx) {
    const file = ctx.selectedFile && ctx.isTextLike(ctx.selectedFile)
      ? ctx.selectedFile
      : ctx.files.find(ctx.isTextLike) || null;

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h3>Text / Code / CSV Editor</h3>
          <p>Edit text, Markdown, JSON, source code, or preview CSV files right in your browser.</p>
        </div>
        <span class="badge ready">Starter ready</span>
      </div>
      <div id="textBody"></div>
    `;

    const body = container.querySelector('#textBody');
    const initialName = file ? file.name : 'untitled.txt';

    body.innerHTML = `
      <div class="toolbar" style="margin-bottom: 0.75rem;">
        <input id="textFileName" class="input" style="max-width: 260px;" value="${ctx.escapeHtml(initialName)}" aria-label="Output filename" />
        <button id="toggleCsvBtn" class="btn btn-ghost hidden" type="button">Preview CSV table</button>
        <button id="downloadTextBtn" class="btn btn-primary" type="button">Download file</button>
      </div>
      <div id="textStats" class="stats-row">0 chars · 0 words · 0 lines</div>
      <textarea id="textEditor" class="textarea" placeholder="Drop a .txt, .md, .json, .csv, or code file — or start typing here…"></textarea>
      <div id="csvPreview" class="table-wrap hidden" style="margin-top: 0.85rem;"></div>
    `;

    const editor = body.querySelector('#textEditor');
    const stats = body.querySelector('#textStats');
    const fileNameInput = body.querySelector('#textFileName');
    const toggleCsvBtn = body.querySelector('#toggleCsvBtn');
    const csvPreview = body.querySelector('#csvPreview');

    const updateStats = () => {
      const value = editor.value;
      const chars = value.length;
      const words = value.trim() ? value.trim().split(/\s+/).length : 0;
      const lines = value ? value.split(/\r\n|\r|\n/).length : 0;
      stats.textContent = `${chars} chars · ${words} words · ${lines} lines`;
    };

    const isCsvName = () => /\.csv$/i.test(fileNameInput.value.trim());

    const syncCsvButton = () => {
      toggleCsvBtn.classList.toggle('hidden', !isCsvName());
    };

    editor.addEventListener('input', updateStats);
    fileNameInput.addEventListener('input', syncCsvButton);
    syncCsvButton();

    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        editor.value = String(reader.result || '');
        updateStats();
      };
      reader.readAsText(file);
    }

    toggleCsvBtn.addEventListener('click', () => {
      const show = csvPreview.classList.contains('hidden');
      csvPreview.classList.toggle('hidden', !show);
      toggleCsvBtn.textContent = show ? 'Hide CSV table' : 'Preview CSV table';
      if (show) {
        const rows = editor.value.trim().split(/\r?\n/).slice(0, 50).map((line) => line.split(','));
        if (!rows.length || !rows[0].length) {
          csvPreview.innerHTML = '<p class="empty-state">No CSV rows found.</p>';
          return;
        }
        const head = rows[0].map((cell) => `<th>${ctx.escapeHtml(cell)}</th>`).join('');
        const bodyRows = rows.slice(1)
          .map((row) => `<tr>${row.map((cell) => `<td>${ctx.escapeHtml(cell)}</td>`).join('')}</tr>`)
          .join('');
        csvPreview.innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${bodyRows}</tbody></table>`;
      }
    });

    body.querySelector('#downloadTextBtn').addEventListener('click', () => {
      const blob = new Blob([editor.value], { type: 'text/plain;charset=utf-8' });
      ctx.downloadBlob(blob, fileNameInput.value.trim() || 'untitled.txt');
    });
  },
};
