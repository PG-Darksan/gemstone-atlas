/* ==========================================================================
   GEMSTONE ATLAS — Main Interactive Application
   - 宝石図鑑フィルタ・検索・ソート・詳細モーダル・URL共有
   - 時価相場ランキングボード（対数価格バー + 品質グレード切替）
   - カラット時価シミュレーター（大粒プレミアム非線形カーブ反映）
   - リアルタイム円/ドル切替・お気に入り保存・最大3種スペック比較
   ========================================================================== */

(function () {
  "use strict";

  const GEMS = window.GEMSTONES || [];
  const CATEGORIES = window.GEMSTONE_CATEGORIES || [];
  const COLORS = window.GEMSTONE_COLORS || [];
  const BIRTHSTONES = window.BIRTHSTONE_GUIDE || [];

  const BOOKMARK_STORAGE_KEY = "gemstone_atlas_bookmarks_v1";
  const CURRENCY_STORAGE_KEY = "gemstone_atlas_currency_v1";

  const state = {
    currency: "JPY",
    usdJpy: 160.7,
    fxLive: false,
    category: "all",
    birthMonth: "all",
    colorFamily: "all",
    search: "",
    sort: "featured",
    bookmarksOnly: false,
    bookmarks: loadBookmarks(),
    compareIds: [],
    marketTier: "fine", // standard | fine | top
    simGemId: "ruby",
    simCarat: 1.0,
    simTier: "fine",
    simOriginMod: "standard", // standard | unheated | prestige
    activeModalGemId: null
  };

  /* ------------------------------------------------------------------------
     Storage & Helpers
     ------------------------------------------------------------------------ */
  function loadBookmarks() {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(BOOKMARK_STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveBookmarks() {
    try {
      window.localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(state.bookmarks));
    } catch (_) {}
  }

  function loadCurrencyPref() {
    try {
      const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved === "JPY" || saved === "USD") state.currency = saved;
    } catch (_) {}
  }

  function saveCurrencyPref() {
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, state.currency);
    } catch (_) {}
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getGemById(id) {
    return GEMS.find((g) => g.id === id) || null;
  }

  /* ------------------------------------------------------------------------
     Currency & Price Formatting
     ------------------------------------------------------------------------ */
  function formatJpySingle(jpy) {
    if (jpy >= 100000000) {
      const oku = jpy / 100000000;
      return `${oku >= 10 ? oku.toFixed(1) : oku.toFixed(2)}億円`;
    }
    if (jpy >= 10000) {
      const man = jpy / 10000;
      if (man >= 100) return `${Math.round(man).toLocaleString("ja-JP")}万円`;
      if (man >= 10) return `${man.toFixed(1).replace(/\.0$/, "")}万円`;
      return `${man.toFixed(1)}万円`;
    }
    const rounded = Math.max(100, Math.round(jpy / 100) * 100);
    return `¥${rounded.toLocaleString("ja-JP")}`;
  }

  function formatUsdSingle(usd) {
    if (usd >= 1000000) {
      return `$${(usd / 1000000).toFixed(2).replace(/\.00$/, "")}M`;
    }
    if (usd >= 10000) {
      return `$${Math.round(usd).toLocaleString("en-US")}`;
    }
    return `$${Math.round(usd).toLocaleString("en-US")}`;
  }

  function formatPriceRange(usdRange, forceCurrency) {
    const cur = forceCurrency || state.currency;
    const [minUsd, maxUsd] = usdRange;
    if (cur === "USD") {
      return `${formatUsdSingle(minUsd)} 〜 ${formatUsdSingle(maxUsd)}`;
    }
    const minJpy = minUsd * state.usdJpy;
    const maxJpy = maxUsd * state.usdJpy;
    return `${formatJpySingle(minJpy)} 〜 ${formatJpySingle(maxJpy)}`;
  }

  function formatSingleAmount(usdVal, forceCurrency) {
    const cur = forceCurrency || state.currency;
    if (cur === "USD") return formatUsdSingle(usdVal);
    return formatJpySingle(usdVal * state.usdJpy);
  }

  function formatMohs(gem) {
    return gem.mohsMin === gem.mohsMax ? `${gem.mohsMin}` : `${gem.mohsMin}–${gem.mohsMax}`;
  }

  function formatBirthMonths(months) {
    if (!months || months.length === 0) return "—";
    return months.map((m) => `${m}月`).join("・");
  }

  function renderRarityDots(score) {
    let html = '<span class="rarity-dots" aria-label="希少度 ' + score + ' / 5">';
    for (let i = 1; i <= 5; i++) {
      html += `<span class="rarity-dot${i <= score ? " is-filled" : ""}"></span>`;
    }
    html += "</span>";
    return html;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => {
      el.classList.remove("is-visible");
    }, 2400);
  }

  /* ------------------------------------------------------------------------
     Filtering & Sorting Logic
     ------------------------------------------------------------------------ */
  function getFilteredGems() {
    const q = state.search.trim().toLowerCase();
    const list = GEMS.filter((gem) => {
      if (state.category !== "all" && gem.category !== state.category) return false;
      if (state.colorFamily !== "all" && gem.colorFamily !== state.colorFamily) return false;
      if (state.birthMonth !== "all") {
        const m = Number(state.birthMonth);
        if (!gem.birthMonths || !gem.birthMonths.includes(m)) return false;
      }
      if (state.bookmarksOnly && !state.bookmarks.includes(gem.id)) return false;
      if (q) {
        const haystack = [
          gem.nameJa,
          gem.nameEn,
          gem.rubyKana,
          gem.mineralSpecies,
          gem.categoryLabel,
          gem.gemLanguage,
          gem.summary,
          (gem.origins || []).join(" ")
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = list.slice();
    if (state.sort === "price-desc") {
      sorted.sort((a, b) => b.priceUsd.fine[1] - a.priceUsd.fine[1]);
    } else if (state.sort === "price-asc") {
      sorted.sort((a, b) => a.priceUsd.fine[0] - b.priceUsd.fine[0]);
    } else if (state.sort === "top-desc") {
      sorted.sort((a, b) => b.priceUsd.top[1] - a.priceUsd.top[1]);
    } else if (state.sort === "rarity-desc") {
      sorted.sort((a, b) => b.rarityScore - a.rarityScore || b.priceUsd.top[1] - a.priceUsd.top[1]);
    } else if (state.sort === "mohs-desc") {
      sorted.sort((a, b) => b.mohsMax - a.mohsMax || b.priceUsd.fine[1] - a.priceUsd.fine[1]);
    } else if (state.sort === "birth-asc") {
      sorted.sort((a, b) => {
        const am = a.birthMonths && a.birthMonths.length ? a.birthMonths[0] : 99;
        const bm = b.birthMonths && b.birthMonths.length ? b.birthMonths[0] : 99;
        return am - bm;
      });
    }
    return sorted;
  }

  /* ------------------------------------------------------------------------
     Render Category Tabs & Encyclopedia Cards
     ------------------------------------------------------------------------ */
  function renderCategoryTabs() {
    const wrap = document.getElementById("category-tabs");
    if (!wrap) return;
    wrap.innerHTML = CATEGORIES.map((cat) => {
      const count = cat.id === "all" ? GEMS.length : GEMS.filter((g) => g.category === cat.id).length;
      const active = state.category === cat.id ? " is-active" : "";
      return `
        <button
          type="button"
          class="cat-tab${active}"
          id="cat-tab-${cat.id}"
          data-category="${cat.id}"
          aria-pressed="${state.category === cat.id}"
        >
          <span>${escapeHtml(cat.shortLabel)}</span>
          <span class="cat-tab-count">${count}</span>
        </button>
      `;
    }).join("");
  }

  function renderGemGrid() {
    const grid = document.getElementById("gem-grid");
    const countEl = document.getElementById("result-count");
    if (!grid) return;

    const filtered = getFilteredGems();
    if (countEl) {
      countEl.innerHTML = `全 <strong>${GEMS.length}</strong> 種中 <strong>${filtered.length}</strong> 種を表示`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <p style="margin:0 0 12px;font-weight:600;">条件に一致する宝石が見つかりませんでした。</p>
          <button type="button" class="btn btn-secondary btn-sm" id="reset-filters-inline">絞り込み条件をリセット</button>
        </div>
      `;
      const btn = document.getElementById("reset-filters-inline");
      if (btn) btn.addEventListener("click", resetFilters);
      return;
    }

    grid.innerHTML = filtered
      .map((gem) => {
        const isSaved = state.bookmarks.includes(gem.id);
        const isCompared = state.compareIds.includes(gem.id);
        const catClass = `cat-${gem.category}`;
        const birthText = gem.birthMonths && gem.birthMonths.length ? `${formatBirthMonths(gem.birthMonths)}誕生石` : "希少・コレクターズ";
        const trendClass = gem.trendDirection === "up" ? "" : " is-steady";

        return `
          <article class="gem-card" data-gem-id="${gem.id}">
            <div class="gem-card-stage" data-action="open-modal" data-gem-id="${gem.id}" role="button" tabindex="0" aria-label="${escapeHtml(gem.nameJa)}の詳細解説を開く">
              <div class="gem-svg-wrap">${window.renderGemSvg(gem, 74)}</div>
              <div class="gem-card-head">
                <div class="gem-meta-tags">
                  <span class="gem-cat-tag ${catClass}">${escapeHtml(gem.categoryLabel)}</span>
                  <span class="gem-birth-tag">${escapeHtml(birthText)}</span>
                </div>
                <h3 class="gem-name-ja">${escapeHtml(gem.nameJa)}</h3>
                <p class="gem-name-en">${escapeHtml(gem.nameEn)}</p>
              </div>
            </div>

            <div class="gem-card-body">
              <p class="gem-summary">${escapeHtml(gem.summary)}</p>

              <div class="gem-price-box">
                <div class="gem-price-head">
                  <span class="gem-price-label">${gem.id === "pearl" ? "高品質 時価（1珠目安）" : "高品質 時価（1ct目安）"}</span>
                  <span class="gem-trend-badge${trendClass}">5年 ${escapeHtml(gem.trend5y)}</span>
                </div>
                <div class="gem-price-main tabular">${escapeHtml(formatPriceRange(gem.priceUsd.fine))}</div>
                <div class="gem-price-top tabular">トップ級: ${escapeHtml(formatPriceRange(gem.priceUsd.top))}</div>
              </div>

              <div class="gem-specs-mini">
                <div class="spec-mini-item">
                  <span class="spec-mini-k">モース硬度</span>
                  <span class="spec-mini-v tabular">${escapeHtml(formatMohs(gem))}</span>
                </div>
                <div class="spec-mini-item">
                  <span class="spec-mini-k">主要産地</span>
                  <span class="spec-mini-v">${escapeHtml(gem.origins[0])}</span>
                </div>
                <div class="spec-mini-item">
                  <span class="spec-mini-k">希少度</span>
                  ${renderRarityDots(gem.rarityScore)}
                </div>
              </div>

              <div class="gem-card-footer">
                <div class="card-icon-actions">
                  <button
                    type="button"
                    class="icon-btn${isCompared ? " is-active" : ""}"
                    data-action="toggle-compare"
                    data-gem-id="${gem.id}"
                    aria-pressed="${isCompared}"
                  >
                    ${isCompared ? "✓ 比較中" : "＋ 比較"}
                  </button>
                  <button
                    type="button"
                    class="icon-btn${isSaved ? " is-active" : ""}"
                    data-action="toggle-bookmark"
                    data-gem-id="${gem.id}"
                    aria-pressed="${isSaved}"
                  >
                    ${isSaved ? "★ 保存済" : "☆ 保存"}
                  </button>
                </div>
                <button
                  type="button"
                  class="btn btn-secondary btn-xs"
                  data-action="open-modal"
                  data-gem-id="${gem.id}"
                >
                  詳細・時価を見る →
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  /* ------------------------------------------------------------------------
     Render Market Valuation Ranking Board (時価相場ボード)
     ------------------------------------------------------------------------ */
  function renderMarketBoard() {
    const body = document.getElementById("market-board-body");
    if (!body) return;

    const tier = state.marketTier; // standard | fine | top
    const ranked = GEMS.slice().sort((a, b) => b.priceUsd[tier][1] - a.priceUsd[tier][1]);

    // Logarithmic scale so $6/ct Citrine and $2.5M/ct Pink Diamond are both clearly legible
    const minLog = Math.log10(5);
    const maxLog = Math.log10(Math.max(...ranked.map((g) => g.priceUsd[tier][1]), 10000));

    body.innerHTML = ranked
      .map((gem, idx) => {
        const [lo, hi] = gem.priceUsd[tier];
        const leftPct = Math.max(0, Math.min(96, ((Math.log10(Math.max(5, lo)) - minLog) / (maxLog - minLog)) * 100));
        const rightPct = Math.max(leftPct + 3, Math.min(100, ((Math.log10(Math.max(5, hi)) - minLog) / (maxLog - minLog)) * 100));
        const widthPct = Math.max(3, rightPct - leftPct);
        const rankNum = String(idx + 1).padStart(2, "0");
        const trendClass = gem.trendDirection === "up" ? "" : " is-steady";

        return `
          <div class="market-row" data-action="open-modal" data-gem-id="${gem.id}" role="button" tabindex="0">
            <div class="market-rank tabular${idx < 3 ? " is-top3" : ""}">${rankNum}</div>
            <div class="market-gem-cell">
              <span class="market-swatch" style="background:${escapeHtml(gem.visual.swatch || "#999")};"></span>
              <div style="min-width:0;">
                <div class="market-gem-name">${escapeHtml(gem.nameJa)}</div>
                <div class="market-gem-sub">${escapeHtml(gem.nameEn)}</div>
              </div>
            </div>
            <div class="market-col-bar">
              <div class="price-bar-track" title="対数スケール価格レンジ">
                <div class="price-bar-fill" style="left:${leftPct.toFixed(1)}%;width:${widthPct.toFixed(1)}%;background:${escapeHtml(gem.visual.mid || "#9E7834")};"></div>
              </div>
            </div>
            <div class="market-price-cell tabular">
              ${escapeHtml(formatPriceRange([lo, hi]))}
              <span class="market-unit-note">${escapeHtml(gem.priceUnit)}</span>
            </div>
            <div class="market-col-cat">
              <span class="gem-cat-tag cat-${gem.category}">${escapeHtml(gem.categoryLabel)}</span>
            </div>
            <div>
              <span class="gem-trend-badge${trendClass}">${escapeHtml(gem.trend5y)}</span>
            </div>
          </div>
        `;
      })
      .join("");
  }

  /* ------------------------------------------------------------------------
     Interactive Carat & Grade Valuation Simulator (時価シミュレーター)
     ------------------------------------------------------------------------ */
  function populateSimulatorSelect() {
    const sel = document.getElementById("sim-gem-select");
    if (!sel) return;
    sel.innerHTML = GEMS.map(
      (g) => `<option value="${g.id}"${g.id === state.simGemId ? " selected" : ""}>${escapeHtml(g.nameJa)}（${escapeHtml(g.nameEn)}）</option>`
    ).join("");
  }

  function updateSimulator() {
    const gem = getGemById(state.simGemId) || GEMS[0];
    if (!gem) return;

    const ct = state.simCarat;
    const tier = state.simTier;
    const originMultMap = {
      standard: { mult: 1.0, label: "標準流通・通常処理" },
      unheated: { mult: 1.45, label: "非加熱 / 無処理証明付き" },
      prestige: { mult: 2.1, label: "名産地証明＋国際鑑別書（GIA/GRS等）" }
    };
    const mod = originMultMap[state.simOriginMod] || originMultMap.standard;

    // Nonlinear carat-weight price scaling: totalValue = unit1ct * (ct ^ caratPower)
    const power = gem.caratPower || 1.45;
    const scaleFactor = Math.pow(ct, power);
    const [baseLo, baseHi] = gem.priceUsd[tier];

    const totalLoUsd = baseLo * scaleFactor * mod.mult;
    const totalHiUsd = baseHi * scaleFactor * mod.mult;
    const perCtLoUsd = totalLoUsd / ct;
    const perCtHiUsd = totalHiUsd / ct;

    const previewEl = document.getElementById("sim-gem-preview");
    const nameEl = document.getElementById("sim-result-name");
    const caratReadout = document.getElementById("sim-carat-readout");
    const mainPriceEl = document.getElementById("sim-price-main");
    const subPriceEl = document.getElementById("sim-price-sub");
    const perCtEl = document.getElementById("sim-per-carat");
    const premiumEl = document.getElementById("sim-carat-premium");
    const noteEl = document.getElementById("sim-note-text");
    const detailBtn = document.getElementById("sim-open-detail-btn");

    if (previewEl) previewEl.innerHTML = window.renderGemSvg(gem, 72);
    if (nameEl) nameEl.textContent = `${gem.nameJa} (${ct.toFixed(1)} ct)`;
    if (caratReadout) caratReadout.textContent = `${ct.toFixed(1)} ct`;

    const primaryCur = state.currency;
    const secondaryCur = primaryCur === "JPY" ? "USD" : "JPY";

    if (mainPriceEl) mainPriceEl.textContent = formatPriceRange([totalLoUsd, totalHiUsd], primaryCur);
    if (subPriceEl) {
      subPriceEl.textContent = `換算参考: ${formatPriceRange([totalLoUsd, totalHiUsd], secondaryCur)}（1 USD = ${state.usdJpy.toFixed(1)}円）`;
    }
    if (perCtEl) perCtEl.textContent = formatPriceRange([perCtLoUsd, perCtHiUsd], primaryCur);

    const perCtMultiplier = Math.pow(ct, power - 1);
    if (premiumEl) {
      premiumEl.textContent = `${perCtMultiplier.toFixed(2)}×（大粒指数 ${power.toFixed(2)}）`;
    }
    if (noteEl) {
      noteEl.textContent = `条件：${mod.label}。${gem.marketNote}`;
    }
    if (detailBtn) {
      detailBtn.setAttribute("data-gem-id", gem.id);
    }

    // Highlight active preset button
    document.querySelectorAll(".preset-btn").forEach((btn) => {
      const val = parseFloat(btn.dataset.carat);
      btn.classList.toggle("is-active", Math.abs(val - ct) < 0.01);
    });
  }

  /* ------------------------------------------------------------------------
     Birthstone Guide Grid (12 Months)
     ------------------------------------------------------------------------ */
  function renderBirthstoneGuide() {
    const wrap = document.getElementById("birthstone-grid");
    if (!wrap) return;
    wrap.innerHTML = BIRTHSTONES.map(
      (b) => `
        <button type="button" class="birth-card" data-action="filter-birthmonth" data-month="${b.month}" id="birth-card-${b.month}">
          <div class="birth-month-num">${String(b.month).padStart(2, "0")} · ${escapeHtml(b.en)}</div>
          <div class="birth-gems-list">${escapeHtml(b.gems)}</div>
          <p class="birth-meaning">石言葉：${escapeHtml(b.meaning)}</p>
        </button>
      `
    ).join("");
  }

  /* ------------------------------------------------------------------------
     Detail Modal
     ------------------------------------------------------------------------ */
  function openGemModal(gemId, updateHash) {
    const gem = getGemById(gemId);
    if (!gem) return;
    state.activeModalGemId = gem.id;

    const backdrop = document.getElementById("gem-modal");
    if (!backdrop) return;

    document.getElementById("modal-gem-visual").innerHTML = window.renderGemSvg(gem, 68);
    document.getElementById("modal-gem-cat").textContent = gem.categoryLabel;
    document.getElementById("modal-gem-cat").className = `gem-cat-tag cat-${gem.category}`;
    document.getElementById("modal-gem-birth").textContent =
      gem.birthMonths && gem.birthMonths.length ? `${formatBirthMonths(gem.birthMonths)}の誕生石` : "コレクターズ宝石";
    document.getElementById("modal-gem-title").textContent = gem.nameJa;
    document.getElementById("modal-gem-sub").textContent = `${gem.nameEn} — 石言葉：${gem.gemLanguage}`;

    // Valuation tiers
    document.getElementById("modal-tier-standard-main").textContent = formatPriceRange(gem.priceUsd.standard, "JPY");
    document.getElementById("modal-tier-standard-usd").textContent = formatPriceRange(gem.priceUsd.standard, "USD");
    document.getElementById("modal-tier-fine-main").textContent = formatPriceRange(gem.priceUsd.fine, "JPY");
    document.getElementById("modal-tier-fine-usd").textContent = formatPriceRange(gem.priceUsd.fine, "USD");
    document.getElementById("modal-tier-top-main").textContent = formatPriceRange(gem.priceUsd.top, "JPY");
    document.getElementById("modal-tier-top-usd").textContent = formatPriceRange(gem.priceUsd.top, "USD");
    document.getElementById("modal-price-unit-note").textContent = `基準単位：${gem.priceUnit}（5年相場推移：${gem.trend5y} ／ 1 USD = ${state.usdJpy.toFixed(1)}円換算）`;
    document.getElementById("modal-market-note").textContent = gem.marketNote;

    // Mineralogical specs
    document.getElementById("modal-spec-species").textContent = gem.mineralSpecies;
    document.getElementById("modal-spec-formula").textContent = gem.chemicalFormula;
    document.getElementById("modal-spec-crystal").textContent = gem.crystalSystem;
    document.getElementById("modal-spec-mohs").textContent = `モース硬度 ${formatMohs(gem)}`;
    document.getElementById("modal-spec-ri").textContent = gem.refractiveIndex;
    document.getElementById("modal-spec-sg").textContent = gem.specificGravity;
    document.getElementById("modal-spec-optical").textContent = gem.opticalEffect;
    document.getElementById("modal-spec-origins").textContent = gem.origins.join(" / ");

    // Detailed texts
    document.getElementById("modal-overview").textContent = gem.overview;
    document.getElementById("modal-history").textContent = gem.formationAndHistory;
    document.getElementById("modal-care").textContent = `${gem.careAndDurability} 【主な処理】${gem.treatments}`;
    document.getElementById("modal-record").textContent = gem.notableRecord;

    const factorsEl = document.getElementById("modal-factors");
    factorsEl.innerHTML = (gem.valuationFactors || []).map((f) => `<li>${escapeHtml(f)}</li>`).join("");

    syncModalActionButtons();

    backdrop.hidden = false;
    document.body.style.overflow = "hidden";

    if (updateHash !== false) {
      try {
        window.history.replaceState(null, "", `#gem=${encodeURIComponent(gem.id)}`);
      } catch (_) {}
    }
  }

  function syncModalActionButtons() {
    const gemId = state.activeModalGemId;
    if (!gemId) return;
    const bmBtn = document.getElementById("modal-bookmark-btn");
    const cmpBtn = document.getElementById("modal-compare-btn");
    if (bmBtn) {
      const saved = state.bookmarks.includes(gemId);
      bmBtn.textContent = saved ? "★ お気に入り保存済み" : "☆ お気に入りに保存";
    }
    if (cmpBtn) {
      const cmp = state.compareIds.includes(gemId);
      cmpBtn.textContent = cmp ? "✓ 比較トレイに追加済み" : "＋ 比較トレイに追加";
    }
  }

  function closeGemModal() {
    const backdrop = document.getElementById("gem-modal");
    if (!backdrop) return;
    backdrop.hidden = true;
    state.activeModalGemId = null;
    document.body.style.overflow = "";
    if (window.location.hash.startsWith("#gem=")) {
      try {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      } catch (_) {}
    }
  }

  /* ------------------------------------------------------------------------
     Comparison Tray & Compare Modal
     ------------------------------------------------------------------------ */
  function toggleCompare(gemId) {
    const idx = state.compareIds.indexOf(gemId);
    if (idx >= 0) {
      state.compareIds.splice(idx, 1);
      showToast("比較リストから外しました");
    } else {
      if (state.compareIds.length >= 3) {
        showToast("比較は最大3種類まで選択できます");
        return;
      }
      state.compareIds.push(gemId);
      const g = getGemById(gemId);
      showToast(`${g ? g.nameJa : "宝石"}を比較リストに追加しました`);
    }
    renderCompareTray();
    renderGemGrid();
    syncModalActionButtons();
  }

  function renderCompareTray() {
    const tray = document.getElementById("compare-tray");
    const chips = document.getElementById("compare-chips");
    if (!tray || !chips) return;

    if (state.compareIds.length === 0) {
      tray.hidden = true;
      return;
    }

    tray.hidden = false;
    chips.innerHTML = state.compareIds
      .map((id) => {
        const g = getGemById(id);
        if (!g) return "";
        return `
          <span class="compare-chip">
            <span>${escapeHtml(g.nameJa)}</span>
            <button type="button" data-action="remove-compare" data-gem-id="${id}" aria-label="${escapeHtml(g.nameJa)}を比較から削除">✕</button>
          </span>
        `;
      })
      .join("");
  }

  function openCompareModal() {
    if (state.compareIds.length < 2) {
      showToast("2種類以上の宝石を選択すると比較できます");
      return;
    }
    const gems = state.compareIds.map(getGemById).filter(Boolean);
    const wrap = document.getElementById("compare-table-wrap");
    const backdrop = document.getElementById("compare-modal");
    if (!wrap || !backdrop) return;

    const rows = [
      { label: "宝石ビジュアル", render: (g) => `<div style="display:flex;align-items:center;gap:10px;">${window.renderGemSvg(g, 48)}<div><strong>${escapeHtml(g.nameJa)}</strong><div style="font-size:11px;color:var(--ink-3);">${escapeHtml(g.nameEn)}</div></div></div>` },
      { label: "カテゴリー", render: (g) => escapeHtml(g.categoryLabel) },
      { label: "標準品質 (1ct)", render: (g) => `<span class="tabular" style="font-family:var(--font-mono);">${escapeHtml(formatPriceRange(g.priceUsd.standard))}</span>` },
      { label: "高品質 (1ct)", render: (g) => `<strong class="tabular" style="font-family:var(--font-mono);color:var(--gold-deep);">${escapeHtml(formatPriceRange(g.priceUsd.fine))}</strong>` },
      { label: "トップ級 (1ct)", render: (g) => `<span class="tabular" style="font-family:var(--font-mono);">${escapeHtml(formatPriceRange(g.priceUsd.top))}</span>` },
      { label: "5年相場推移", render: (g) => escapeHtml(g.trend5y) },
      { label: "モース硬度", render: (g) => `硬度 ${escapeHtml(formatMohs(g))}` },
      { label: "屈折率 / 比重", render: (g) => `${escapeHtml(g.refractiveIndex)} ／ ${escapeHtml(g.specificGravity)}` },
      { label: "鉱物種・組成", render: (g) => `${escapeHtml(g.mineralSpecies)}（${escapeHtml(g.chemicalFormula)}）` },
      { label: "希少度", render: (g) => renderRarityDots(g.rarityScore) },
      { label: "誕生月", render: (g) => escapeHtml(formatBirthMonths(g.birthMonths)) },
      { label: "主な産地", render: (g) => escapeHtml(g.origins.join("、")) },
      { label: "主な処理", render: (g) => escapeHtml(g.treatments) }
    ];

    wrap.innerHTML = `
      <table class="compare-table">
        <tbody>
          ${rows
            .map(
              (r) => `
              <tr>
                <th scope="row">${r.label}</th>
                ${gems.map((g) => `<td>${r.render(g)}</td>`).join("")}
              </tr>
            `
            )
            .join("")}
        </tbody>
      </table>
    `;

    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeCompareModal() {
    const backdrop = document.getElementById("compare-modal");
    if (!backdrop) return;
    backdrop.hidden = true;
    document.body.style.overflow = "";
  }

  /* ------------------------------------------------------------------------
     Bookmarks, Currency & Reset
     ------------------------------------------------------------------------ */
  function toggleBookmark(gemId) {
    const idx = state.bookmarks.indexOf(gemId);
    if (idx >= 0) {
      state.bookmarks.splice(idx, 1);
      showToast("お気に入りから削除しました");
    } else {
      state.bookmarks.push(gemId);
      const g = getGemById(gemId);
      showToast(`${g ? g.nameJa : "宝石"}をお気に入りに保存しました`);
    }
    saveBookmarks();
    updateBookmarkChipLabel();
    renderGemGrid();
    syncModalActionButtons();
  }

  function updateBookmarkChipLabel() {
    const btn = document.getElementById("bookmark-filter-btn");
    if (!btn) return;
    btn.textContent = `★ お気に入りのみ (${state.bookmarks.length})`;
    btn.classList.toggle("is-active", state.bookmarksOnly);
    btn.setAttribute("aria-pressed", String(state.bookmarksOnly));
  }

  function setCurrency(cur) {
    state.currency = cur;
    saveCurrencyPref();
    document.querySelectorAll(".currency-btn").forEach((btn) => {
      const active = btn.dataset.currency === cur;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    renderGemGrid();
    renderMarketBoard();
    updateSimulator();
    if (state.activeModalGemId) {
      openGemModal(state.activeModalGemId, false);
    }
  }

  function resetFilters() {
    state.category = "all";
    state.birthMonth = "all";
    state.colorFamily = "all";
    state.search = "";
    state.sort = "featured";
    state.bookmarksOnly = false;

    const searchInput = document.getElementById("gem-search-input");
    const birthSel = document.getElementById("birth-month-select");
    const colorSel = document.getElementById("color-family-select");
    const sortSel = document.getElementById("sort-select");
    if (searchInput) searchInput.value = "";
    if (birthSel) birthSel.value = "all";
    if (colorSel) colorSel.value = "all";
    if (sortSel) sortSel.value = "featured";

    updateBookmarkChipLabel();
    renderCategoryTabs();
    renderGemGrid();
  }

  /* ------------------------------------------------------------------------
     Event Wiring & Initialization
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Currency toggle
    document.querySelectorAll(".currency-btn").forEach((btn) => {
      btn.addEventListener("click", () => setCurrency(btn.dataset.currency));
    });

    // Category tabs
    const catTabs = document.getElementById("category-tabs");
    if (catTabs) {
      catTabs.addEventListener("click", (e) => {
        const btn = e.target.closest(".cat-tab");
        if (!btn) return;
        state.category = btn.dataset.category;
        renderCategoryTabs();
        renderGemGrid();
      });
    }

    // Search & dropdowns
    const searchInput = document.getElementById("gem-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.search = e.target.value;
        renderGemGrid();
      });
    }

    const birthSel = document.getElementById("birth-month-select");
    if (birthSel) {
      birthSel.addEventListener("change", (e) => {
        state.birthMonth = e.target.value;
        renderGemGrid();
      });
    }

    const colorSel = document.getElementById("color-family-select");
    if (colorSel) {
      colorSel.addEventListener("change", (e) => {
        state.colorFamily = e.target.value;
        renderGemGrid();
      });
    }

    const sortSel = document.getElementById("sort-select");
    if (sortSel) {
      sortSel.addEventListener("change", (e) => {
        state.sort = e.target.value;
        renderGemGrid();
      });
    }

    const resetBtn = document.getElementById("reset-filters-btn");
    if (resetBtn) resetBtn.addEventListener("click", resetFilters);

    const bmFilterBtn = document.getElementById("bookmark-filter-btn");
    if (bmFilterBtn) {
      bmFilterBtn.addEventListener("click", () => {
        state.bookmarksOnly = !state.bookmarksOnly;
        updateBookmarkChipLabel();
        renderGemGrid();
      });
    }

    // Delegated clicks inside gem grid & market board & birthstone guide
    document.addEventListener("click", (e) => {
      const target = e.target.closest("[data-action]");
      if (!target) return;
      const action = target.dataset.action;
      const gemId = target.dataset.gemId;

      if (action === "open-modal" && gemId) {
        openGemModal(gemId);
      } else if (action === "toggle-bookmark" && gemId) {
        toggleBookmark(gemId);
      } else if (action === "toggle-compare" && gemId) {
        toggleCompare(gemId);
      } else if (action === "remove-compare" && gemId) {
        toggleCompare(gemId);
      } else if (action === "filter-birthmonth") {
        const month = target.dataset.month;
        state.category = "all";
        state.colorFamily = "all";
        state.search = "";
        state.bookmarksOnly = false;
        state.birthMonth = month;
        const bs = document.getElementById("birth-month-select");
        const cs = document.getElementById("color-family-select");
        const si = document.getElementById("gem-search-input");
        if (bs) bs.value = month;
        if (cs) cs.value = "all";
        if (si) si.value = "";
        updateBookmarkChipLabel();
        renderCategoryTabs();
        renderGemGrid();
        const dirEl = document.getElementById("encyclopedia");
        if (dirEl) dirEl.scrollIntoView({ behavior: "smooth" });
        showToast(`${month}月の誕生石で絞り込みました`);
      }
    });

    // Keyboard activation for clickable cards/rows
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeGemModal();
        closeCompareModal();
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        const el = document.activeElement;
        if (el && el.dataset && el.dataset.action === "open-modal" && el.dataset.gemId) {
          e.preventDefault();
          openGemModal(el.dataset.gemId);
        }
      }
    });

    // Market tier switcher
    document.querySelectorAll(".tier-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.marketTier = btn.dataset.tier;
        document.querySelectorAll(".tier-btn").forEach((b) => {
          const active = b.dataset.tier === state.marketTier;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderMarketBoard();
      });
    });

    // Simulator controls
    const simGemSel = document.getElementById("sim-gem-select");
    if (simGemSel) {
      simGemSel.addEventListener("change", (e) => {
        state.simGemId = e.target.value;
        updateSimulator();
      });
    }

    const simSlider = document.getElementById("sim-carat-slider");
    if (simSlider) {
      simSlider.addEventListener("input", (e) => {
        state.simCarat = parseFloat(e.target.value) || 1.0;
        updateSimulator();
      });
    }

    document.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = parseFloat(btn.dataset.carat) || 1.0;
        state.simCarat = val;
        if (simSlider) simSlider.value = String(val);
        updateSimulator();
      });
    });

    document.querySelectorAll("[data-sim-tier]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.simTier = btn.dataset.simTier;
        document.querySelectorAll("[data-sim-tier]").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.simTier === state.simTier);
        });
        updateSimulator();
      });
    });

    document.querySelectorAll("[data-sim-origin]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.simOriginMod = btn.dataset.simOrigin;
        document.querySelectorAll("[data-sim-origin]").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.simOrigin === state.simOriginMod);
        });
        updateSimulator();
      });
    });

    // Modal controls
    const closeBtn = document.getElementById("modal-close-btn");
    const backdrop = document.getElementById("gem-modal");
    if (closeBtn) closeBtn.addEventListener("click", closeGemModal);
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeGemModal();
      });
    }

    const modalBmBtn = document.getElementById("modal-bookmark-btn");
    if (modalBmBtn) {
      modalBmBtn.addEventListener("click", () => {
        if (state.activeModalGemId) toggleBookmark(state.activeModalGemId);
      });
    }

    const modalCmpBtn = document.getElementById("modal-compare-btn");
    if (modalCmpBtn) {
      modalCmpBtn.addEventListener("click", () => {
        if (state.activeModalGemId) toggleCompare(state.activeModalGemId);
      });
    }

    const modalSimBtn = document.getElementById("modal-to-sim-btn");
    if (modalSimBtn) {
      modalSimBtn.addEventListener("click", () => {
        if (!state.activeModalGemId) return;
        state.simGemId = state.activeModalGemId;
        const sel = document.getElementById("sim-gem-select");
        if (sel) sel.value = state.simGemId;
        updateSimulator();
        closeGemModal();
        const simSec = document.getElementById("simulator");
        if (simSec) simSec.scrollIntoView({ behavior: "smooth" });
      });
    }

    const copyBtn = document.getElementById("modal-copy-link-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        const url = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard
            .writeText(url)
            .then(() => showToast("この宝石のリンクをコピーしました"))
            .catch(() => showToast("URLをコピーできませんでした"));
        } else {
          showToast("アドレスバーからURLをコピーしてください");
        }
      });
    }

    // Compare tray buttons
    const openCmpBtn = document.getElementById("open-compare-modal-btn");
    const clearCmpBtn = document.getElementById("clear-compare-btn");
    const closeCmpBtn = document.getElementById("compare-modal-close-btn");
    const cmpBackdrop = document.getElementById("compare-modal");
    if (openCmpBtn) openCmpBtn.addEventListener("click", openCompareModal);
    if (clearCmpBtn) {
      clearCmpBtn.addEventListener("click", () => {
        state.compareIds = [];
        renderCompareTray();
        renderGemGrid();
        syncModalActionButtons();
      });
    }
    if (closeCmpBtn) closeCmpBtn.addEventListener("click", closeCompareModal);
    if (cmpBackdrop) {
      cmpBackdrop.addEventListener("click", (e) => {
        if (e.target === cmpBackdrop) closeCompareModal();
      });
    }
  }

  function checkInitialHash() {
    const h = window.location.hash || "";
    if (h.startsWith("#gem=")) {
      const id = decodeURIComponent(h.slice(5));
      if (getGemById(id)) {
        openGemModal(id, false);
      }
    }
  }

  function populateDropdowns() {
    const colorSel = document.getElementById("color-family-select");
    if (colorSel) {
      colorSel.innerHTML = COLORS.map((c) => `<option value="${c.id}">${escapeHtml(c.label)}</option>`).join("");
    }
    const birthSel = document.getElementById("birth-month-select");
    if (birthSel) {
      let opts = '<option value="all">すべての誕生月</option>';
      for (let m = 1; m <= 12; m++) {
        opts += `<option value="${m}">${m}月の誕生石</option>`;
      }
      birthSel.innerHTML = opts;
    }
    const heroTotalGemEl = document.getElementById("hero-gem-count");
    if (heroTotalGemEl) heroTotalGemEl.textContent = `${GEMS.length}`;
  }

  function updateFxIndicator(rate, isLive) {
    state.usdJpy = rate;
    state.fxLive = isLive;
    const fxEl = document.getElementById("fx-rate-badge");
    if (fxEl) {
      fxEl.textContent = `1 USD = ${rate.toFixed(1)} 円${isLive ? " (最新)" : " (基準)"}`;
    }
    renderGemGrid();
    renderMarketBoard();
    updateSimulator();
    if (state.activeModalGemId) {
      openGemModal(state.activeModalGemId, false);
    }
  }

  function init() {
    loadCurrencyPref();
    populateDropdowns();
    populateSimulatorSelect();
    updateBookmarkChipLabel();

    document.querySelectorAll(".currency-btn").forEach((btn) => {
      const active = btn.dataset.currency === state.currency;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    renderCategoryTabs();
    renderGemGrid();
    renderMarketBoard();
    renderBirthstoneGuide();
    renderCompareTray();
    updateSimulator();
    bindEvents();
    checkInitialHash();

    if (typeof window.initGemVisitorCounter === "function") {
      window.initGemVisitorCounter();
    }
    if (typeof window.fetchLiveUsdJpy === "function") {
      window.fetchLiveUsdJpy(updateFxIndicator);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
