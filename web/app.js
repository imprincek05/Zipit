(() => {
  const state = {
    files: [],
    selectedIndex: -1,
    activeTab: 'images',
  };

  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');
  const browseBtn = document.getElementById('browseBtn');
  const queuePanel = document.getElementById('queuePanel');
  const queueCount = document.getElementById('queueCount');
  const queueList = document.getElementById('queueList');
  const clearQueueBtn = document.getElementById('clearQueueBtn');
  const workspaceContent = document.getElementById('workspaceContent');
  const themeToggle = document.getElementById('themeToggle');
  const tabButtons = Array.from(document.querySelectorAll('.tab'));

  const isImage = (file) => file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);
  const isPdf = (file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  const isArchive = (file) => /\.(zip|rar|7z|tar|gz)$/i.test(file.name);
  const isTextLike = (file) =>
    file.type.startsWith('text/') ||
    /\.(txt|md|csv|json|xml|html?|css|js|ts|py|java|c|cpp|yml|yaml|log)$/i.test(file.name);

  const detectTab = (file) => {
    if (isImage(file)) return 'images';
    if (isPdf(file)) return 'pdf';
    if (isArchive(file)) return 'archives';
    if (isTextLike(file)) return 'text';
    return state.activeTab;
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  };

  const escapeHtml = (value) =>
    String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const downloadBlob = (blob, filename) => {
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const fileCategory = (file) => {
    if (isImage(file)) return 'Image';
    if (isPdf(file)) return 'PDF';
    if (isArchive(file)) return 'Archive';
    if (isTextLike(file)) return 'Text';
    return 'File';
  };

  const renderQueue = () => {
    queuePanel.classList.toggle('hidden', state.files.length === 0);
    queueCount.textContent = state.files.length;
    queueList.innerHTML = '';

    state.files.forEach((file, index) => {
      const li = document.createElement('li');
      li.className = `queue-item${index === state.selectedIndex ? ' selected' : ''}`;
      li.innerHTML = `
        <div class="queue-item-meta">
          <span class="badge">${fileCategory(file)}</span>
          <div style="min-width:0;">
            <div class="queue-item-name">${escapeHtml(file.name)}</div>
            <div class="queue-item-sub">${formatBytes(file.size)} · ${new Date(file.lastModified).toLocaleDateString()}</div>
          </div>
        </div>
        <button class="btn btn-ghost btn-sm" type="button" data-remove="${index}">Remove</button>
      `;

      li.addEventListener('click', (event) => {
        if (event.target.matches('[data-remove]')) return;
        state.selectedIndex = index;
        setActiveTab(detectTab(file));
      });

      li.querySelector('[data-remove]').addEventListener('click', () => {
        state.files.splice(index, 1);
        if (state.selectedIndex >= state.files.length) {
          state.selectedIndex = state.files.length - 1;
        }
        renderQueue();
        renderWorkspace();
      });

      queueList.appendChild(li);
    });
  };

  const renderWorkspace = () => {
    const mod = window.ZipitModules[state.activeTab];
    if (!mod) return;
    mod.render(workspaceContent, {
      files: state.files,
      selectedFile: state.files[state.selectedIndex] || null,
      isImage,
      isPdf,
      isArchive,
      isTextLike,
      formatBytes,
      escapeHtml,
      downloadBlob,
    });
  };

  const setActiveTab = (tabName) => {
    state.activeTab = tabName;
    tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    renderQueue();
    renderWorkspace();
  };

  const addFiles = (incoming) => {
    const list = Array.from(incoming || []);
    if (!list.length) return;
    const firstNewIndex = state.files.length;
    state.files.push(...list);
    state.selectedIndex = firstNewIndex;
    setActiveTab(detectTab(list[0]));
  };

  // Events
  browseBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    fileInput.click();
  });

  dropZone.addEventListener('click', () => fileInput.click());
  dropZone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      fileInput.click();
    }
  });

  fileInput.addEventListener('change', () => {
    addFiles(fileInput.files);
    fileInput.value = '';
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    dropZone.addEventListener(evt, (event) => {
      event.preventDefault();
      dropZone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    dropZone.addEventListener(evt, (event) => {
      event.preventDefault();
      dropZone.classList.remove('dragover');
    });
  });

  dropZone.addEventListener('drop', (event) => {
    addFiles(event.dataTransfer.files);
  });

  clearQueueBtn.addEventListener('click', () => {
    state.files = [];
    state.selectedIndex = -1;
    renderQueue();
    renderWorkspace();
  });

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  });

  themeToggle.addEventListener('click', () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      document.documentElement.removeAttribute('data-theme');
      themeToggle.textContent = 'Light mode';
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      themeToggle.textContent = 'Dark mode';
    }
  });

  // Initial render
  renderWorkspace();
})();
