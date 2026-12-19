window.ZipitModules = window.ZipitModules || {};

/**
 * PDF & Docs Studio — client-side merge, split, compress/optimize, page reorder/rotate/delete,
 * text watermark, page numbering, and images-to-PDF powered by pdf-lib.
 * Self-contained styles keep compatibility with both `main` and redesigned UI themes.
 */
window.ZipitModules.pdf = {
  _state: {
    mode: 'merge', // 'merge' | 'split' | 'pages' | 'compress' | 'watermark' | 'images'
    lastAutoSelectedPdf: null,

    // Merge mode
    mergeItems: [], // [{ id, file, pageCount, source }]
    mergeOutputName: 'merged-document.pdf',
    syncedQueueKeys: new Set(),

    // Active single PDF (shared by split / pages / compress / watermark)
    activeFile: null,
    activeBytes: null, // Uint8Array
    activePages: [], // [{ origIndex, width, height, rotation }]
    pagePlan: [], // [{ origIndex, width, height, baseRotation, rotateDelta }]

    // Split mode
    splitRange: '1-1',
    splitMode: 'extract', // 'extract' | 'each'
    splitOutputName: 'extracted-pages.pdf',

    // Pages mode
    pagesOutputName: 'edited-document.pdf',

    // Compress / optimize mode
    optObjectStreams: true,
    optStripMetadata: true,
    optOutputName: 'optimized-document.pdf',

    // Watermark & numbering mode
    wmEnabled: true,
    wmText: 'CONFIDENTIAL',
    wmSize: 44,
    wmOpacity: 0.25,
    wmAngle: -45,
    wmColor: '#dc2626',
    wmRange: '',
    pnEnabled: true,
    pnFormat: 'Page {n} of {total}',
    pnPosition: 'bottom-center', // bottom-center|bottom-right|bottom-left|top-right|top-left
    pnSize: 10,
    pnStart: 1,
    pnRange: '',
    wmOutputName: 'marked-document.pdf',

    // Images -> PDF mode
    extraImages: [],
    syncedImageKeys: new Set(),
    imgItems: [], // [{ id, file, source }]
    imgPageSize: 'a4', // 'fit' | 'a4' | 'letter'
    imgOrientation: 'auto', // 'auto' | 'portrait' | 'landscape'
    imgMargin: 'normal', // 'none' | 'small' | 'normal'
    imgOutputName: 'images-to-pdf.pdf',

    // Shared UI status
    busy: false,
    progress: 0,
    statusText: '',
    statusTone: 'info', // 'info' | 'success' | 'error'
    errorText: '',
    idCounter: 1,
  },

  _injectStyles() {
    if (document.getElementById('zipit-pdf-styles')) return;
    const style = document.createElement('style');
    style.id = 'zipit-pdf-styles';
    style.textContent = `
      .pdf-mode-tabs {
        display: flex;
        gap: 0.38rem;
        flex-wrap: wrap;
        padding: 0.3rem;
        background: var(--surface-elevated);
        border: 1px solid var(--border);
        border-radius: 10px;
        margin-bottom: 1rem;
        max-width: 100%;
      }
      .pdf-mode-btn {
        border: 1px solid transparent;
        background: transparent;
        color: var(--text-muted);
        border-radius: 8px;
        padding: 0.42rem 0.78rem;
        font: inherit;
        font-size: 0.82rem;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
        white-space: nowrap;
      }
      .pdf-mode-btn:hover {
        color: var(--text);
      }
      .pdf-mode-btn.active {
        background: var(--surface);
        color: var(--accent);
        border-color: var(--border);
      }
      .pdf-panel {
        display: flex;
        flex-direction: column;
        gap: 0.95rem;
        min-width: 0;
      }
      .pdf-stats {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
        gap: 0.65rem;
      }
      .pdf-stat-card {
        background: var(--surface-elevated);
        border: 1px solid var(--border);
        border-radius: 10px;
        padding: 0.62rem 0.82rem;
        min-width: 0;
      }
      .pdf-stat-card small {
        display: block;
        font-size: 0.72rem;
        color: var(--text-muted);
        font-weight: 600;
      }
      .pdf-stat-card strong {
        display: block;
        margin-top: 0.12rem;
        font-size: 0.98rem;
        color: var(--text);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .pdf-drop-inline {
        border: 2px dashed var(--border);
        border-radius: 10px;
        padding: 1.15rem 1rem;
        text-align: center;
        background: var(--surface-elevated);
        color: var(--text-muted);
        font-size: 0.86rem;
        cursor: pointer;
        transition: border-color 0.15s ease, background 0.15s ease;
      }
      .pdf-drop-inline:hover,
      .pdf-drop-inline.dragover {
        border-color: var(--accent);
        background: var(--accent-soft);
      }
      .pdf-list-box {
        border: 1px solid var(--border);
        border-radius: 10px;
        overflow: hidden;
        background: var(--surface-elevated);
        min-width: 0;
      }
      .pdf-list-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.65rem;
        flex-wrap: wrap;
        padding: 0.58rem 0.85rem;
        border-bottom: 1px solid var(--border);
        background: var(--surface);
        font-size: 0.84rem;
      }
      .pdf-rows {
        list-style: none;
        margin: 0;
        padding: 0;
        max-height: 310px;
        overflow-y: auto;
      }
      .pdf-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.65rem;
        padding: 0.55rem 0.85rem;
        border-bottom: 1px solid var(--border);
        font-size: 0.84rem;
        flex-wrap: wrap;
        min-width: 0;
      }
      .pdf-row:last-child {
        border-bottom: none;
      }
      .pdf-row-main {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        min-width: 0;
        flex: 1 1 170px;
      }
      .pdf-order-num {
        min-width: 24px;
        height: 22px;
        padding: 0 0.35rem;
        border-radius: 6px;
        background: var(--accent-soft);
        color: var(--accent);
        font-size: 0.72rem;
        font-weight: 700;
        display: inline-grid;
        place-items: center;
        flex-shrink: 0;
      }
      .pdf-filename {
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
      }
      .pdf-sub {
        color: var(--text-muted);
        font-size: 0.76rem;
        white-space: nowrap;
      }
      .pdf-row-actions {
        display: flex;
        align-items: center;
        gap: 0.3rem;
        flex-wrap: wrap;
      }
      .pdf-config-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
        gap: 0.8rem;
      }
      .pdf-card-section {
        border: 1px solid var(--border);
        border-radius: 10px;
        padding: 0.9rem 1rem;
        background: var(--surface-elevated);
        display: flex;
        flex-direction: column;
        gap: 0.7rem;
      }
      .pdf-card-section h4 {
        margin: 0;
        font-size: 0.92rem;
      }
      .pdf-check-label {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--text);
        cursor: pointer;
      }
      .pdf-progress {
        width: 100%;
        height: 8px;
        border-radius: 999px;
        background: var(--surface-elevated);
        border: 1px solid var(--border);
        overflow: hidden;
      }
      .pdf-progress-fill {
        height: 100%;
        background: var(--accent);
        transition: width 0.12s linear;
      }
      .pdf-alert {
        padding: 0.65rem 0.85rem;
        border-radius: 9px;
        font-size: 0.84rem;
        border: 1px solid var(--border);
        background: var(--surface-elevated);
        color: var(--text);
      }
      .pdf-alert.success {
        border-color: var(--success);
        color: var(--success);
      }
      .pdf-alert.error {
        border-color: var(--danger);
        color: var(--danger);
      }
      .pdf-note {
        margin: 0;
        font-size: 0.78rem;
        color: var(--text-muted);
      }
      @media (max-width: 560px) {
        .pdf-mode-btn {
          flex: 1 1 42%;
          text-align: center;
        }
        .pdf-config-grid {
          grid-template-columns: minmax(0, 1fr);
        }
        .pdf-filename {
          white-space: normal;
          overflow-wrap: anywhere;
        }
      }
    `;
    document.head.appendChild(style);
  },

  _isPdfFile(file) {
    return !!file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
  },

  _safePdfName(name, fallback) {
    let cleaned = String(name || '').trim().replace(/[<>:"/\\|?*\x00-\x1F]/g, '_') || (fallback || 'document.pdf');
    if (!/\.pdf$/i.test(cleaned)) cleaned += '.pdf';
    return cleaned;
  },

  _parseColorHex(hex) {
    const clean = String(hex || '#dc2626').replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return window.PDFLib.rgb(
      isNaN(r) ? 0.86 : r / 255,
      isNaN(g) ? 0.15 : g / 255,
      isNaN(b) ? 0.15 : b / 255
    );
  },

  _parsePageRange(input, maxPages) {
    const raw = String(input || '').trim();
    if (!raw) {
      return { indices: Array.from({ length: maxPages }, (_, i) => i), error: null };
    }
    const tokens = raw.split(',').map((t) => t.trim()).filter(Boolean);
    if (!tokens.length) {
      return { indices: null, error: 'Enter a valid page range (e.g. 1-3, 5).' };
    }
    const out = [];
    for (const tok of tokens) {
      const rangeMatch = tok.match(/^(\d+)\s*-\s*(\d+)$/);
      const singleMatch = tok.match(/^(\d+)$/);
      if (rangeMatch) {
        const start = Number(rangeMatch[1]);
        const end = Number(rangeMatch[2]);
        if (start < 1 || end < 1 || start > maxPages || end > maxPages) {
          return { indices: null, error: `Page range "${tok}" is out of bounds (document has ${maxPages} page${maxPages === 1 ? '' : 's'}).` };
        }
        if (start > end) {
          return { indices: null, error: `Invalid range "${tok}": start page must be <= end page.` };
        }
        for (let p = start; p <= end; p += 1) out.push(p - 1);
      } else if (singleMatch) {
        const p = Number(singleMatch[1]);
        if (p < 1 || p > maxPages) {
          return { indices: null, error: `Page "${p}" is out of bounds (document has ${maxPages} page${maxPages === 1 ? '' : 's'}).` };
        }
        out.push(p - 1);
      } else {
        return { indices: null, error: `Invalid token "${tok}". Use numbers and ranges like "1-3, 5".` };
      }
    }
    return { indices: out, error: null };
  },

  _formatFriendlyPdfError(fileName, err) {
    const msg = String(err && err.message ? err.message : err || '');
    if (/encrypt/i.test(msg)) {
      return `"${fileName}" is password-protected/encrypted. Please remove the password before editing it in Zipit.`;
    }
    return `Could not read "${fileName}" as a valid PDF file.`;
  },

  _syncQueueFiles(ctx) {
    const s = this._state;
    // Sync PDFs into merge list
    ctx.files.filter((f) => this._isPdfFile(f)).forEach((file, idx) => {
      const key = `${file.name}:${file.size}:${file.lastModified}:${idx}`;
      if (!s.syncedQueueKeys.has(key)) {
        s.syncedQueueKeys.add(key);
        s.mergeItems.push({ id: s.idCounter++, file, pageCount: null, source: 'queue' });
      }
    });
    // Sync Images into images->pdf list
    ctx.files.filter((f) => ctx.isImage(f)).forEach((file, idx) => {
      const key = `${file.name}:${file.size}:${file.lastModified}:${idx}`;
      if (!s.syncedImageKeys.has(key)) {
        s.syncedImageKeys.add(key);
        s.imgItems.push({ id: s.idCounter++, file, source: 'queue' });
      }
    });
  },

  async _loadActivePdf(file, container, ctx) {
    const s = this._state;
    s.activeFile = file;
    s.activeBytes = null;
    s.activePages = [];
    s.pagePlan = [];
    s.errorText = '';
    s.statusText = `Reading ${file.name}…`;
    s.statusTone = 'info';
    s.busy = true;
    this.render(container, ctx);

    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const doc = await window.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: false });
      const pages = doc.getPages().map((page, origIndex) => {
        const { width, height } = page.getSize();
        const rotation = page.getRotation().angle || 0;
        return { origIndex, width: Math.round(width), height: Math.round(height), rotation };
      });
      s.activeBytes = bytes;
      s.activePages = pages;
      s.pagePlan = pages.map((p) => ({
        origIndex: p.origIndex,
        width: p.width,
        height: p.height,
        baseRotation: p.rotation,
        rotateDelta: 0,
      }));
      s.splitRange = pages.length > 1 ? `1-${Math.min(2, pages.length)}` : '1';
      const base = file.name.replace(/\.pdf$/i, '');
      s.splitOutputName = `${base}-extracted.pdf`;
      s.pagesOutputName = `${base}-edited.pdf`;
      s.optOutputName = `${base}-optimized.pdf`;
      s.wmOutputName = `${base}-marked.pdf`;
      s.statusText = `Loaded ${file.name} (${pages.length} page${pages.length === 1 ? '' : 's'})`;
      s.statusTone = 'success';
    } catch (err) {
      s.activeFile = null;
      s.errorText = this._formatFriendlyPdfError(file.name, err);
      s.statusText = '';
    } finally {
      s.busy = false;
      this.render(container, ctx);
    }
  },

  async _addMergeFiles(files, container, ctx) {
    const s = this._state;
    const list = Array.from(files || []).filter((f) => this._isPdfFile(f));
    if (!list.length) {
      s.statusText = 'Please select valid .pdf files.';
      s.statusTone = 'error';
      this.render(container, ctx);
      return;
    }
    list.forEach((file) => {
      s.mergeItems.push({ id: s.idCounter++, file, pageCount: null, source: 'local' });
    });
    s.statusText = `Added ${list.length} PDF${list.length === 1 ? '' : 's'} to merge list.`;
    s.statusTone = 'info';
    this.render(container, ctx);

    // Lazily populate page counts
    for (const item of s.mergeItems) {
      if (item.pageCount !== null) continue;
      try {
        const bytes = new Uint8Array(await item.file.arrayBuffer());
        const doc = await window.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: false });
        item.pageCount = doc.getPageCount();
      } catch (e) {
        item.pageCount = -1; // unreadable / encrypted
      }
    }
    this.render(container, ctx);
  },

  async _mergePdfs(container, ctx) {
    const s = this._state;
    if (s.mergeItems.length < 2) {
      s.statusText = 'Add at least 2 PDF files to merge.';
      s.statusTone = 'error';
      this.render(container, ctx);
      return;
    }

    s.busy = true;
    s.progress = 0;
    s.errorText = '';
    s.statusText = 'Merging PDFs…';
    s.statusTone = 'info';
    this.render(container, ctx);

    try {
      const merged = await window.PDFLib.PDFDocument.create();
      let inputBytesTotal = 0;

      for (let i = 0; i < s.mergeItems.length; i += 1) {
        const { file } = s.mergeItems[i];
        inputBytesTotal += file.size || 0;
        let bytes;
        try {
          bytes = new Uint8Array(await file.arrayBuffer());
          const src = await window.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: false });
          const copied = await merged.copyPages(src, src.getPageIndices());
          copied.forEach((p) => merged.addPage(p));
        } catch (err) {
          throw new Error(this._formatFriendlyPdfError(file.name, err));
        }
        s.progress = Math.round(((i + 1) / s.mergeItems.length) * 90);
        const fill = container.querySelector('#pdfProgressFill');
        if (fill) fill.style.width = `${s.progress}%`;
      }

      const outBytes = await merged.save({ useObjectStreams: true });
      const outName = this._safePdfName(s.mergeOutputName, 'merged-document.pdf');
      ctx.downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), outName);
      s.progress = 100;
      s.statusText = `Merged ${s.mergeItems.length} files (${merged.getPageCount()} pages): ${ctx.formatBytes(inputBytesTotal)} → ${ctx.formatBytes(outBytes.byteLength)} (${outName}).`;
      s.statusTone = 'success';
    } catch (err) {
      s.statusText = err && err.message ? err.message : 'Merge failed.';
      s.statusTone = 'error';
    } finally {
      s.busy = false;
      this.render(container, ctx);
    }
  },

  async _runSplit(container, ctx) {
    const s = this._state;
    if (!s.activeBytes) return;

    const { indices, error } = this._parsePageRange(s.splitRange, s.activePages.length);
    if (error) {
      s.statusText = error;
      s.statusTone = 'error';
      this.render(container, ctx);
      return;
    }

    s.busy = true;
    s.progress = 0;
    s.statusText = s.splitMode === 'each' ? `Splitting into ${indices.length} PDF files…` : 'Extracting selected pages…';
    s.statusTone = 'info';
    this.render(container, ctx);

    try {
      const src = await window.PDFLib.PDFDocument.load(s.activeBytes);
      if (s.splitMode === 'extract') {
        const outDoc = await window.PDFLib.PDFDocument.create();
        const copied = await outDoc.copyPages(src, indices);
        copied.forEach((p) => outDoc.addPage(p));
        const outBytes = await outDoc.save({ useObjectStreams: true });
        const outName = this._safePdfName(s.splitOutputName, 'extracted-pages.pdf');
        ctx.downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), outName);
        s.statusText = `Extracted ${indices.length} page${indices.length === 1 ? '' : 's'} into ${outName} (${ctx.formatBytes(outBytes.byteLength)}).`;
      } else {
        const base = s.activeFile ? s.activeFile.name.replace(/\.pdf$/i, '') : 'page';
        for (let i = 0; i < indices.length; i += 1) {
          const single = await window.PDFLib.PDFDocument.create();
          const [page] = await single.copyPages(src, [indices[i]]);
          single.addPage(page);
          const outBytes = await single.save({ useObjectStreams: true });
          const outName = this._safePdfName(`${base}-page-${indices[i] + 1}.pdf`);
          ctx.downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), outName);
          s.progress = Math.round(((i + 1) / indices.length) * 100);
          const fill = container.querySelector('#pdfProgressFill');
          if (fill) fill.style.width = `${s.progress}%`;
          if (i < indices.length - 1) {
            await new Promise((resolve) => setTimeout(resolve, 180));
          }
        }
        s.statusText = `Downloaded ${indices.length} individual PDF file${indices.length === 1 ? '' : 's'}.`;
      }
      s.statusTone = 'success';
      s.progress = 100;
    } catch (err) {
      s.statusText = `Split failed: ${err && err.message ? err.message : 'Unexpected error'}`;
      s.statusTone = 'error';
    } finally {
      s.busy = false;
      this.render(container, ctx);
    }
  },

  async _exportPagePlan(container, ctx) {
    const s = this._state;
    if (!s.activeBytes || !s.pagePlan.length) return;

    s.busy = true;
    s.progress = 25;
    s.statusText = 'Rebuilding PDF with updated page order & rotation…';
    s.statusTone = 'info';
    this.render(container, ctx);

    try {
      const src = await window.PDFLib.PDFDocument.load(s.activeBytes);
      const outDoc = await window.PDFLib.PDFDocument.create();
      const origIndices = s.pagePlan.map((p) => p.origIndex);
      const copied = await outDoc.copyPages(src, origIndices);

      copied.forEach((page, i) => {
        const plan = s.pagePlan[i];
        const totalAngle = (plan.baseRotation + plan.rotateDelta + 3600) % 360;
        page.setRotation(window.PDFLib.degrees(totalAngle));
        outDoc.addPage(page);
      });

      const outBytes = await outDoc.save({ useObjectStreams: true });
      const outName = this._safePdfName(s.pagesOutputName, 'edited-document.pdf');
      ctx.downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), outName);
      s.statusText = `Saved ${outName} (${copied.length} page${copied.length === 1 ? '' : 's'}, ${ctx.formatBytes(outBytes.byteLength)}).`;
      s.statusTone = 'success';
      s.progress = 100;
    } catch (err) {
      s.statusText = `Save failed: ${err && err.message ? err.message : 'Unexpected error'}`;
      s.statusTone = 'error';
    } finally {
      s.busy = false;
      this.render(container, ctx);
    }
  },

  async _optimizePdf(container, ctx) {
    const s = this._state;
    if (!s.activeBytes) return;

    s.busy = true;
    s.progress = 30;
    s.statusText = 'Optimizing PDF structure…';
    s.statusTone = 'info';
    this.render(container, ctx);

    try {
      const doc = await window.PDFLib.PDFDocument.load(s.activeBytes);
      if (s.optStripMetadata) {
        doc.setTitle('');
        doc.setAuthor('');
        doc.setSubject('');
        doc.setKeywords([]);
        doc.setProducer('');
        doc.setCreator('');
      }
      const outBytes = await doc.save({ useObjectStreams: !!s.optObjectStreams });
      const origSize = s.activeBytes.byteLength;
      const newSize = outBytes.byteLength;
      const deltaPct = origSize > 0 ? Math.round(((origSize - newSize) / origSize) * 100) : 0;
      const diffText = deltaPct >= 0 ? `${deltaPct}% smaller` : `${Math.abs(deltaPct)}% larger`;

      const outName = this._safePdfName(s.optOutputName, 'optimized-document.pdf');
      ctx.downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), outName);
      s.statusText = `Downloaded ${outName}: ${ctx.formatBytes(origSize)} → ${ctx.formatBytes(newSize)} (${diffText}).`;
      s.statusTone = 'success';
      s.progress = 100;
    } catch (err) {
      s.statusText = `Optimization failed: ${err && err.message ? err.message : 'Unexpected error'}`;
      s.statusTone = 'error';
    } finally {
      s.busy = false;
      this.render(container, ctx);
    }
  },

  async _applyWatermarkAndNumbers(container, ctx) {
    const s = this._state;
    if (!s.activeBytes) return;
    if (!s.wmEnabled && !s.pnEnabled) {
      s.statusText = 'Enable Text Watermark, Page Numbering, or both before exporting.';
      s.statusTone = 'error';
      this.render(container, ctx);
      return;
    }

    s.busy = true;
    s.progress = 20;
    s.statusText = 'Applying watermark & page numbers…';
    s.statusTone = 'info';
    this.render(container, ctx);

    try {
      const doc = await window.PDFLib.PDFDocument.load(s.activeBytes);
      const pages = doc.getPages();
      const totalPages = pages.length;

      const wmParsed = this._parsePageRange(s.wmRange, totalPages);
      if (s.wmEnabled && wmParsed.error) throw new Error(`Watermark range error: ${wmParsed.error}`);
      const pnParsed = this._parsePageRange(s.pnRange, totalPages);
      if (s.pnEnabled && pnParsed.error) throw new Error(`Page numbering range error: ${pnParsed.error}`);

      const wmSet = new Set(wmParsed.indices);
      const pnSet = new Set(pnParsed.indices);

      const fontBold = await doc.embedFont(window.PDFLib.StandardFonts.HelveticaBold);
      const fontReg = await doc.embedFont(window.PDFLib.StandardFonts.Helvetica);

      const wmColor = this._parseColorHex(s.wmColor);
      const wmText = String(s.wmText || '').trim();
      const wmSize = Math.max(8, Math.min(140, Number(s.wmSize) || 44));
      const wmOpacity = Math.max(0.05, Math.min(1, Number(s.wmOpacity) || 0.25));
      const wmAngle = Number(s.wmAngle) || 0;

      const pnSize = Math.max(6, Math.min(36, Number(s.pnSize) || 10));
      const pnStart = Math.max(1, Number(s.pnStart) || 1);

      pages.forEach((page, idx) => {
        const { width, height } = page.getSize();

        if (s.wmEnabled && wmText && wmSet.has(idx)) {
          const textW = fontBold.widthOfTextAtSize(wmText, wmSize);
          const rad = (wmAngle * Math.PI) / 180;
          const x = width / 2 - (textW / 2) * Math.cos(rad) + (wmSize / 3) * Math.sin(rad);
          const y = height / 2 - (textW / 2) * Math.sin(rad) - (wmSize / 3) * Math.cos(rad);
          page.drawText(wmText, {
            x,
            y,
            size: wmSize,
            font: fontBold,
            color: wmColor,
            opacity: wmOpacity,
            rotate: window.PDFLib.degrees(wmAngle),
          });
        }

        if (s.pnEnabled && pnSet.has(idx)) {
          const label = String(s.pnFormat || '{n}')
            .replace(/\{n\}/g, String(pnStart + idx))
            .replace(/\{total\}/g, String(pnStart + totalPages - 1));
          const labelW = fontReg.widthOfTextAtSize(label, pnSize);
          const pad = 24;
          let x = (width - labelW) / 2;
          let y = pad;
          if (s.pnPosition === 'bottom-left') { x = pad; y = pad; }
          else if (s.pnPosition === 'bottom-right') { x = width - labelW - pad; y = pad; }
          else if (s.pnPosition === 'top-left') { x = pad; y = height - pad - pnSize; }
          else if (s.pnPosition === 'top-right') { x = width - labelW - pad; y = height - pad - pnSize; }
          page.drawText(label, {
            x,
            y,
            size: pnSize,
            font: fontReg,
            color: window.PDFLib.rgb(0.25, 0.28, 0.35),
          });
        }
      });

      const outBytes = await doc.save({ useObjectStreams: true });
      const outName = this._safePdfName(s.wmOutputName, 'marked-document.pdf');
      ctx.downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), outName);
      s.statusText = `Downloaded ${outName} (${totalPages} page${totalPages === 1 ? '' : 's'}, ${ctx.formatBytes(outBytes.byteLength)}).`;
      s.statusTone = 'success';
      s.progress = 100;
    } catch (err) {
      s.statusText = err && err.message ? err.message : 'Failed to apply watermark/numbering.';
      s.statusTone = 'error';
    } finally {
      s.busy = false;
      this.render(container, ctx);
    }
  },

  async _imageFileToEmbeddable(doc, file) {
    const isPng = file.type === 'image/png' || /\.png$/i.test(file.name);
    const isJpeg = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);

    if (isPng) {
      return doc.embedPng(new Uint8Array(await file.arrayBuffer()));
    }
    if (isJpeg) {
      return doc.embedJpg(new Uint8Array(await file.arrayBuffer()));
    }

    // Convert WebP / GIF / BMP via offscreen canvas to PNG bytes
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error(`Could not decode image "${file.name}".`));
        el.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 1;
      canvas.height = img.naturalHeight || 1;
      canvas.getContext('2d').drawImage(img, 0, 0);
      const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!pngBlob) throw new Error(`Could not convert "${file.name}" to PNG.`);
      return doc.embedPng(new Uint8Array(await pngBlob.arrayBuffer()));
    } finally {
      URL.revokeObjectURL(url);
    }
  },

  async _createPdfFromImages(container, ctx) {
    const s = this._state;
    if (!s.imgItems.length) {
      s.statusText = 'Add at least one image to create a PDF.';
      s.statusTone = 'error';
      this.render(container, ctx);
      return;
    }

    s.busy = true;
    s.progress = 0;
    s.statusText = 'Converting images to PDF…';
    s.statusTone = 'info';
    this.render(container, ctx);

    try {
      const doc = await window.PDFLib.PDFDocument.create();
      const marginPt = s.imgMargin === 'none' ? 0 : s.imgMargin === 'small' ? 18 : 36;
      const presets = {
        a4: [595.28, 841.89],
        letter: [612, 792],
      };

      for (let i = 0; i < s.imgItems.length; i += 1) {
        const { file } = s.imgItems[i];
        const embedded = await this._imageFileToEmbeddable(doc, file);
        const iw = embedded.width;
        const ih = embedded.height;

        let pw, ph;
        if (s.imgPageSize === 'fit') {
          pw = iw + marginPt * 2;
          ph = ih + marginPt * 2;
        } else {
          const [shortSide, longSide] = presets[s.imgPageSize] || presets.a4;
          const useLandscape =
            s.imgOrientation === 'landscape' || (s.imgOrientation === 'auto' && iw > ih);
          pw = useLandscape ? longSide : shortSide;
          ph = useLandscape ? shortSide : longSide;
        }

        const page = doc.addPage([pw, ph]);
        const maxW = Math.max(1, pw - marginPt * 2);
        const maxH = Math.max(1, ph - marginPt * 2);
        const scale = Math.min(maxW / iw, maxH / ih);
        const drawW = iw * scale;
        const drawH = ih * scale;
        page.drawImage(embedded, {
          x: (pw - drawW) / 2,
          y: (ph - drawH) / 2,
          width: drawW,
          height: drawH,
        });

        s.progress = Math.round(((i + 1) / s.imgItems.length) * 90);
        const fill = container.querySelector('#pdfProgressFill');
        if (fill) fill.style.width = `${s.progress}%`;
      }

      const outBytes = await doc.save({ useObjectStreams: true });
      const outName = this._safePdfName(s.imgOutputName, 'images-to-pdf.pdf');
      ctx.downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), outName);
      s.statusText = `Created ${outName} (${s.imgItems.length} page${s.imgItems.length === 1 ? '' : 's'}, ${ctx.formatBytes(outBytes.byteLength)}).`;
      s.statusTone = 'success';
      s.progress = 100;
    } catch (err) {
      s.statusText = err && err.message ? err.message : 'Image-to-PDF conversion failed.';
      s.statusTone = 'error';
    } finally {
      s.busy = false;
      this.render(container, ctx);
    }
  },

  _bindDrop(el, input, onFiles) {
    if (!el || !input) return;
    el.addEventListener('click', () => input.click());
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        input.click();
      }
    });
    input.addEventListener('change', () => {
      onFiles(input.files);
      input.value = '';
    });
    ['dragenter', 'dragover'].forEach((evt) => {
      el.addEventListener(evt, (e) => {
        e.preventDefault();
        el.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      el.addEventListener(evt, (e) => {
        e.preventDefault();
        el.classList.remove('dragover');
      });
    });
    el.addEventListener('drop', (e) => {
      e.stopPropagation();
      onFiles(e.dataTransfer.files);
    });
  },

  _renderSinglePdfPicker(container, ctx) {
    const s = this._state;
    const queuedPdfs = ctx.files.filter((f) => this._isPdfFile(f));
    const queueSelect = queuedPdfs.length
      ? `
        <div class="field" style="margin-bottom:0; max-width:340px;">
          <label for="pdfQueueSelect">Or choose a queued PDF</label>
          <select id="pdfQueueSelect" class="select">
            <option value="">Select a queued .pdf…</option>
            ${queuedPdfs
              .map(
                (f, i) =>
                  `<option value="${i}" ${s.activeFile === f ? 'selected' : ''}>${ctx.escapeHtml(f.name)} (${ctx.formatBytes(f.size)})</option>`
              )
              .join('')}
          </select>
        </div>
      `
      : '';
    return {
      html: `
        <div class="toolbar" style="align-items:flex-end; justify-content:space-between;">
          <div id="pdfOpenDrop" class="pdf-drop-inline" style="flex:1; min-width:220px;" tabindex="0" role="button" aria-label="Open a PDF file">
            <input id="pdfOpenInput" type="file" accept=".pdf,application/pdf" hidden />
            <strong>Open a .pdf file</strong> (click or drop here)
          </div>
          ${queueSelect}
        </div>
      `,
      bind: (content) => {
        this._bindDrop(
          content.querySelector('#pdfOpenDrop'),
          content.querySelector('#pdfOpenInput'),
          (files) => {
            if (files && files[0]) this._loadActivePdf(files[0], container, ctx);
          }
        );
        const sel = content.querySelector('#pdfQueueSelect');
        if (sel) {
          sel.addEventListener('change', () => {
            if (sel.value === '') return;
            const chosen = queuedPdfs[Number(sel.value)];
            if (chosen) this._loadActivePdf(chosen, container, ctx);
          });
        }
      },
    };
  },

  _renderAlertsHtml(ctx) {
    const s = this._state;
    let html = '';
    if (s.errorText) html += `<div class="pdf-alert error">${ctx.escapeHtml(s.errorText)}</div>`;
    if (s.busy) {
      html += `
        <div>
          <div class="pdf-progress"><div id="pdfProgressFill" class="pdf-progress-fill" style="width:${s.progress}%;"></div></div>
          <p class="stats-row" style="margin-bottom:0;">${ctx.escapeHtml(s.statusText || 'Working…')}</p>
        </div>`;
    } else if (s.statusText) {
      html += `<div class="pdf-alert ${s.statusTone === 'success' ? 'success' : s.statusTone === 'error' ? 'error' : ''}">${ctx.escapeHtml(s.statusText)}</div>`;
    }
    return html;
  },

  render(container, ctx) {
    this._injectStyles();
    const s = this._state;
    this._syncQueueFiles(ctx);

    const hasPdfLib = typeof window.PDFLib !== 'undefined';

    if (
      hasPdfLib &&
      this._isPdfFile(ctx.selectedFile) &&
      s.lastAutoSelectedPdf !== ctx.selectedFile
    ) {
      s.lastAutoSelectedPdf = ctx.selectedFile;
      this._loadActivePdf(ctx.selectedFile, container, ctx);
      return;
    }

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h3>PDF &amp; Docs Studio</h3>
          <p>Merge, split, reorder, rotate, optimize, watermark, number pages, and convert images to PDF locally.</p>
        </div>
        <span class="badge ready">${hasPdfLib ? 'pdf-lib v1.17.1' : 'Missing pdf-lib'}</span>
      </div>
      <div id="pdfStudioBody"></div>
    `;

    const body = container.querySelector('#pdfStudioBody');
    if (!hasPdfLib) {
      body.innerHTML = `
        <div class="pdf-alert error">
          <strong>pdf-lib not loaded.</strong> Ensure <code>web/vendor/pdf-lib.min.js</code> is included via <code>&lt;script src="vendor/pdf-lib.min.js"&gt;</code> in <code>web/index.html</code>.
        </div>
      `;
      return;
    }

    const tabs = [
      { id: 'merge', label: 'Merge' },
      { id: 'split', label: 'Split' },
      { id: 'pages', label: 'Pages & Rotate' },
      { id: 'compress', label: 'Compress' },
      { id: 'watermark', label: 'Watermark & #' },
      { id: 'images', label: 'Images → PDF' },
    ];

    body.innerHTML = `
      <div class="pdf-mode-tabs" role="tablist" aria-label="PDF tools">
        ${tabs
          .map(
            (t) =>
              `<button class="pdf-mode-btn${s.mode === t.id ? ' active' : ''}" data-pdf-mode="${t.id}" role="tab" aria-selected="${s.mode === t.id}" type="button">${t.label}</button>`
          )
          .join('')}
      </div>
      <div id="pdfModeContent" class="pdf-panel"></div>
    `;

    body.querySelectorAll('[data-pdf-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        s.mode = btn.dataset.pdfMode;
        s.errorText = '';
        this.render(container, ctx);
      });
    });

    const content = body.querySelector('#pdfModeContent');
    if (s.mode === 'merge') this._renderMerge(content, container, ctx);
    else if (s.mode === 'split') this._renderSplit(content, container, ctx);
    else if (s.mode === 'pages') this._renderPages(content, container, ctx);
    else if (s.mode === 'compress') this._renderCompress(content, container, ctx);
    else if (s.mode === 'watermark') this._renderWatermark(content, container, ctx);
    else if (s.mode === 'images') this._renderImagesToPdf(content, container, ctx);
  },

  _renderMerge(content, container, ctx) {
    const s = this._state;
    const totalSize = s.mergeItems.reduce((sum, i) => sum + (i.file.size || 0), 0);
    const knownPages = s.mergeItems.every((i) => i.pageCount !== null && i.pageCount >= 0);
    const totalPages = knownPages ? s.mergeItems.reduce((sum, i) => sum + i.pageCount, 0) : null;

    const rowsHtml = s.mergeItems.length
      ? s.mergeItems
          .map((item, idx) => {
            const pText =
              item.pageCount === null
                ? '…'
                : item.pageCount < 0
                  ? 'Unreadable'
                  : `${item.pageCount} page${item.pageCount === 1 ? '' : 's'}`;
            return `
              <li class="pdf-row">
                <div class="pdf-row-main">
                  <span class="pdf-order-num">${idx + 1}</span>
                  <span class="pdf-filename" title="${ctx.escapeHtml(item.file.name)}">${ctx.escapeHtml(item.file.name)}</span>
                  <span class="pdf-sub">${ctx.formatBytes(item.file.size)} · ${pText}</span>
                </div>
                <div class="pdf-row-actions">
                  <button class="btn btn-ghost btn-sm pdf-merge-up" data-idx="${idx}" type="button" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button class="btn btn-ghost btn-sm pdf-merge-down" data-idx="${idx}" type="button" ${idx === s.mergeItems.length - 1 ? 'disabled' : ''}>↓</button>
                  <button class="btn btn-ghost btn-sm pdf-merge-rm" data-idx="${idx}" type="button">Remove</button>
                </div>
              </li>
            `;
          })
          .join('')
      : '<li class="empty-state" style="padding:1.25rem;">Add 2 or more PDF files to combine them into a single document.</li>';

    content.innerHTML = `
      <div class="pdf-stats">
        <div class="pdf-stat-card"><small>PDFs queued</small><strong>${s.mergeItems.length}</strong></div>
        <div class="pdf-stat-card"><small>Total pages</small><strong>${totalPages !== null ? totalPages : '—'}</strong></div>
        <div class="pdf-stat-card"><small>Combined size</small><strong>${ctx.formatBytes(totalSize)}</strong></div>
      </div>

      <div id="pdfMergeDrop" class="pdf-drop-inline" tabindex="0" role="button" aria-label="Add PDF files to merge">
        <input id="pdfMergeInput" type="file" accept=".pdf,application/pdf" multiple hidden />
        <strong>+ Add PDF files</strong> to merge (click or drop here)
      </div>

      <div class="pdf-list-box">
        <div class="pdf-list-head">
          <strong>Merge order (${s.mergeItems.length})</strong>
          ${s.mergeItems.length ? '<button id="pdfMergeClear" class="btn btn-ghost btn-sm" type="button">Clear list</button>' : ''}
        </div>
        <ul class="pdf-rows">${rowsHtml}</ul>
      </div>

      <div class="field" style="margin-bottom:0; max-width:340px;">
        <label for="pdfMergeOutName">Output filename</label>
        <input id="pdfMergeOutName" class="input" type="text" value="${ctx.escapeHtml(s.mergeOutputName)}" />
      </div>

      ${this._renderAlertsHtml(ctx)}

      <div class="toolbar">
        <button id="pdfMergeRunBtn" class="btn btn-primary" type="button" ${s.mergeItems.length < 2 || s.busy ? 'disabled' : ''}>Merge &amp; Download PDF</button>
      </div>
    `;

    this._bindDrop(content.querySelector('#pdfMergeDrop'), content.querySelector('#pdfMergeInput'), (files) =>
      this._addMergeFiles(files, container, ctx)
    );
    const clr = content.querySelector('#pdfMergeClear');
    if (clr) clr.addEventListener('click', () => { s.mergeItems = []; this.render(container, ctx); });
    content.querySelectorAll('.pdf-merge-up').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.dataset.idx);
        if (i > 0) { const t = s.mergeItems[i - 1]; s.mergeItems[i - 1] = s.mergeItems[i]; s.mergeItems[i] = t; this.render(container, ctx); }
      })
    );
    content.querySelectorAll('.pdf-merge-down').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.dataset.idx);
        if (i < s.mergeItems.length - 1) { const t = s.mergeItems[i + 1]; s.mergeItems[i + 1] = s.mergeItems[i]; s.mergeItems[i] = t; this.render(container, ctx); }
      })
    );
    content.querySelectorAll('.pdf-merge-rm').forEach((b) =>
      b.addEventListener('click', () => { s.mergeItems.splice(Number(b.dataset.idx), 1); this.render(container, ctx); })
    );
    content.querySelector('#pdfMergeOutName').addEventListener('input', (e) => { s.mergeOutputName = e.target.value; });
    content.querySelector('#pdfMergeRunBtn').addEventListener('click', () => this._mergePdfs(container, ctx));
  },

  _renderSplit(content, container, ctx) {
    const s = this._state;
    const picker = this._renderSinglePdfPicker(container, ctx);
    content.innerHTML = `
      ${picker.html}
      ${this._renderAlertsHtml(ctx)}
      ${
        s.activeFile && s.activePages.length
          ? `
            <div class="pdf-stats">
              <div class="pdf-stat-card"><small>Document</small><strong title="${ctx.escapeHtml(s.activeFile.name)}">${ctx.escapeHtml(s.activeFile.name)}</strong></div>
              <div class="pdf-stat-card"><small>Total pages</small><strong>${s.activePages.length}</strong></div>
              <div class="pdf-stat-card"><small>File size</small><strong>${ctx.formatBytes(s.activeFile.size)}</strong></div>
            </div>
            <div class="pdf-config-grid">
              <div class="field" style="margin-bottom:0;">
                <label for="pdfSplitRange">Page range (e.g. 1-3, 5)</label>
                <input id="pdfSplitRange" class="input" type="text" value="${ctx.escapeHtml(s.splitRange)}" placeholder="Leave blank for all pages" />
              </div>
              <div class="field" style="margin-bottom:0;">
                <label for="pdfSplitMode">Output mode</label>
                <select id="pdfSplitMode" class="select">
                  <option value="extract" ${s.splitMode === 'extract' ? 'selected' : ''}>Extract into one PDF</option>
                  <option value="each" ${s.splitMode === 'each' ? 'selected' : ''}>Split into individual page PDFs</option>
                </select>
              </div>
              <div class="field" style="margin-bottom:0;">
                <label for="pdfSplitOutName">Output filename</label>
                <input id="pdfSplitOutName" class="input" type="text" value="${ctx.escapeHtml(s.splitOutputName)}" ${s.splitMode === 'each' ? 'disabled' : ''} />
              </div>
            </div>
            <div class="toolbar">
              <button id="pdfSplitRunBtn" class="btn btn-primary" type="button" ${s.busy ? 'disabled' : ''}>
                ${s.splitMode === 'each' ? 'Split & Download Pages' : 'Extract & Download PDF'}
              </button>
            </div>
          `
          : !s.errorText && !s.busy
            ? '<div class="empty-state"><p>Open a <code>.pdf</code> file to extract selected pages or split it into individual documents.</p></div>'
            : ''
      }
    `;
    picker.bind(content);
    const runBtn = content.querySelector('#pdfSplitRunBtn');
    if (runBtn) {
      content.querySelector('#pdfSplitRange').addEventListener('input', (e) => { s.splitRange = e.target.value; });
      content.querySelector('#pdfSplitMode').addEventListener('change', (e) => { s.splitMode = e.target.value; this.render(container, ctx); });
      content.querySelector('#pdfSplitOutName').addEventListener('input', (e) => { s.splitOutputName = e.target.value; });
      runBtn.addEventListener('click', () => this._runSplit(container, ctx));
    }
  },

  _renderPages(content, container, ctx) {
    const s = this._state;
    const picker = this._renderSinglePdfPicker(container, ctx);
    const rowsHtml = s.pagePlan
      .map((p, idx) => {
        const angle = (p.baseRotation + p.rotateDelta + 3600) % 360;
        return `
          <li class="pdf-row">
            <div class="pdf-row-main">
              <span class="pdf-order-num">${idx + 1}</span>
              <span class="pdf-filename">Original page ${p.origIndex + 1}</span>
              <span class="pdf-sub">${p.width}×${p.height} pt · ${angle}°</span>
            </div>
            <div class="pdf-row-actions">
              <button class="btn btn-ghost btn-sm pdf-pg-up" data-idx="${idx}" type="button" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button class="btn btn-ghost btn-sm pdf-pg-down" data-idx="${idx}" type="button" ${idx === s.pagePlan.length - 1 ? 'disabled' : ''}>↓</button>
              <button class="btn btn-ghost btn-sm pdf-pg-ccw" data-idx="${idx}" type="button" title="Rotate 90° left">↺ 90°</button>
              <button class="btn btn-ghost btn-sm pdf-pg-cw" data-idx="${idx}" type="button" title="Rotate 90° right">↻ 90°</button>
              <button class="btn btn-ghost btn-sm pdf-pg-del" data-idx="${idx}" type="button" ${s.pagePlan.length <= 1 ? 'disabled' : ''}>Delete</button>
            </div>
          </li>
        `;
      })
      .join('');

    content.innerHTML = `
      ${picker.html}
      ${this._renderAlertsHtml(ctx)}
      ${
        s.activeFile && s.pagePlan.length
          ? `
            <div class="pdf-list-box">
              <div class="pdf-list-head">
                <strong>Pages (${s.pagePlan.length} of ${s.activePages.length})</strong>
                <button id="pdfPagesReset" class="btn btn-ghost btn-sm" type="button">Reset changes</button>
              </div>
              <ul class="pdf-rows">${rowsHtml}</ul>
            </div>
            <div class="field" style="margin-bottom:0; max-width:340px;">
              <label for="pdfPagesOutName">Output filename</label>
              <input id="pdfPagesOutName" class="input" type="text" value="${ctx.escapeHtml(s.pagesOutputName)}" />
            </div>
            <div class="toolbar">
              <button id="pdfPagesSaveBtn" class="btn btn-primary" type="button" ${s.busy ? 'disabled' : ''}>Save &amp; Download PDF</button>
            </div>
          `
          : !s.errorText && !s.busy
            ? '<div class="empty-state"><p>Open a <code>.pdf</code> file to reorder, rotate, or remove pages.</p></div>'
            : ''
      }
    `;
    picker.bind(content);
    const saveBtn = content.querySelector('#pdfPagesSaveBtn');
    if (saveBtn) {
      content.querySelector('#pdfPagesReset').addEventListener('click', () => {
        s.pagePlan = s.activePages.map((p) => ({
          origIndex: p.origIndex, width: p.width, height: p.height, baseRotation: p.rotation, rotateDelta: 0,
        }));
        this.render(container, ctx);
      });
      content.querySelectorAll('.pdf-pg-up').forEach((b) =>
        b.addEventListener('click', () => {
          const i = Number(b.dataset.idx);
          if (i > 0) { const t = s.pagePlan[i - 1]; s.pagePlan[i - 1] = s.pagePlan[i]; s.pagePlan[i] = t; this.render(container, ctx); }
        })
      );
      content.querySelectorAll('.pdf-pg-down').forEach((b) =>
        b.addEventListener('click', () => {
          const i = Number(b.dataset.idx);
          if (i < s.pagePlan.length - 1) { const t = s.pagePlan[i + 1]; s.pagePlan[i + 1] = s.pagePlan[i]; s.pagePlan[i] = t; this.render(container, ctx); }
        })
      );
      content.querySelectorAll('.pdf-pg-cw').forEach((b) =>
        b.addEventListener('click', () => { s.pagePlan[Number(b.dataset.idx)].rotateDelta += 90; this.render(container, ctx); })
      );
      content.querySelectorAll('.pdf-pg-ccw').forEach((b) =>
        b.addEventListener('click', () => { s.pagePlan[Number(b.dataset.idx)].rotateDelta -= 90; this.render(container, ctx); })
      );
      content.querySelectorAll('.pdf-pg-del').forEach((b) =>
        b.addEventListener('click', () => {
          if (s.pagePlan.length > 1) { s.pagePlan.splice(Number(b.dataset.idx), 1); this.render(container, ctx); }
        })
      );
      content.querySelector('#pdfPagesOutName').addEventListener('input', (e) => { s.pagesOutputName = e.target.value; });
      saveBtn.addEventListener('click', () => this._exportPagePlan(container, ctx));
    }
  },

  _renderCompress(content, container, ctx) {
    const s = this._state;
    const picker = this._renderSinglePdfPicker(container, ctx);
    content.innerHTML = `
      ${picker.html}
      ${this._renderAlertsHtml(ctx)}
      ${
        s.activeFile && s.activePages.length
          ? `
            <div class="pdf-stats">
              <div class="pdf-stat-card"><small>Document</small><strong title="${ctx.escapeHtml(s.activeFile.name)}">${ctx.escapeHtml(s.activeFile.name)}</strong></div>
              <div class="pdf-stat-card"><small>Current size</small><strong>${ctx.formatBytes(s.activeFile.size)}</strong></div>
              <div class="pdf-stat-card"><small>Pages</small><strong>${s.activePages.length}</strong></div>
            </div>
            <div class="pdf-card-section">
              <h4>Structural Optimization Options</h4>
              <label class="pdf-check-label">
                <input id="pdfOptStreams" type="checkbox" ${s.optObjectStreams ? 'checked' : ''} />
                Use compressed object streams (<code>useObjectStreams</code>)
              </label>
              <label class="pdf-check-label">
                <input id="pdfOptStrip" type="checkbox" ${s.optStripMetadata ? 'checked' : ''} />
                Strip document metadata (title, author, subject, producer, creator)
              </label>
              <p class="pdf-note">Note: Runs 100% locally via <code>pdf-lib</code> without degrading text or image quality. Already-optimized PDFs may see modest savings.</p>
            </div>
            <div class="field" style="margin-bottom:0; max-width:340px;">
              <label for="pdfOptOutName">Output filename</label>
              <input id="pdfOptOutName" class="input" type="text" value="${ctx.escapeHtml(s.optOutputName)}" />
            </div>
            <div class="toolbar">
              <button id="pdfOptRunBtn" class="btn btn-primary" type="button" ${s.busy ? 'disabled' : ''}>Optimize &amp; Download PDF</button>
            </div>
          `
          : !s.errorText && !s.busy
            ? '<div class="empty-state"><p>Open a <code>.pdf</code> file to optimize its structure and strip extra metadata.</p></div>'
            : ''
      }
    `;
    picker.bind(content);
    const runBtn = content.querySelector('#pdfOptRunBtn');
    if (runBtn) {
      content.querySelector('#pdfOptStreams').addEventListener('change', (e) => { s.optObjectStreams = e.target.checked; });
      content.querySelector('#pdfOptStrip').addEventListener('change', (e) => { s.optStripMetadata = e.target.checked; });
      content.querySelector('#pdfOptOutName').addEventListener('input', (e) => { s.optOutputName = e.target.value; });
      runBtn.addEventListener('click', () => this._optimizePdf(container, ctx));
    }
  },

  _renderWatermark(content, container, ctx) {
    const s = this._state;
    const picker = this._renderSinglePdfPicker(container, ctx);
    content.innerHTML = `
      ${picker.html}
      ${this._renderAlertsHtml(ctx)}
      ${
        s.activeFile && s.activePages.length
          ? `
            <div class="pdf-card-section">
              <label class="pdf-check-label">
                <input id="pdfWmEnabled" type="checkbox" ${s.wmEnabled ? 'checked' : ''} />
                Text Watermark
              </label>
              <div class="pdf-config-grid">
                <div class="field" style="margin-bottom:0;">
                  <label for="pdfWmText">Watermark text</label>
                  <input id="pdfWmText" class="input" type="text" value="${ctx.escapeHtml(s.wmText)}" placeholder="CONFIDENTIAL" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label for="pdfWmSize">Font size (pt)</label>
                  <input id="pdfWmSize" class="input" type="number" min="8" max="140" value="${s.wmSize}" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label for="pdfWmOpacity">Opacity: <span id="pdfWmOpVal">${Math.round(s.wmOpacity * 100)}</span>%</label>
                  <input id="pdfWmOpacity" type="range" min="0.05" max="0.85" step="0.05" value="${s.wmOpacity}" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label for="pdfWmAngle">Angle</label>
                  <select id="pdfWmAngle" class="select">
                    <option value="-45" ${Number(s.wmAngle) === -45 ? 'selected' : ''}>Diagonal (-45°)</option>
                    <option value="0" ${Number(s.wmAngle) === 0 ? 'selected' : ''}>Horizontal (0°)</option>
                    <option value="45" ${Number(s.wmAngle) === 45 ? 'selected' : ''}>Diagonal (45°)</option>
                  </select>
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label for="pdfWmColor">Color</label>
                  <select id="pdfWmColor" class="select">
                    <option value="#dc2626" ${s.wmColor === '#dc2626' ? 'selected' : ''}>Red</option>
                    <option value="#64748b" ${s.wmColor === '#64748b' ? 'selected' : ''}>Slate Gray</option>
                    <option value="#2563eb" ${s.wmColor === '#2563eb' ? 'selected' : ''}>Blue</option>
                    <option value="#111827" ${s.wmColor === '#111827' ? 'selected' : ''}>Black</option>
                  </select>
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label for="pdfWmRange">Pages (blank = all)</label>
                  <input id="pdfWmRange" class="input" type="text" value="${ctx.escapeHtml(s.wmRange)}" placeholder="e.g. 1-3" />
                </div>
              </div>
            </div>

            <div class="pdf-card-section">
              <label class="pdf-check-label">
                <input id="pdfPnEnabled" type="checkbox" ${s.pnEnabled ? 'checked' : ''} />
                Page Numbering
              </label>
              <div class="pdf-config-grid">
                <div class="field" style="margin-bottom:0;">
                  <label for="pdfPnFormat">Format</label>
                  <select id="pdfPnFormat" class="select">
                    <option value="Page {n} of {total}" ${s.pnFormat === 'Page {n} of {total}' ? 'selected' : ''}>Page 1 of N</option>
                    <option value="{n} / {total}" ${s.pnFormat === '{n} / {total}' ? 'selected' : ''}>1 / N</option>
                    <option value="{n}" ${s.pnFormat === '{n}' ? 'selected' : ''}>1, 2, 3…</option>
                  </select>
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label for="pdfPnPos">Position</label>
                  <select id="pdfPnPos" class="select">
                    <option value="bottom-center" ${s.pnPosition === 'bottom-center' ? 'selected' : ''}>Bottom Center</option>
                    <option value="bottom-right" ${s.pnPosition === 'bottom-right' ? 'selected' : ''}>Bottom Right</option>
                    <option value="bottom-left" ${s.pnPosition === 'bottom-left' ? 'selected' : ''}>Bottom Left</option>
                    <option value="top-right" ${s.pnPosition === 'top-right' ? 'selected' : ''}>Top Right</option>
                    <option value="top-left" ${s.pnPosition === 'top-left' ? 'selected' : ''}>Top Left</option>
                  </select>
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label for="pdfPnSize">Font size (pt)</label>
                  <input id="pdfPnSize" class="input" type="number" min="6" max="36" value="${s.pnSize}" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label for="pdfPnStart">Start number</label>
                  <input id="pdfPnStart" class="input" type="number" min="1" value="${s.pnStart}" />
                </div>
                <div class="field" style="margin-bottom:0;">
                  <label for="pdfPnRange">Pages (blank = all)</label>
                  <input id="pdfPnRange" class="input" type="text" value="${ctx.escapeHtml(s.pnRange)}" placeholder="e.g. 2-5" />
                </div>
              </div>
            </div>

            <div class="field" style="margin-bottom:0; max-width:340px;">
              <label for="pdfWmOutName">Output filename</label>
              <input id="pdfWmOutName" class="input" type="text" value="${ctx.escapeHtml(s.wmOutputName)}" />
            </div>

            <div class="toolbar">
              <button id="pdfWmRunBtn" class="btn btn-primary" type="button" ${s.busy ? 'disabled' : ''}>Apply &amp; Download PDF</button>
            </div>
          `
          : !s.errorText && !s.busy
            ? '<div class="empty-state"><p>Open a <code>.pdf</code> file to add text watermarks and automatic page numbers.</p></div>'
            : ''
      }
    `;
    picker.bind(content);
    const runBtn = content.querySelector('#pdfWmRunBtn');
    if (runBtn) {
      content.querySelector('#pdfWmEnabled').addEventListener('change', (e) => { s.wmEnabled = e.target.checked; });
      content.querySelector('#pdfWmText').addEventListener('input', (e) => { s.wmText = e.target.value; });
      content.querySelector('#pdfWmSize').addEventListener('input', (e) => { s.wmSize = Number(e.target.value); });
      content.querySelector('#pdfWmOpacity').addEventListener('input', (e) => {
        s.wmOpacity = Number(e.target.value);
        const val = content.querySelector('#pdfWmOpVal');
        if (val) val.textContent = Math.round(s.wmOpacity * 100);
      });
      content.querySelector('#pdfWmAngle').addEventListener('change', (e) => { s.wmAngle = Number(e.target.value); });
      content.querySelector('#pdfWmColor').addEventListener('change', (e) => { s.wmColor = e.target.value; });
      content.querySelector('#pdfWmRange').addEventListener('input', (e) => { s.wmRange = e.target.value; });
      content.querySelector('#pdfPnEnabled').addEventListener('change', (e) => { s.pnEnabled = e.target.checked; });
      content.querySelector('#pdfPnFormat').addEventListener('change', (e) => { s.pnFormat = e.target.value; });
      content.querySelector('#pdfPnPos').addEventListener('change', (e) => { s.pnPosition = e.target.value; });
      content.querySelector('#pdfPnSize').addEventListener('input', (e) => { s.pnSize = Number(e.target.value); });
      content.querySelector('#pdfPnStart').addEventListener('input', (e) => { s.pnStart = Number(e.target.value); });
      content.querySelector('#pdfPnRange').addEventListener('input', (e) => { s.pnRange = e.target.value; });
      content.querySelector('#pdfWmOutName').addEventListener('input', (e) => { s.wmOutputName = e.target.value; });
      runBtn.addEventListener('click', () => this._applyWatermarkAndNumbers(container, ctx));
    }
  },

  _renderImagesToPdf(content, container, ctx) {
    const s = this._state;
    const rowsHtml = s.imgItems.length
      ? s.imgItems
          .map(
            (item, idx) => `
              <li class="pdf-row">
                <div class="pdf-row-main">
                  <span class="pdf-order-num">${idx + 1}</span>
                  <span class="pdf-filename" title="${ctx.escapeHtml(item.file.name)}">${ctx.escapeHtml(item.file.name)}</span>
                  <span class="pdf-sub">${ctx.formatBytes(item.file.size)}</span>
                </div>
                <div class="pdf-row-actions">
                  <button class="btn btn-ghost btn-sm pdf-img-up" data-idx="${idx}" type="button" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button class="btn btn-ghost btn-sm pdf-img-down" data-idx="${idx}" type="button" ${idx === s.imgItems.length - 1 ? 'disabled' : ''}>↓</button>
                  <button class="btn btn-ghost btn-sm pdf-img-rm" data-idx="${idx}" type="button">Remove</button>
                </div>
              </li>
            `
          )
          .join('')
      : '<li class="empty-state" style="padding:1.25rem;">Add PNG, JPG, or WebP images to build a multi-page PDF.</li>';

    content.innerHTML = `
      <div id="pdfImgDrop" class="pdf-drop-inline" tabindex="0" role="button" aria-label="Add images to convert to PDF">
        <input id="pdfImgInput" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden />
        <strong>+ Add images</strong> (PNG, JPG, WebP — click or drop here)
      </div>

      <div class="pdf-list-box">
        <div class="pdf-list-head">
          <strong>Images (${s.imgItems.length})</strong>
          ${s.imgItems.length ? '<button id="pdfImgClear" class="btn btn-ghost btn-sm" type="button">Clear list</button>' : ''}
        </div>
        <ul class="pdf-rows">${rowsHtml}</ul>
      </div>

      <div class="pdf-config-grid">
        <div class="field" style="margin-bottom:0;">
          <label for="pdfImgSize">Page size</label>
          <select id="pdfImgSize" class="select">
            <option value="a4" ${s.imgPageSize === 'a4' ? 'selected' : ''}>A4</option>
            <option value="letter" ${s.imgPageSize === 'letter' ? 'selected' : ''}>Letter</option>
            <option value="fit" ${s.imgPageSize === 'fit' ? 'selected' : ''}>Fit to image</option>
          </select>
        </div>
        <div class="field" style="margin-bottom:0;">
          <label for="pdfImgOrient">Orientation</label>
          <select id="pdfImgOrient" class="select" ${s.imgPageSize === 'fit' ? 'disabled' : ''}>
            <option value="auto" ${s.imgOrientation === 'auto' ? 'selected' : ''}>Auto</option>
            <option value="portrait" ${s.imgOrientation === 'portrait' ? 'selected' : ''}>Portrait</option>
            <option value="landscape" ${s.imgOrientation === 'landscape' ? 'selected' : ''}>Landscape</option>
          </select>
        </div>
        <div class="field" style="margin-bottom:0;">
          <label for="pdfImgMargin">Margin</label>
          <select id="pdfImgMargin" class="select">
            <option value="none" ${s.imgMargin === 'none' ? 'selected' : ''}>None</option>
            <option value="small" ${s.imgMargin === 'small' ? 'selected' : ''}>Small</option>
            <option value="normal" ${s.imgMargin === 'normal' ? 'selected' : ''}>Normal</option>
          </select>
        </div>
        <div class="field" style="margin-bottom:0;">
          <label for="pdfImgOutName">Output filename</label>
          <input id="pdfImgOutName" class="input" type="text" value="${ctx.escapeHtml(s.imgOutputName)}" />
        </div>
      </div>

      ${this._renderAlertsHtml(ctx)}

      <div class="toolbar">
        <button id="pdfImgRunBtn" class="btn btn-primary" type="button" ${!s.imgItems.length || s.busy ? 'disabled' : ''}>Create &amp; Download PDF</button>
      </div>
    `;

    this._bindDrop(content.querySelector('#pdfImgDrop'), content.querySelector('#pdfImgInput'), (files) => {
      const list = Array.from(files || []).filter((f) => ctx.isImage(f));
      list.forEach((file) => s.imgItems.push({ id: s.idCounter++, file, source: 'local' }));
      if (list.length) {
        s.statusText = `Added ${list.length} image${list.length === 1 ? '' : 's'}.`;
        s.statusTone = 'info';
      }
      this.render(container, ctx);
    });
    const clr = content.querySelector('#pdfImgClear');
    if (clr) clr.addEventListener('click', () => { s.imgItems = []; this.render(container, ctx); });
    content.querySelectorAll('.pdf-img-up').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.dataset.idx);
        if (i > 0) { const t = s.imgItems[i - 1]; s.imgItems[i - 1] = s.imgItems[i]; s.imgItems[i] = t; this.render(container, ctx); }
      })
    );
    content.querySelectorAll('.pdf-img-down').forEach((b) =>
      b.addEventListener('click', () => {
        const i = Number(b.dataset.idx);
        if (i < s.imgItems.length - 1) { const t = s.imgItems[i + 1]; s.imgItems[i + 1] = s.imgItems[i]; s.imgItems[i] = t; this.render(container, ctx); }
      })
    );
    content.querySelectorAll('.pdf-img-rm').forEach((b) =>
      b.addEventListener('click', () => { s.imgItems.splice(Number(b.dataset.idx), 1); this.render(container, ctx); })
    );
    content.querySelector('#pdfImgSize').addEventListener('change', (e) => { s.imgPageSize = e.target.value; this.render(container, ctx); });
    content.querySelector('#pdfImgOrient').addEventListener('change', (e) => { s.imgOrientation = e.target.value; });
    content.querySelector('#pdfImgMargin').addEventListener('change', (e) => { s.imgMargin = e.target.value; });
    content.querySelector('#pdfImgOutName').addEventListener('input', (e) => { s.imgOutputName = e.target.value; });
    content.querySelector('#pdfImgRunBtn').addEventListener('click', () => this._createPdfFromImages(container, ctx));
  },
};
