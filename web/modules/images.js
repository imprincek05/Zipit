window.ZipitModules = window.ZipitModules || {};

/**
 * Images module — starter client-side resize, quality & format converter.
 * Collaborators: extend this module with cropping, rotation, and filters.
 */
window.ZipitModules.images = {
  _objectUrl: null,

  render(container, ctx) {
    if (this._objectUrl) {
      URL.revokeObjectURL(this._objectUrl);
      this._objectUrl = null;
    }

    const file = ctx.selectedFile && ctx.isImage(ctx.selectedFile)
      ? ctx.selectedFile
      : ctx.files.find(ctx.isImage) || null;

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h3>Image Editor &amp; Converter</h3>
          <p>Resize, adjust compression quality, and convert between PNG, JPEG, and WebP locally.</p>
        </div>
        <span class="badge ready">Starter ready</span>
      </div>
      <div id="imgBody"></div>
    `;

    const body = container.querySelector('#imgBody');
    if (!file) {
      body.innerHTML = `
        <div class="empty-state">
          <p>Upload an image (<code>PNG</code>, <code>JPG</code>, <code>WebP</code>) to preview, resize, and convert it here.</p>
        </div>
      `;
      return;
    }

    const url = URL.createObjectURL(file);
    this._objectUrl = url;
    const img = new Image();

    body.innerHTML = `
      <div class="grid-2">
        <div class="preview-box">
          <img id="imgPreview" alt="Uploaded image preview" src="${url}" />
        </div>
        <div>
          <div class="stats-row" id="imgMeta">Loading image dimensions…</div>
          <div class="grid-2">
            <div class="field">
              <label for="imgWidth">Width (px)</label>
              <input id="imgWidth" class="input" type="number" min="1" />
            </div>
            <div class="field">
              <label for="imgHeight">Height (px)</label>
              <input id="imgHeight" class="input" type="number" min="1" />
            </div>
          </div>
          <div class="field">
            <label><input id="imgLockAspect" type="checkbox" checked /> Lock aspect ratio</label>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="imgFormat">Output format</label>
              <select id="imgFormat" class="select">
                <option value="image/webp">WebP</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/png">PNG</option>
              </select>
            </div>
            <div class="field">
              <label for="imgQuality">Quality: <span id="imgQualityVal">85</span>%</label>
              <input id="imgQuality" type="range" min="10" max="100" value="85" />
            </div>
          </div>
          <div class="toolbar">
            <button id="imgDownload" class="btn btn-primary" type="button">Convert &amp; Download</button>
          </div>
          <p id="imgOutputInfo" class="stats-row"></p>
        </div>
      </div>
    `;

    const widthInput = body.querySelector('#imgWidth');
    const heightInput = body.querySelector('#imgHeight');
    const lockAspect = body.querySelector('#imgLockAspect');
    const formatSelect = body.querySelector('#imgFormat');
    const qualityInput = body.querySelector('#imgQuality');
    const qualityVal = body.querySelector('#imgQualityVal');
    const metaEl = body.querySelector('#imgMeta');
    const outputInfo = body.querySelector('#imgOutputInfo');
    let aspectRatio = 1;

    img.onload = () => {
      aspectRatio = img.naturalWidth / img.naturalHeight || 1;
      widthInput.value = img.naturalWidth;
      heightInput.value = img.naturalHeight;
      metaEl.textContent = `Original: ${img.naturalWidth} × ${img.naturalHeight} px · ${ctx.formatBytes(file.size)}`;
    };
    img.src = url;

    widthInput.addEventListener('input', () => {
      if (lockAspect.checked && widthInput.value) {
        heightInput.value = Math.max(1, Math.round(Number(widthInput.value) / aspectRatio));
      }
    });

    heightInput.addEventListener('input', () => {
      if (lockAspect.checked && heightInput.value) {
        widthInput.value = Math.max(1, Math.round(Number(heightInput.value) * aspectRatio));
      }
    });

    qualityInput.addEventListener('input', () => {
      qualityVal.textContent = qualityInput.value;
    });

    body.querySelector('#imgDownload').addEventListener('click', () => {
      const targetW = Math.max(1, Number(widthInput.value) || img.naturalWidth);
      const targetH = Math.max(1, Number(heightInput.value) || img.naturalHeight);
      const format = formatSelect.value;
      const quality = Number(qualityInput.value) / 100;

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob((blob) => {
        if (!blob) {
          outputInfo.textContent = 'Could not convert image in this browser.';
          return;
        }
        const ext = format.split('/')[1].replace('jpeg', 'jpg');
        const baseName = file.name.replace(/\.[^.]+$/, '');
        ctx.downloadBlob(blob, `${baseName}-${targetW}x${targetH}.${ext}`);
        outputInfo.textContent = `Exported ${targetW} × ${targetH} px ${ext.toUpperCase()} (${ctx.formatBytes(blob.size)})`;
      }, format, quality);
    });
  },
};
