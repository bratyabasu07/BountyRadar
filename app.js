/* ═══════════════════════════════════════════
   BOUNTYRADAR — App Logic
   Filtering, search, sorting, animations,
   scope filtering, Google dork tool
   ═══════════════════════════════════════════ */

(function() {
  'use strict';

  // ─── State ───
  let currentFilters = {
    search: '',
    reward: 'all',
    competition: 'all',
    category: 'all',
    scopeType: 'all'
  };
  let currentSort = 'competition-asc';
  let filteredPrograms = [...PROGRAMS];
  let selectedDorkDomain = null;

  // ─── DOM Elements ───
  const searchInput = document.getElementById('searchInput');
  const programsGrid = document.getElementById('programsGrid');
  const noResults = document.getElementById('noResults');
  const resultCount = document.getElementById('resultCount');
  const clearFilters = document.getElementById('clearFilters');
  const categoryFilter = document.getElementById('categoryFilter');
  const sortFilter = document.getElementById('sortFilter');
  const rewardFilter = document.getElementById('rewardFilter');
  const compFilter = document.getElementById('compFilter');
  const scopeFilter = document.getElementById('scopeFilter');

  // Dork modal elements
  const dorkOverlay = document.getElementById('dorkOverlay');
  const dorkModal = document.getElementById('dorkModal');
  const dorkClose = document.getElementById('dorkClose');
  const dorkTargetName = document.getElementById('dorkTargetName');
  const dorkDomainList = document.getElementById('dorkDomainList');
  const dorkGrid = document.getElementById('dorkGrid');

  // ─── Init ───
  function init() {
    populateCategories();
    computeStats();
    setupEventListeners();
    applyFilters();
    animateCounters();
    updateProgramCount();
  }

  // ─── Populate category dropdown ───
  function populateCategories() {
    const categories = [...new Set(PROGRAMS.map(p => p.category))].sort();
    categories.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      categoryFilter.appendChild(opt);
    });
  }

  // ─── Compute stats ───
  function computeStats() {
    const paid = PROGRAMS.filter(p => p.paysMoney).length;
    const swag = PROGRAMS.filter(p => p.hasSwag).length;
    const hof = PROGRAMS.filter(p => p.hasHallOfFame).length;
    const low = PROGRAMS.filter(p => p.competitionLevel === 'low').length;

    document.getElementById('statPaid').setAttribute('data-target', paid);
    document.getElementById('statSwag').setAttribute('data-target', swag);
    document.getElementById('statHoF').setAttribute('data-target', hof);
    document.getElementById('statLow').setAttribute('data-target', low);
  }

  // ─── Animate counters ───
  function animateCounters() {
    document.querySelectorAll('.stat-value').forEach(el => {
      const target = parseInt(el.getAttribute('data-target'));
      const duration = 1200;
      const startTime = performance.now();

      function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        el.textContent = Math.round(target * eased);
        if (progress < 1) requestAnimationFrame(update);
      }

      requestAnimationFrame(update);
    });
  }

  // ─── Update header program count ───
  function updateProgramCount() {
    document.getElementById('programCount').textContent = PROGRAMS.length;
  }

  // ─── Event Listeners ───
  function setupEventListeners() {
    // Search with debounce
    let searchTimeout;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        currentFilters.search = searchInput.value.toLowerCase().trim();
        applyFilters();
      }, 200);
    });

    // Reward filter toggles
    setupToggleGroup(rewardFilter, 'reward');

    // Competition filter toggles
    setupToggleGroup(compFilter, 'competition');

    // Scope type filter toggles
    setupToggleGroup(scopeFilter, 'scopeType');

    // Category select
    categoryFilter.addEventListener('change', () => {
      currentFilters.category = categoryFilter.value;
      applyFilters();
    });

    // Sort select
    sortFilter.addEventListener('change', () => {
      currentSort = sortFilter.value;
      applyFilters();
    });

    // Clear filters
    clearFilters.addEventListener('click', resetFilters);

    // Dork modal close
    dorkClose.addEventListener('click', closeDorkModal);
    dorkOverlay.addEventListener('click', closeDorkModal);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDorkModal();
    });
  }

  // ─── Setup toggle group helper ───
  function setupToggleGroup(container, filterKey) {
    container.querySelectorAll('.toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilters[filterKey] = btn.dataset.value;
        applyFilters();
      });
    });
  }

  // ─── Reset filters ───
  function resetFilters() {
    currentFilters = { search: '', reward: 'all', competition: 'all', category: 'all', scopeType: 'all' };
    searchInput.value = '';
    categoryFilter.value = 'all';
    sortFilter.value = 'competition-asc';
    currentSort = 'competition-asc';

    [rewardFilter, compFilter, scopeFilter].forEach(group => {
      group.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      group.querySelector('[data-value="all"]').classList.add('active');
    });

    applyFilters();
  }

  // ─── Apply filters ───
  function applyFilters() {
    filteredPrograms = PROGRAMS.filter(p => {
      // Search filter
      if (currentFilters.search) {
        const q = currentFilters.search;
        const searchable = [
          p.name, p.description, p.scope, p.category,
          ...p.tags, ...(p.domains || [])
        ].join(' ').toLowerCase();
        if (!searchable.includes(q)) return false;
      }

      // Reward filter
      if (currentFilters.reward !== 'all') {
        if (currentFilters.reward === 'paid' && !p.paysMoney) return false;
        if (currentFilters.reward === 'swag' && !p.hasSwag) return false;
        if (currentFilters.reward === 'hof' && !p.hasHallOfFame) return false;
      }

      // Competition filter
      if (currentFilters.competition !== 'all') {
        if (p.competitionLevel !== currentFilters.competition) return false;
      }

      // Category filter
      if (currentFilters.category !== 'all') {
        if (p.category !== currentFilters.category) return false;
      }

      // Scope type filter
      if (currentFilters.scopeType !== 'all') {
        if (!p.scopeType || !p.scopeType.includes(currentFilters.scopeType)) return false;
      }

      return true;
    });

    sortPrograms();
    renderCards();
    updateResultCount();
    updateClearButton();
  }

  // ─── Sort ───
  function sortPrograms() {
    const compOrder = { low: 0, medium: 1, high: 2 };

    filteredPrograms.sort((a, b) => {
      switch (currentSort) {
        case 'competition-asc':
          return compOrder[a.competitionLevel] - compOrder[b.competitionLevel];
        case 'bounty-desc':
          return b.maxBountyNum - a.maxBountyNum;
        case 'bounty-asc':
          return a.maxBountyNum - b.maxBountyNum;
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        default:
          return 0;
      }
    });
  }

  // ─── Render Cards ───
  function renderCards() {
    if (filteredPrograms.length === 0) {
      programsGrid.style.display = 'none';
      noResults.style.display = 'block';
      return;
    }

    programsGrid.style.display = 'grid';
    noResults.style.display = 'none';

    const scopeTypeLabels = {
      'web-app': '🌐 Web', 'api': '📡 API', 'mobile': '📱 Mobile',
      'wildcard': '🔥 Wildcard', 'desktop': '💻 Desktop'
    };

    programsGrid.innerHTML = filteredPrograms.map((p, i) => {
      const faviconUrl = getFaviconUrl(p.url);
      const bountyClass = p.paysMoney ? 'bounty-paid' : 'bounty-free';
      const bountyLabel = p.paysMoney ? p.maxBounty : (p.hasHallOfFame ? 'HoF' : 'VDP');

      let badges = '';
      if (p.paysMoney) badges += '<span class="badge badge-money">💰 Pays</span>';
      if (p.hasSwag) badges += '<span class="badge badge-swag">🎁 Swag</span>';
      if (p.hasHallOfFame) badges += '<span class="badge badge-hof">🏆 HoF</span>';

      // Scope type badges
      const scopeBadges = (p.scopeType || []).map(st =>
        `<span class="scope-badge scope-badge-${st}">${scopeTypeLabels[st] || st}</span>`
      ).join('');

      const tags = p.tags.slice(0, 4).map(t => `<span class="tag">${t}</span>`).join('');

      // Dork button (only if domains exist)
      const dorkBtn = (p.domains && p.domains.length > 0)
        ? `<button class="card-dork-btn" onclick="event.stopPropagation(); window.BountyRadar.openDork('${escapeHtml(p.name)}')">🔍 Dork It</button>`
        : '';

      return `
        <div class="program-card" onclick="window.open('${p.url}', '_blank')" style="animation-delay: ${i * 0.04}s">
          <div class="card-header">
            <div class="card-title-group">
              <div class="card-name">
                <img src="${faviconUrl}" alt="" loading="lazy" onerror="this.style.display='none'">
                ${escapeHtml(p.name)}
              </div>
              <div class="card-category">${escapeHtml(p.category)}</div>
            </div>
            <div class="card-bounty ${bountyClass}">${bountyLabel}</div>
          </div>
          <div class="scope-badges">${scopeBadges}</div>
          <div class="card-description">${escapeHtml(p.description)}</div>
          <div class="card-scope"><strong>Scope:</strong> ${escapeHtml(p.scope)}</div>
          <div class="card-badges">${badges}</div>
          <div class="card-footer">
            <div class="comp-indicator comp-${p.competitionLevel}">
              <span class="comp-dot"></span>
              ${p.competitionLevel.charAt(0).toUpperCase() + p.competitionLevel.slice(1)} Comp
            </div>
            <div class="card-tags">${tags}</div>
            ${dorkBtn}
            <div class="card-visit">Visit →</div>
          </div>
        </div>
      `;
    }).join('');
  }

  // ═══════════════════════════════════════════
  //  GOOGLE DORK TOOL
  // ═══════════════════════════════════════════

  function openDorkModal(programName) {
    const program = PROGRAMS.find(p => p.name === programName);
    if (!program || !program.domains || program.domains.length === 0) return;

    // Set target name
    dorkTargetName.textContent = program.name;

    // Render domain chips
    selectedDorkDomain = program.domains[0];
    dorkDomainList.innerHTML = program.domains.map((d, i) =>
      `<span class="dork-domain-chip ${i === 0 ? 'active' : ''}" onclick="window.BountyRadar.selectDomain('${d}', this)">${d}</span>`
    ).join('');

    // Render dork cards
    renderDorkCards(selectedDorkDomain);

    // Show modal
    dorkOverlay.classList.add('active');
    dorkModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function selectDomain(domain, chipEl) {
    selectedDorkDomain = domain;
    // Update active chip
    dorkDomainList.querySelectorAll('.dork-domain-chip').forEach(c => c.classList.remove('active'));
    chipEl.classList.add('active');
    // Re-render dork cards
    renderDorkCards(domain);
  }

  function renderDorkCards(domain) {
    dorkGrid.innerHTML = DORK_TEMPLATES.map((tmpl, i) => {
      const query = tmpl.dork(domain);
      const encodedQuery = encodeURIComponent(query);
      return `
        <div class="dork-card">
          <div class="dork-card-header">
            <span class="dork-card-icon">${tmpl.icon}</span>
            ${tmpl.name}
          </div>
          <div class="dork-card-desc">${tmpl.desc}</div>
          <div class="dork-card-query">${escapeHtml(query)}</div>
          <div class="dork-card-actions">
            <button class="dork-action-btn dork-search-btn" onclick="window.open('https://www.google.com/search?q=${encodedQuery}', '_blank')">
              🔍 Search Google
            </button>
            <button class="dork-action-btn dork-copy-btn" onclick="window.BountyRadar.copyDork('${escapeAttr(query)}', this)">
              📋 Copy
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  function copyDork(query, btnEl) {
    navigator.clipboard.writeText(query).then(() => {
      const orig = btnEl.textContent;
      btnEl.textContent = '✅ Copied!';
      setTimeout(() => { btnEl.textContent = orig; }, 1500);
    }).catch(() => {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = query;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      const orig = btnEl.textContent;
      btnEl.textContent = '✅ Copied!';
      setTimeout(() => { btnEl.textContent = orig; }, 1500);
    });
  }

  function closeDorkModal() {
    dorkOverlay.classList.remove('active');
    dorkModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  // ─── Helpers ───
  function getFaviconUrl(url) {
    try {
      const domain = new URL(url).hostname;
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
    } catch {
      return '';
    }
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function escapeAttr(text) {
    return text.replace(/'/g, "\\'").replace(/"/g, '&quot;');
  }

  function updateResultCount() {
    const count = filteredPrograms.length;
    resultCount.textContent = `${count} program${count !== 1 ? 's' : ''} found`;
  }

  function updateClearButton() {
    const isFiltered = currentFilters.search ||
      currentFilters.reward !== 'all' ||
      currentFilters.competition !== 'all' ||
      currentFilters.category !== 'all' ||
      currentFilters.scopeType !== 'all';
    clearFilters.style.display = isFiltered ? 'block' : 'none';
  }

  // ═══════════════════════════════════════════
  //  DISCOVER NEW PROGRAMS — DORK DATABASE
  // ═══════════════════════════════════════════

  const DISCOVER_DORKS = {
    rewards: [
      'inurl:/bug bounty',
      'inurl:security "reward"',
      'inurl:/responsible-disclosure reward',
      'inurl:/responsible-disclosure bounty',
      '"responsible disclosure" bounty',
      '"responsible disclosure" reward',
      '"responsible disclosure" "$50"',
      '"responsible disclosure" "$100"',
      'inurl:/responsible-disclosure "$"',
      'inurl:/responsible-disclosure "white hat"',
      '"white hat program"',
      '"vulnerability reporting" reward',
      '"security researchers" bounty reward',
      '"bug bounty" "safe harbor" reward',
      '"coordinated disclosure" reward'
    ],
    disclosure: [
      'inurl:/security',
      'inurl:security.txt',
      'inurl:/responsible disclosure',
      'intext responsible disclosure',
      '"vulnerability reporting"',
      '"coordinated disclosure"',
      '"security researchers welcome"',
      '"reported by" "responsible disclosure"',
      '"security researchers"',
      'inurl:/security.txt "Contact"',
      '"if you find a vulnerability" report',
      '"responsible vulnerability disclosure"',
      'inurl:/.well-known/security.txt',
      '"report a vulnerability" -site:hackerone.com -site:bugcrowd.com',
      '"vulnerability disclosure policy" -site:hackerone.com'
    ],
    swag: [
      'inurl:/responsible-disclosure swag',
      '"responsible disclosure" swag',
      '"responsible disclosure" hoodie',
      'inurl:"responsible disclosure" hoodie',
      'responsible disclosure swag r=h:com',
      '"responsible disclosure" "hall of fame"',
      'inurl:/responsible-disclosure "hall of fame"',
      '"hall of fame" "security researchers"',
      '"security hall of fame"',
      '"bug bounty" "swag" "t-shirt"',
      '"responsible disclosure" "thank you" "researchers"',
      '"acknowledged" "security researcher" "hall of fame"',
      '"wall of fame" security vulnerability',
      '"security acknowledgements" reported',
      '"hall of fame" "vulnerability" site:.com'
    ],
    regional: [
      'responsible disclosure europe',
      'site:eu responsible disclosure',
      'site:.nl responsible disclosure',
      'site responsible disclosure',
      'responsible disclosure:sites',
      'responsible disclosure r=h:nl',
      'responsible disclosure bounty r=h:nl',
      'insite:"responsible disclosure" -inurl:nl',
      'site:.de "responsible disclosure" reward',
      'site:.fr "responsible disclosure"',
      'site:.in "bug bounty" OR "responsible disclosure"',
      'site:.jp "vulnerability" "report"',
      'site:.au "responsible disclosure"',
      'site:.br "responsible disclosure" OR "bug bounty"',
      'site:.gov "vulnerability disclosure"'
    ],
    advanced: [
      '"submit a vulnerability" -site:hackerone.com -site:bugcrowd.com',
      'inurl:"/security/report" -github',
      '"powered by" "bug bounty" -hackerone -bugcrowd -intigriti',
      '"security@" "responsible disclosure" filetype:txt',
      'intitle:"security" "report vulnerability" -platform',
      '"bounty" "scope" "eligibility" -hackerone -bugcrowd',
      '"we appreciate" "security researchers" "responsible"',
      '"report" "vulnerability" "security team" inurl:security',
      'inurl:/.well-known/ "security" "contact"',
      '"safe harbor" "good faith" "security research"',
      '"VDP" "vulnerability" "responsible" -hackerone',
      'inurl:security "out of scope" "in scope"',
      '"security.txt" "Hiring" "Policy" contact',
      '"Acknowledgments" "reported" "vulnerability" "20"',
      '"thank you" "finding" "vulnerability" "security"'
    ]
  };

  let currentDiscoverTab = 'rewards';

  function initDiscover() {
    const discoverGrid = document.getElementById('discoverGrid');
    const tabs = document.querySelectorAll('.discover-tab');

    // Tab switching
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentDiscoverTab = tab.dataset.tab;
        renderDiscoverDorks();
      });
    });

    // Initial render
    renderDiscoverDorks();
  }

  function renderDiscoverDorks() {
    const discoverGrid = document.getElementById('discoverGrid');
    const dorks = DISCOVER_DORKS[currentDiscoverTab] || [];

    discoverGrid.innerHTML = dorks.map(dork => {
      const encodedDork = encodeURIComponent(dork);
      const googleUrl = `https://www.google.com/search?q=${encodedDork}`;
      return `
        <div class="discover-dork">
          <div class="discover-dork-query">${escapeHtml(dork)}</div>
          <div class="discover-dork-actions">
            <a class="discover-dork-go" href="${googleUrl}" target="_blank" rel="noopener" onclick="event.stopPropagation()">
              🔍 Search
            </a>
            <button class="discover-dork-copy" onclick="event.stopPropagation(); window.BountyRadar.copyDork('${escapeAttr(dork)}', this)">
              📋
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  // ─── Expose to global for onclick handlers ───
  window.BountyRadar = {
    openDork: openDorkModal,
    selectDomain: selectDomain,
    copyDork: copyDork
  };

  // ─── Run ───
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { init(); initDiscover(); });
  } else {
    init();
    initDiscover();
  }

})();
