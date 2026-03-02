(function () {
  'use strict';

  const BUTTON_ID = 'vsix-download-btn';
  const DOWNLOAD_URL_TEMPLATE =
    'https://marketplace.visualstudio.com/_apis/public/gallery/publishers/{publisher}/vsextensions/{extension}/{version}/vspackage';

  function parseItemName() {
    const params = new URLSearchParams(window.location.search);
    const itemName = params.get('itemName');
    if (!itemName) return null;

    const dotIndex = itemName.indexOf('.');
    if (dotIndex === -1) return null;

    return {
      publisher: itemName.substring(0, dotIndex),
      extension: itemName.substring(dotIndex + 1),
    };
  }

  function getVersion() {
    // 尝试从页面 DOM 获取版本号
    const versionEl = document.querySelector(
      '.ux-table-metadata td[data-content="Version"] + td'
    );
    if (versionEl) return versionEl.textContent.trim();

    // 备选：查找带有 Version 文字的元素
    const allCells = document.querySelectorAll('.ux-table-metadata td');
    for (let i = 0; i < allCells.length; i++) {
      if (allCells[i].textContent.trim() === 'Version' && allCells[i + 1]) {
        return allCells[i + 1].textContent.trim();
      }
    }

    // 备选：从 meta / JSON 数据提取
    const scripts = document.querySelectorAll('script[type="application/json"]');
    for (const script of scripts) {
      try {
        const data = JSON.parse(script.textContent);
        const version = findVersionInObject(data);
        if (version) return version;
      } catch (e) {
        // ignore
      }
    }

    return null;
  }

  function findVersionInObject(obj) {
    if (!obj || typeof obj !== 'object') return null;
    if (obj.VersionValue) return obj.VersionValue;
    for (const key of Object.keys(obj)) {
      const result = findVersionInObject(obj[key]);
      if (result) return result;
    }
    return null;
  }

  function buildDownloadUrl(publisher, extension, version) {
    return DOWNLOAD_URL_TEMPLATE.replace('{publisher}', publisher)
      .replace('{extension}', extension)
      .replace('{version}', version);
  }

  function removeExistingButton() {
    const existing = document.getElementById(BUTTON_ID);
    if (existing) existing.remove();
  }

  function injectButton() {
    // 防重复
    if (document.getElementById(BUTTON_ID)) return;

    const info = parseItemName();
    if (!info) return;

    const version = getVersion();
    if (!version) return;

    const downloadUrl = buildDownloadUrl(info.publisher, info.extension, version);

    // 找到 Install 按钮，将 Download 按钮插入到其右侧
    const installBtn = document.querySelector('.install-button-container');
    if (!installBtn) return;

    const link = document.createElement('a');
    link.id = BUTTON_ID;
    link.href = downloadUrl;
    link.className = 'vsix-download-btn';
    link.textContent = 'Download';
    link.title = `下载 ${info.publisher}.${info.extension} v${version}`;

    // 插入到 Install 按钮之后
    installBtn.insertAdjacentElement('afterend', link);
  }

  // 使用 MutationObserver 等待页面内容加载完成
  let retryCount = 0;
  const MAX_RETRIES = 50; // 最多等待 ~10 秒

  function tryInject() {
    injectButton();

    if (!document.getElementById(BUTTON_ID) && retryCount < MAX_RETRIES) {
      retryCount++;
      setTimeout(tryInject, 200);
    }
  }

  // 监听 URL 变化（SPA 导航）
  let lastUrl = location.href;
  const urlObserver = new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      removeExistingButton();
      retryCount = 0;
      tryInject();
    }
  });

  urlObserver.observe(document.body, { childList: true, subtree: true });

  // 初始注入
  tryInject();
})();
