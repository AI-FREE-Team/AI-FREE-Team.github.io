/**
 * AI . FREE Team — Lean Multi-Page Controller
 */
(function () {
  const Layout = window.AIFreeLayout;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function fetchJson(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`無法載入 ${path}`);
    return res.json();
  }

  function downloadTextFile(filename, content) {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // =========================================================================
  // PAGE 1: HOME (index.html)
  // =========================================================================
  async function initHomePage() {
    const epData = await fetchJson('./data/episodes.json');
    const episodes = epData.episodes || [];

    const epCountEl = document.getElementById('home-episode-count');
    if (epCountEl && episodes.length) {
      epCountEl.textContent = `${episodes.length}+`;
    }

    const quotes = [
      {
        tag: '10 週年初衷',
        text: '從 2016 投入 AI 至今邁入十年，我們提倡「打破知識藩籬、自由學習」的初衷始終不曾改。以開源學習資源帶大眾上手，以專業顧問與內訓助企業落地。'
      },
      ...episodes
        .filter((e) => e.xiaoyouQuote)
        .slice(0, 6)
        .map((e) => ({ tag: `${e.trackLabel} · ${e.number}`, text: e.xiaoyouQuote }))
    ];
    let qIdx = 0;
    const renderQuote = () => {
      const q = quotes[qIdx % quotes.length];
      const textEl = document.getElementById('host-quote-text');
      const tagEl = document.getElementById('host-quote-tag');
      if (textEl) textEl.textContent = `「${q.text}」`;
      if (tagEl) tagEl.textContent = q.tag;
    };
    renderQuote();
    document.getElementById('quote-cycle-btn')?.addEventListener('click', () => {
      qIdx += 1;
      renderQuote();
    });

    const grid = document.getElementById('home-episodes-grid');
    if (grid) {
      const featured = episodes.filter((e) => e.featured);
      const list = featured.length >= 4 ? featured.slice(0, 4) : episodes.slice(0, 4);
      grid.innerHTML = list
        .map(
          (ep) => `
          <a class="video-item" href="./lessons.html?ep=${encodeURIComponent(ep.id)}">
            <div class="video-thumb">
              <img src="https://i.ytimg.com/vi/${encodeURIComponent(ep.youtubeId)}/hqdefault.jpg" alt="${escapeHtml(ep.title)}" loading="lazy">
              <span class="video-dur">${escapeHtml(ep.duration)}</span>
            </div>
            <div class="video-meta-line">
              <span class="tag-accent">${escapeHtml(ep.trackLabel)}</span>
              <span>·</span>
              <span>${escapeHtml(ep.publishedAt)}</span>
            </div>
            <h3>${escapeHtml(ep.shortTitle || ep.title)}</h3>
            <p>${escapeHtml(ep.summary)}</p>
          </a>
        `
        )
        .join('');
    }
  }

  // =========================================================================
  // PAGE 2: ONLINE LEARNING — Hahow + Video Gallery & Theater Modal (lessons.html)
  // =========================================================================
  async function initLessonsPage() {
    const epData = await fetchJson('./data/episodes.json');
    const series = epData.series || {};
    const tracks = epData.tracks || [];
    const episodes = epData.episodes || [];
    const hahowCourses = epData.hahowCourses || [];

    // 1. Render Hahow Structured Courses
    const hahowGrid = document.getElementById('hahow-courses-grid');
    if (hahowGrid && hahowCourses.length) {
      hahowGrid.innerHTML = hahowCourses
        .map(
          (c) => `
          <article class="hahow-item">
            <a href="${escapeHtml(c.url)}" target="_blank" rel="noopener" class="hahow-cover">
              <img src="${escapeHtml(c.cover)}" alt="${escapeHtml(c.title)}" loading="lazy">
            </a>
            <div class="video-meta-line" style="margin-bottom:6px;">
              <span class="tag-accent">${escapeHtml(c.category)}</span>
              <span>·</span>
              <span>Hahow 好學校</span>
            </div>
            <h3><a href="${escapeHtml(c.url)}" target="_blank" rel="noopener">${escapeHtml(c.title)}</a></h3>
            <div class="hahow-metrics mono">
              <span>★ ${escapeHtml(c.rating)}（${escapeHtml(c.reviews)} 則評價）</span>
              <span>·</span>
              <span>${escapeHtml(c.students)} 位同學</span>
              <span>·</span>
              <span>${escapeHtml(c.duration)}</span>
            </div>
            <p class="hahow-summary">${escapeHtml(c.summary)}</p>
            <ul class="plain-list">
              ${(c.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
            </ul>
            <div style="margin-top:auto;padding-top:8px;">
              <a href="${escapeHtml(c.url)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">前往 Hahow 查看完整課綱 ↗</a>
            </div>
          </article>
        `
        )
        .join('');
    }

    // 2. Video Gallery + Theater Lightbox Modal
    const params = new URLSearchParams(window.location.search);
    const urlTrack = (params.get('track') || 'all').toLowerCase();
    const urlEp = (params.get('ep') || '').toLowerCase();

    const state = {
      activeTrack: tracks.some((t) => t.id === urlTrack) ? urlTrack : 'all',
      search: '',
      sort: 'latest',
      visibleLimit: 9,
      activeEpisode: null,
      activeChapterSec: 0,
      ytPlayer: null,
      ytReady: false,
      ytCurrentVideoId: null,
      pendingSeekSeconds: null
    };

    const modalEl = document.getElementById('video-modal');

    function destroyYT() {
      if (state.ytPlayer && typeof state.ytPlayer.destroy === 'function') {
        try {
          state.ytPlayer.destroy();
        } catch {
          // Ignore
        }
      }
      state.ytPlayer = null;
      state.ytCurrentVideoId = null;
      const shell = document.getElementById('video-frame-shell');
      if (shell) shell.innerHTML = '';
    }

    function mountModalPlayer(videoId, startSeconds = 0, autoplay = true) {
      const shell = document.getElementById('video-frame-shell');
      if (!shell || !videoId) return;

      if (state.ytPlayer && state.ytCurrentVideoId === videoId && typeof state.ytPlayer.seekTo === 'function') {
        state.ytPlayer.seekTo(startSeconds, true);
        if (autoplay) state.ytPlayer.playVideo();
        return;
      }

      if (state.ytReady && window.YT && window.YT.Player) {
        destroyYT();
        shell.innerHTML = '<div id="yt-player-mount"></div>';
        state.ytCurrentVideoId = videoId;
        state.ytPlayer = new window.YT.Player('yt-player-mount', {
          videoId,
          playerVars: {
            rel: 0,
            modestbranding: 1,
            start: startSeconds,
            autoplay: autoplay ? 1 : 0,
            origin: window.location.origin.startsWith('http') ? window.location.origin : undefined
          },
          events: {
            onReady: (e) => {
              if (state.pendingSeekSeconds !== null) {
                e.target.seekTo(state.pendingSeekSeconds, true);
                e.target.playVideo();
                state.pendingSeekSeconds = null;
              }
            }
          }
        });
        return;
      }

      state.ytCurrentVideoId = videoId;
      const autoParam = autoplay ? '&autoplay=1' : '';
      shell.innerHTML = `
        <iframe
          src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?start=${startSeconds}${autoParam}&rel=0&modestbranding=1"
          title="AI . FREE Lecture YouTube 播放器"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen>
        </iframe>
      `;
    }

    window.onYouTubeIframeAPIReady = function () {
      state.ytReady = true;
    };
    if (!window.YT) {
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    } else if (window.YT.Player) {
      state.ytReady = true;
    }

    function getFilteredEpisodes() {
      const kw = state.search.trim().toLowerCase();
      let list = episodes.filter((ep) => {
        const trackOk = state.activeTrack === 'all' || ep.track === state.activeTrack;
        const kwOk =
          !kw ||
          ep.title.toLowerCase().includes(kw) ||
          ep.summary.toLowerCase().includes(kw) ||
          (ep.trackLabel || '').toLowerCase().includes(kw) ||
          (ep.stage || '').toLowerCase().includes(kw);
        return trackOk && kwOk;
      });

      if (state.sort === 'latest') {
        list = [...list].sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
      } else if (state.sort === 'popular') {
        list = [...list].sort((a, b) => (b.views || 0) - (a.views || 0));
      }
      return list;
    }

    function renderTrackTabs() {
      const container = document.getElementById('track-tabs');
      if (!container) return;
      container.innerHTML = tracks
        .map((t) => {
          const cnt = t.id === 'all' ? episodes.length : episodes.filter((e) => e.track === t.id).length;
          return `
            <button type="button" class="track-tab ${t.id === state.activeTrack ? 'active' : ''}" data-track="${escapeHtml(t.id)}">
              <span>${escapeHtml(t.label)}</span>
              <span class="track-count">${cnt}</span>
            </button>
          `;
        })
        .join('');

      container.querySelectorAll('.track-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.activeTrack = btn.dataset.track;
          state.visibleLimit = 9;
          renderTrackTabs();
          renderGallery();
        });
      });
    }

    function renderGallery() {
      const grid = document.getElementById('video-catalog-grid');
      const countEl = document.getElementById('gallery-count-label');
      const loadMoreBtn = document.getElementById('video-load-more');
      if (!grid) return;

      const filtered = getFilteredEpisodes();
      const shown = filtered.slice(0, state.visibleLimit);

      if (countEl) {
        countEl.textContent = filtered.length
          ? `顯示 ${shown.length} / ${filtered.length} 部影片`
          : '找不到符合條件的影片';
      }
      if (loadMoreBtn) {
        loadMoreBtn.style.display = filtered.length > shown.length ? 'inline-flex' : 'none';
      }

      if (!shown.length) {
        grid.innerHTML = `<p style="color:var(--ink-muted);grid-column:1/-1;margin:8px 0;">找不到符合關鍵字的影片，請試試其他詞彙或切換分類。</p>`;
        return;
      }

      grid.innerHTML = shown
        .map(
          (ep) => `
          <button type="button" class="video-item" data-ep-id="${escapeHtml(ep.id)}">
            <div class="video-thumb">
              <img src="https://i.ytimg.com/vi/${encodeURIComponent(ep.youtubeId)}/hqdefault.jpg" alt="${escapeHtml(ep.title)}" loading="lazy">
              <span class="play-indicator" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>
              </span>
              <span class="video-dur">${escapeHtml(ep.duration)}</span>
            </div>
            <div class="video-meta-line">
              <span class="tag-accent">${escapeHtml(ep.trackLabel)}</span>
              <span>·</span>
              <span>${escapeHtml(ep.publishedAt)}</span>
            </div>
            <h3>${escapeHtml(ep.shortTitle || ep.title)}</h3>
            <p>${escapeHtml(ep.summary)}</p>
          </button>
        `
        )
        .join('');

      grid.querySelectorAll('.video-item').forEach((card) => {
        card.addEventListener('click', () => openVideoModal(card.dataset.epId));
      });
    }

    function renderModalChapters(ep) {
      const listEl = document.getElementById('video-modal-chapters-list');
      if (!listEl) return;
      if (!ep.chapters || !ep.chapters.length) {
        listEl.innerHTML = `<p style="font-size:0.84rem;color:var(--ink-muted);">本集未設定章節時間軸。</p>`;
        return;
      }

      listEl.innerHTML = ep.chapters
        .map(
          (ch) => `
          <button type="button" class="chapter-btn ${state.activeChapterSec === ch.seconds ? 'active' : ''}" data-sec="${ch.seconds}">
            <span class="chapter-time">${escapeHtml(ch.time)}</span>
            <span class="chapter-label">${escapeHtml(ch.title)}</span>
          </button>
        `
        )
        .join('');

      listEl.querySelectorAll('.chapter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sec = Number(btn.dataset.sec) || 0;
          state.activeChapterSec = sec;
          if (state.ytPlayer && state.ytCurrentVideoId === ep.youtubeId && typeof state.ytPlayer.seekTo === 'function') {
            state.ytPlayer.seekTo(sec, true);
            state.ytPlayer.playVideo();
          } else {
            state.pendingSeekSeconds = sec;
            mountModalPlayer(ep.youtubeId, sec, true);
          }
          renderModalChapters(ep);
        });
      });
    }

    function openVideoModal(episodeId, autoplay = true) {
      const ep = episodes.find((e) => e.id === episodeId);
      if (!ep || !modalEl) return;
      state.activeEpisode = ep;
      state.activeChapterSec = 0;
      state.pendingSeekSeconds = null;

      const metaEl = document.getElementById('video-modal-meta');
      if (metaEl) {
        metaEl.innerHTML = `
          <span style="color:var(--ai-blue-ink);font-weight:600;">${escapeHtml(ep.trackLabel)}</span>
          <span>·</span>
          <span>${escapeHtml(ep.number)}</span>
          <span>·</span>
          <span>${escapeHtml(ep.duration)}</span>
          <span>·</span>
          <span>${escapeHtml(ep.publishedAt)}</span>
        `;
      }

      const ytTop = document.getElementById('video-modal-yt-top');
      if (ytTop) ytTop.href = `https://www.youtube.com/watch?v=${encodeURIComponent(ep.youtubeId)}`;

      const detailEl = document.getElementById('video-modal-detail');
      if (detailEl) {
        const resLinks = [
          ...(ep.resources || []).map((r) => ({
            label: r.label.replace(/^[^\w\u4e00-\u9fa5]+/, ''),
            url: r.url,
            external: true
          })),
          ...(ep.templateIds && ep.templateIds.length
            ? [{ label: '查看配套 Skill 模組', url: './opensource.html#skill-hub', external: false }]
            : [])
        ];

        const resHtml = resLinks.length
          ? `<div class="inline-links" style="margin-bottom:16px;">${resLinks
              .map(
                (r) =>
                  `<a href="${escapeHtml(r.url)}" ${r.external ? 'target="_blank" rel="noopener"' : ''} class="text-link">${escapeHtml(r.label)} ${r.external ? '↗' : '→'}</a>`
              )
              .join('')}</div>`
          : '';

        const compHtml = ep.keyComparison
          ? `
            <div class="comparison-scroll">
              <table class="comparison-table">
                <thead><tr>${ep.keyComparison.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
                <tbody>${ep.keyComparison.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>
              </table>
            </div>
          `
          : '';

        detailEl.innerHTML = `
          <h3 id="video-modal-title" class="video-title" style="font-size:1.22rem;">${escapeHtml(ep.title)}</h3>
          <p class="video-summary">${escapeHtml(ep.summary)}</p>
          <ul class="plain-list">${(ep.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>
          ${resHtml}
          ${compHtml}
          <div class="yt-funnel-line" style="border-bottom:0;padding-bottom:0;">
            <span style="font-size:0.84rem;color:var(--ink-secondary);">前往 YouTube 觀看完整討論、留言發問或訂閱新片通知</span>
            <div class="inline-links">
              <a class="btn btn-primary btn-sm" href="https://www.youtube.com/watch?v=${encodeURIComponent(ep.youtubeId)}" target="_blank" rel="noopener">前往 YouTube 原片 ↗</a>
              <a class="text-link" href="${escapeHtml(series.subscribeUrl || 'https://www.youtube.com/@AI.FreeTeam?sub_confirmation=1')}" target="_blank" rel="noopener">訂閱 @AI.FreeTeam ↗</a>
            </div>
          </div>
        `;
      }

      renderModalChapters(ep);
      modalEl.classList.add('open');
      modalEl.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      mountModalPlayer(ep.youtubeId, 0, autoplay);
    }

    function closeVideoModal() {
      if (!modalEl) return;
      modalEl.classList.remove('open');
      modalEl.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      destroyYT();
      state.activeEpisode = null;
    }

    document.getElementById('close-video-modal')?.addEventListener('click', closeVideoModal);
    modalEl?.addEventListener('click', (e) => {
      if (e.target === modalEl) closeVideoModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalEl?.classList.contains('open')) closeVideoModal();
    });

    document.getElementById('video-search')?.addEventListener('input', (e) => {
      state.search = e.target.value;
      state.visibleLimit = 9;
      renderGallery();
    });

    document.getElementById('video-sort')?.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderGallery();
    });

    document.getElementById('video-load-more')?.addEventListener('click', () => {
      state.visibleLimit += 9;
      renderGallery();
    });

    renderTrackTabs();
    renderGallery();

    if (urlEp && episodes.some((e) => e.id === urlEp)) {
      openVideoModal(urlEp, false);
    }
  }

  // =========================================================================
  // PAGE 3: LEARNING RESOURCES — GitHub Open Source + Skill Hub (opensource.html)
  // =========================================================================
  async function initSkillHubSection() {
    const tplData = await fetchJson('./data/templates.json');
    const templates = tplData.templates || [];
    let category = 'all';
    let search = '';

    function render() {
      const grid = document.getElementById('templates-grid');
      if (!grid) return;
      const kw = search.trim().toLowerCase();
      const filtered = templates.filter((t) => {
        const catOk = category === 'all' || t.category === category;
        const kwOk =
          !kw ||
          t.title.toLowerCase().includes(kw) ||
          t.description.toLowerCase().includes(kw) ||
          t.content.toLowerCase().includes(kw) ||
          t.episode.toLowerCase().includes(kw);
        return catOk && kwOk;
      });

      if (!filtered.length) {
        grid.innerHTML = `<p style="color:var(--ink-muted);grid-column:1/-1;">找不到符合條件的 Skill 模組。</p>`;
        return;
      }

      grid.innerHTML = filtered
        .map(
          (tpl) => `
          <article class="skill-entry">
            <div class="video-meta-line" style="margin-bottom:0;">
              <span class="tag-accent">${escapeHtml(tpl.episode)}</span>
              <span>·</span>
              <span>${escapeHtml(tpl.categoryLabel)}</span>
              <span>·</span>
              <span>${escapeHtml(tpl.fileName)}</span>
            </div>
            <h3>${escapeHtml(tpl.title)}</h3>
            <p>${escapeHtml(tpl.description)}</p>
            <div class="code-console">
              <div class="code-console-bar">
                <span>${escapeHtml(tpl.fileName)}</span>
                <span>${escapeHtml(tpl.subtitle.split('·')[0].trim())}</span>
              </div>
              <pre>${escapeHtml(tpl.content)}</pre>
            </div>
            <div class="entry-actions">
              <button type="button" class="btn btn-primary btn-sm js-copy-tpl" data-tpl-id="${escapeHtml(tpl.id)}">複製內容</button>
              <button type="button" class="btn btn-secondary btn-sm js-download-tpl" data-tpl-id="${escapeHtml(tpl.id)}">下載 ${escapeHtml(tpl.fileName)}</button>
              <a class="text-link" href="./lessons.html?ep=${encodeURIComponent(tpl.episodeId || tpl.episode.toLowerCase())}">對應教學 →</a>
            </div>
          </article>
        `
        )
        .join('');

      grid.querySelectorAll('.js-copy-tpl').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const tpl = templates.find((t) => t.id === btn.dataset.tplId);
          if (!tpl) return;
          await navigator.clipboard.writeText(tpl.content);
          const prev = btn.textContent;
          btn.textContent = '已複製';
          setTimeout(() => (btn.textContent = prev), 1400);
          Layout.showToast(`已複製 ${tpl.fileName}`);
        });
      });

      grid.querySelectorAll('.js-download-tpl').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tpl = templates.find((t) => t.id === btn.dataset.tplId);
          if (!tpl) return;
          downloadTextFile(tpl.fileName || `${tpl.id}.md`, tpl.content);
          Layout.showToast(`已下載 ${tpl.fileName}`);
        });
      });
    }

    document.querySelectorAll('.js-tpl-cat').forEach((btn) => {
      btn.addEventListener('click', () => {
        category = btn.dataset.cat;
        document.querySelectorAll('.js-tpl-cat').forEach((b) => b.classList.toggle('active', b === btn));
        render();
      });
    });

    document.getElementById('tpl-search')?.addEventListener('input', (e) => {
      search = e.target.value;
      render();
    });

    render();
  }

  async function initOpenSourcePage() {
    const osData = await fetchJson('./data/opensource.json');
    const statsEl = document.getElementById('opensource-stats');
    const gridEl = document.getElementById('repos-grid');

    if (statsEl && osData.stats) {
      const s = osData.stats;
      statsEl.innerHTML = `
        <div class="metric-item"><strong>${escapeHtml(s.years)}</strong><span>深耕 AI 領域年資（2016 起）</span></div>
        <div class="metric-item"><strong class="color-ai">${escapeHtml(s.repos)}</strong><span>GitHub 公開開源專案</span></div>
        <div class="metric-item"><strong class="color-free">${escapeHtml(s.learners)}</strong><span>社團與社群學習者</span></div>
        <div class="metric-item"><strong>${escapeHtml(s.videos || '15+')}</strong><span>YouTube 開源實戰影音</span></div>
      `;
    }

    if (gridEl && osData.repositories) {
      gridEl.innerHTML = osData.repositories
        .map(
          (repo) => `
          <a class="repo-row" href="${escapeHtml(repo.url)}" target="_blank" rel="noopener">
            <div class="repo-row-top">
              <span>${escapeHtml(repo.category)} · ${escapeHtml(repo.language)}</span>
              <span>★ ${escapeHtml(repo.stars)} ↗</span>
            </div>
            <h3>${escapeHtml(repo.title.replace(/^⭐\s*/, ''))}</h3>
            <div class="mono" style="font-size:0.75rem;color:var(--ai-blue-ink);">${escapeHtml(repo.name)}</div>
            <p>${escapeHtml(repo.description)}</p>
          </a>
        `
        )
        .join('');
    }

    await initSkillHubSection();
  }

  // =========================================================================
  // PAGE 4: AI INDUSTRY REFERENCE RESOURCES (sources.html)
  // =========================================================================
  async function initSourcesPage() {
    const resData = await fetchJson('./data/sources.json');
    const items = resData.resources || [];
    let category = 'all';
    let search = '';

    function render() {
      const container = document.getElementById('sources-grid');
      if (!container) return;
      const kw = search.trim().toLowerCase();
      const filtered = items.filter((item) => {
        const catOk = category === 'all' || item.category === category;
        const kwOk =
          !kw ||
          item.title.toLowerCase().includes(kw) ||
          item.description.toLowerCase().includes(kw) ||
          item.organization.toLowerCase().includes(kw) ||
          item.tag.toLowerCase().includes(kw);
        return catOk && kwOk;
      });

      if (!filtered.length) {
        container.innerHTML = `<p style="padding:24px 0;color:var(--ink-muted);">找不到符合條件的參考資源。</p>`;
        return;
      }

      container.innerHTML = filtered
        .map(
          (item) => `
          <article class="source-row">
            <div class="source-meta-col">
              <strong>${escapeHtml(item.categoryLabel)}</strong>
              <span>${escapeHtml(item.tag)}</span>
            </div>
            <div>
              <div style="font-size:0.8rem;color:var(--ink-muted);margin-bottom:4px;">${escapeHtml(item.organization)}</div>
              <h3>${escapeHtml(item.title)}</h3>
              <p>${escapeHtml(item.description)}</p>
            </div>
            <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener" class="text-link">前往資源 ↗</a>
          </article>
        `
        )
        .join('');
    }

    document.querySelectorAll('.js-res-cat').forEach((btn) => {
      btn.addEventListener('click', () => {
        category = btn.dataset.cat;
        document.querySelectorAll('.js-res-cat').forEach((b) => b.classList.toggle('active', b === btn));
        render();
      });
    });

    document.getElementById('res-search')?.addEventListener('input', (e) => {
      search = e.target.value;
      render();
    });

    render();
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  document.addEventListener('DOMContentLoaded', async () => {
    const page = document.body.dataset.page || 'home';
    Layout.init(page);

    try {
      if (page === 'home') await initHomePage();
      else if (page === 'lessons') await initLessonsPage();
      else if (page === 'opensource') await initOpenSourcePage();
      else if (page === 'sources') await initSourcesPage();
    } catch (err) {
      console.error('Page init error:', err);
    }
  });
})();
