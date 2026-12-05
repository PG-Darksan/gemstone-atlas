/* ==========================================================================
   GEMSTONE ATLAS — Real-Time Visitor Counter & Live USD/JPY FX Rate
   - Abacus Counter API (https://abacus.jasoncameron.dev) を利用して
     「累計来客数」「本日の来客数（JST）」「あなたの訪問回数」を表示。
   - 同一セッション内のリロード重複を sessionStorage で防止。
   - ローカル環境（localhost / file:）では /get のみ参照し本番値を水増ししない。
   - 無料でCORS対応の為替APIから最新 USD/JPY レートを取得（フォールバック 160.7円）。
   ========================================================================== */

window.VISITOR_COUNTER_CONFIG = {
  baseUrl: "https://abacus.jasoncameron.dev",
  namespace: "pg-darksan.github.io",
  totalKey: "gemstone-atlas-total",
  dailyKeyPrefix: "gemstone-atlas-day-",
  timeoutMs: 6500
};

(function () {
  "use strict";

  const CFG = window.VISITOR_COUNTER_CONFIG;
  const SESSION_FLAG = "gemstone_atlas_session_counted_v1";
  const PERSONAL_KEY = "gemstone_atlas_personal_visits_v1";
  const CACHE_TOTAL_KEY = "gemstone_atlas_cache_total_v1";
  const CACHE_DAILY_KEY = "gemstone_atlas_cache_daily_v1";
  const CACHE_FX_KEY = "gemstone_atlas_cache_fx_v1";

  function getJstDateKey() {
    const now = new Date();
    const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
    const y = jst.getUTCFullYear();
    const m = String(jst.getUTCMonth() + 1).padStart(2, "0");
    const d = String(jst.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function safeGet(store, key) {
    try {
      return store.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSet(store, key, val) {
    try {
      store.setItem(key, val);
    } catch (_) {
      // Ignore private browsing or storage quota errors
    }
  }

  function fetchJson(url, timeoutMs) {
    return new Promise((resolve, reject) => {
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = window.setTimeout(() => {
        if (controller) controller.abort();
        reject(new Error("timeout"));
      }, timeoutMs);

      window
        .fetch(url, {
          method: "GET",
          mode: "cors",
          cache: "no-store",
          credentials: "omit",
          signal: controller ? controller.signal : undefined
        })
        .then((res) => {
          window.clearTimeout(timer);
          if (!res.ok) {
            const err = new Error(`HTTP ${res.status}`);
            err.status = res.status;
            throw err;
          }
          return res.json();
        })
        .then(resolve)
        .catch((err) => {
          window.clearTimeout(timer);
          reject(err);
        });
    });
  }

  function queryAbacus(key, shouldIncrement, isLocal) {
    const action = shouldIncrement ? "hit" : "get";
    const url = `${CFG.baseUrl}/${action}/${encodeURIComponent(CFG.namespace)}/${encodeURIComponent(key)}`;

    return fetchJson(url, CFG.timeoutMs)
      .then((data) => {
        const raw = data && (data.value !== undefined ? data.value : data.count);
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0) throw new Error("invalid count");
        return Math.floor(n);
      })
      .catch((err) => {
        if (err && err.status === 404 && action === "get") {
          if (isLocal) return 0;
          return queryAbacus(key, true, false);
        }
        throw err;
      });
  }

  function animateValue(el, target) {
    if (!el) return;
    const finalVal = Math.max(0, Math.floor(target));
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || finalVal < 4) {
      el.textContent = finalVal.toLocaleString("ja-JP");
      return;
    }
    const start = Math.max(0, finalVal - Math.min(finalVal, 28));
    const duration = 520;
    const t0 = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = Math.round(start + (finalVal - start) * eased);
      el.textContent = cur.toLocaleString("ja-JP");
      if (p < 1) {
        window.requestAnimationFrame(tick);
      }
    }
    window.requestAnimationFrame(tick);
  }

  function initVisitorCounter() {
    const headerTotalEl = document.getElementById("header-visitor-count");
    const heroTotalEl = document.getElementById("hero-visitor-count");
    const footerTotalEl = document.getElementById("footer-visitor-count");
    const todayEl = document.getElementById("today-visitor-count");
    const personalEl = document.getElementById("personal-visit-count");
    const statusDot = document.getElementById("vc-status-dot");
    const statusNote = document.getElementById("vc-status-note");

    const jstDay = getJstDateKey();
    const dailyKey = `${CFG.dailyKeyPrefix}${jstDay}`;
    const alreadyCountedSession = Boolean(safeGet(window.sessionStorage, SESSION_FLAG));

    let personalVisits = parseInt(safeGet(window.localStorage, PERSONAL_KEY) || "0", 10);
    if (!Number.isFinite(personalVisits) || personalVisits < 0) personalVisits = 0;
    if (!alreadyCountedSession || personalVisits === 0) {
      personalVisits += 1;
      safeSet(window.localStorage, PERSONAL_KEY, String(personalVisits));
    }
    if (personalEl) personalEl.textContent = personalVisits.toLocaleString("ja-JP");

    function renderCounts(totalVal, todayVal, isLive, noteText) {
      const safeTotal = Math.max(1, Math.floor(totalVal));
      const safeToday = Math.max(0, Math.floor(todayVal));
      const totalStr = safeTotal.toLocaleString("ja-JP");
      if (headerTotalEl) headerTotalEl.textContent = totalStr;
      if (heroTotalEl) animateValue(heroTotalEl, safeTotal);
      if (footerTotalEl) animateValue(footerTotalEl, safeTotal);
      if (todayEl) todayEl.textContent = safeToday.toLocaleString("ja-JP");
      if (statusDot) statusDot.classList.toggle("is-fallback", !isLive);
      if (statusNote) statusNote.textContent = noteText;
    }

    const isLocalHost =
      !/^https?:$/.test(window.location.protocol) ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    const cachedTotal = parseInt(safeGet(window.localStorage, CACHE_TOTAL_KEY) || "0", 10);
    let cachedToday = 1;
    try {
      const rawDaily = JSON.parse(safeGet(window.localStorage, CACHE_DAILY_KEY) || "null");
      if (rawDaily && rawDaily.day === jstDay && Number.isFinite(rawDaily.val)) {
        cachedToday = rawDaily.val;
      }
    } catch (_) {}

    function applyFallback() {
      const fallbackTotal = Math.max(cachedTotal || 0, personalVisits, 1);
      const fallbackToday = Math.max(cachedToday || 1, 1);
      renderCounts(
        fallbackTotal,
        fallbackToday,
        false,
        isLocalHost ? "ローカル環境（公開後に全体集計）" : "オフライン／キャッシュ表示"
      );
    }

    if (typeof window.fetch !== "function" || !/^https?:$/.test(window.location.protocol)) {
      applyFallback();
      return;
    }

    const shouldIncrement = !isLocalHost && !alreadyCountedSession;

    Promise.all([
      queryAbacus(CFG.totalKey, shouldIncrement, isLocalHost),
      queryAbacus(dailyKey, shouldIncrement, isLocalHost)
    ])
      .then(([totalCount, todayCount]) => {
        const displayTotal = Math.max(1, totalCount);
        const displayToday = Math.max(isLocalHost ? 0 : 1, todayCount);
        renderCounts(
          displayTotal,
          displayToday,
          true,
          isLocalHost ? "全体集計参照（ローカル非加算）" : "全訪問者リアルタイム集計"
        );
        safeSet(window.localStorage, CACHE_TOTAL_KEY, String(displayTotal));
        safeSet(window.localStorage, CACHE_DAILY_KEY, JSON.stringify({ day: jstDay, val: displayToday }));
        if (shouldIncrement) {
          safeSet(window.sessionStorage, SESSION_FLAG, "1");
        }
      })
      .catch(() => {
        applyFallback();
      });
  }

  /* Live USD/JPY Exchange Rate Fetcher (Default 160.7 JPY/USD as of Dec 2026) */
  function fetchLiveUsdJpy(onUpdate) {
    const fallbackRate = 160.7;
    try {
      const cached = JSON.parse(safeGet(window.localStorage, CACHE_FX_KEY) || "null");
      if (cached && Number.isFinite(cached.rate) && Date.now() - cached.ts < 6 * 60 * 60 * 1000) {
        onUpdate(cached.rate, true);
        return;
      }
    } catch (_) {}

    if (typeof window.fetch !== "function" || !/^https?:$/.test(window.location.protocol)) {
      onUpdate(fallbackRate, false);
      return;
    }

    fetchJson("https://open.er-api.com/v6/latest/USD", 5000)
      .then((data) => {
        const rate = data && data.rates && Number(data.rates.JPY);
        if (!Number.isFinite(rate) || rate < 80 || rate > 300) throw new Error("invalid fx");
        safeSet(window.localStorage, CACHE_FX_KEY, JSON.stringify({ rate, ts: Date.now() }));
        onUpdate(rate, true);
      })
      .catch(() => {
        fetchJson("https://api.frankfurter.dev/v1/latest?base=USD&symbols=JPY", 5000)
          .then((data) => {
            const rate = data && data.rates && Number(data.rates.JPY);
            if (!Number.isFinite(rate) || rate < 80 || rate > 300) throw new Error("invalid fx");
            safeSet(window.localStorage, CACHE_FX_KEY, JSON.stringify({ rate, ts: Date.now() }));
            onUpdate(rate, true);
          })
          .catch(() => {
            onUpdate(fallbackRate, false);
          });
      });
  }

  window.initGemVisitorCounter = initVisitorCounter;
  window.fetchLiveUsdJpy = fetchLiveUsdJpy;
})();
