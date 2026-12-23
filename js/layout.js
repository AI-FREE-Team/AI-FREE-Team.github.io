/**
 * AI . FREE Team — Minimal Editorial Layout Shell
 * Zero extra network requests, pure navigation + footer + toast
 */
window.AIFreeLayout = (function () {
  const NAV_ITEMS = [
    { key: 'home', label: '首頁', href: './index.html' },
    { key: 'lessons', label: '線上學習', href: './lessons.html' },
    { key: 'opensource', label: '學習資源', href: './opensource.html' },
    { key: 'sources', label: '參考資源', href: './sources.html' },
    { key: 'solutions', label: '企業方案', href: './solutions.html' }
  ];

  let toastTimer = null;

  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function renderHeader(activePage) {
    const header = document.getElementById('site-header');
    if (!header) return;

    header.className = 'site-header';
    header.innerHTML = `
      <div class="container nav-inner">
        <a href="./index.html" class="brand-lockup" aria-label="AI . FREE Team 首頁">
          <div class="brand-icon-wrap">
            <img src="./assets/af-icon.png" alt="AI . FREE Team">
          </div>
          <span class="brand-title">
            <span class="color-ai">AI</span>
            <span class="color-team"> . </span>
            <span class="color-free">FREE</span>
            <span class="color-team"> Team</span>
          </span>
        </a>

        <nav class="nav-links" id="nav-links" aria-label="主導覽列">
          ${NAV_ITEMS.map(
            (item) =>
              `<a href="${item.href}" class="nav-link ${item.key === activePage ? 'active' : ''}">${item.label}</a>`
          ).join('')}
        </nav>

        <div class="nav-actions">
          <a href="./solutions.html" class="btn btn-primary btn-sm">企業洽詢</a>
          <button type="button" id="mobile-menu-btn" class="btn btn-secondary btn-icon mobile-menu-btn" aria-label="展開選單" aria-expanded="false">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          </button>
        </div>
      </div>
    `;
  }

  function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;

    footer.className = 'site-footer';
    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <img src="./assets/af-logo.png" alt="AI . FREE Team" class="footer-logo">
            <p style="margin:0 0 14px;font-size:0.88rem;color:var(--ink-secondary);max-width:44ch;">
              智悠科技（AI . FREE Team）深耕 AI 領域十年，期望透過普及化 AI 學習資源，打造更友善的 AI 產業生態系，同時協助企業導入客製化 AI 內訓、技術架構顧問與品牌商業合作。
            </p>
            <a href="mailto:AI.Free.Team@gmail.com" class="text-link mono" style="font-size:0.82rem;">AI.Free.Team@gmail.com</a>
          </div>

          <div>
            <h4 class="footer-col-title">網站導覽</h4>
            <ul class="footer-links">
              ${NAV_ITEMS.map((item) => `<li><a href="${item.href}">${item.label}</a></li>`).join('')}
            </ul>
          </div>

          <div>
            <h4 class="footer-col-title">官方頻道</h4>
            <ul class="footer-links">
              <li><a href="https://www.youtube.com/@AI.FreeTeam" target="_blank" rel="noopener">YouTube @AI.FreeTeam ↗</a></li>
              <li><a href="https://www.facebook.com/aifreeteam" target="_blank" rel="noopener">Facebook 官方粉絲專頁 ↗</a></li>
              <li><a href="https://www.facebook.com/groups/AI.Free.Community/" target="_blank" rel="noopener">Facebook 自由學習社群 ↗</a></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span>© 2018–2026 智悠科技有限公司（AI . FREE Team）· Free Your Limits</span>
          <a href="https://ai-free-team.github.io/" target="_blank" rel="noopener" class="text-link mono" style="font-size:0.8rem;color:var(--ink-muted);">ai-free-team.github.io ↗</a>
        </div>
      </div>
    `;
  }

  function ensureToast() {
    if (document.getElementById('toast')) return;
    const div = document.createElement('div');
    div.id = 'toast';
    div.className = 'toast';
    div.setAttribute('role', 'status');
    div.setAttribute('aria-live', 'polite');
    document.body.appendChild(div);
  }

  function init(activePage) {
    renderHeader(activePage);
    renderFooter();
    ensureToast();

    const menuBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('nav-links');
    menuBtn?.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  return { init, showToast };
})();
