// js/api.js
// Sonarr API helpers + throttled stats loading + progress callbacks

(function () {

  const CONFIG = window.SONARR_CONFIG;

  const API_URL = CONFIG.apiUrl.replace(/\/$/, "");
  const API_KEY = CONFIG.apiKey;

  async function apiFetch(path) {
    const url = `${API_URL}${path}`;

    const res = await fetch(url, {
      headers: { "X-Api-Key": API_KEY }
    });

    if (!res.ok) {
      throw new Error(`API error ${res.status}`);
    }

    return res.json();
  }

  async function loadTags() {
    const tags = await apiFetch("/api/v3/tag");
    const map = {};
    tags.forEach(t => map[t.id] = t.label);
    return map;
  }

  async function loadLanguages() {
    const langs = await apiFetch("/api/v3/language");
    const map = {};
    langs.forEach(l => map[l.id] = l.name);
    return map;
  }

  async function loadSeries() {
    return apiFetch("/api/v3/series");
  }

  async function loadStatsForSeries(id) {
    try {
      const full = await apiFetch(`/api/v3/series/${id}`);
      return full.statistics || {};
    } catch {
      return {};
    }
  }

  // ⭐ NEW: progress callback
  async function loadStatsInBatches(seriesList, batchSize = 20, onProgress = null) {
    const results = {};
    const total = seriesList.length;
    let loaded = 0;

    for (let i = 0; i < seriesList.length; i += batchSize) {
      const batch = seriesList.slice(i, i + batchSize);

      const statsBatch = await Promise.all(
        batch.map(s => loadStatsForSeries(s.id))
      );

      batch.forEach((s, idx) => {
        results[s.id] = statsBatch[idx];
        loaded++;
      });

      if (onProgress) onProgress(loaded, total);
    }

    return results;
  }

  async function loadSeriesWithStats(onProgress = null) {
    const series = await loadSeries();
    const statsMap = await loadStatsInBatches(series, 20, onProgress);

    series.forEach(s => {
      s.statistics = statsMap[s.id] || {};
    });

    return series;
  }

  function formatBytes(bytes) {
    if (!bytes) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    let i = 0;
    let v = bytes;
    while (v >= 1024 && i < units.length - 1) {
      v /= 1024;
      i++;
    }
    return `${v.toFixed(1)} ${units[i]}`;
  }

  window.SonarrAPI = {
    API_URL,
    loadTags,
    loadLanguages,
    loadSeriesWithStats,
    formatBytes
  };

})();