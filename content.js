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

  function findInstallButton() {
    // 多种选择器查找 Install 按钮或其容器
    const selectors = [
      '.install-button-container',
      '.ux-button.install',
      'button.install',
      '[class*="install" i][class*="button" i]',
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  function injectButton() {
    // 防重复
    if (document.getElementById(BUTTON_ID)) return;

    const info = parseItemName();
    if (!info) {
      console.log('[VSIX Downloader] 无法从 URL 解析插件信息');
      return;
    }

    const version = getVersion();
    if (!version) {
      console.log('[VSIX Downloader] 未找到版本号');
      return;
    }

    const downloadUrl = buildDownloadUrl(info.publisher, info.extension, version);

    // 查找 Install 按钮，将 Download 插入到其右侧
    const installBtn = findInstallButton();
    if (!installBtn) {
      console.log('[VSIX Downloader] 未找到 Install 按钮');
      return;
    }

    // 克隆 Install 按钮结构以复用相同样式
    const link = installBtn.cloneNode(true);
    link.id = BUTTON_ID;
    // 清除原有点击事件
    const clone = link.cloneNode(true);

    // 设置下载链接
    clone.setAttribute('href', downloadUrl);
    clone.removeAttribute('data-bind');
    clone.removeAttribute('onclick');
    clone.style.marginLeft = '8px';
    clone.style.textDecoration = 'none';

    // 替换按钮文字为 Download，保留 DOM 结构以继承字体样式
    function replaceText(node) {
      for (const child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE && child.textContent.trim()) {
          child.textContent = child.textContent.replace(/install/i, 'Download');
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          replaceText(child);
        }
      }
    }
    replaceText(clone);

    clone.id = BUTTON_ID;
    clone.title = `下载 ${info.publisher}.${info.extension} v${version}`;

    // 插入到 Install 按钮之后
    installBtn.insertAdjacentElement('afterend', clone);
    console.log('[VSIX Downloader] 下载按钮已注入', downloadUrl);
  }

  // 监听 DOM 变化：URL 切换时重新注入，按钮被框架移除时也重新注入
  let lastUrl = location.href;
  let debounceTimer = null;

  const observer = new MutationObserver(() => {
    const urlChanged = location.href !== lastUrl;
    if (urlChanged) {
      lastUrl = location.href;
      removeExistingButton();
    }

    // 按钮不存在时重新注入（防抖，避免频繁触发）
    if (!document.getElementById(BUTTON_ID)) {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(injectButton, 300);
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // 初始注入
  injectButton();
})();
