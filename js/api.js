// js/api.js
// Centralized Sonarr API wrapper. Uses config.sonarrUrl + API key from config.js.

(function () {

  if (!window.SONARR_CONFIG) {
    console.error("SONARR_CONFIG is missing. Check config.js load order.");
  }

  const BASE = window.SONARR_CONFIG?.sonarrUrl || "";
  const API_KEY = window.SONARR_CONFIG?.apiKey || "";

  // Expose base URL globally for poster rendering
  window.SonarrAPI = {
    baseUrl: BASE
  };

  // ------------------------------------------------------------
  //  GENERIC FETCH WRAPPER
  // ------------------------------------------------------------
  async function apiGet(path) {
    const url = `${BASE}/api/v3/${path}`;

    const res = await fetch(url, {
      headers: {
        "X-Api-Key": API_KEY
      }
    });

    if (!res.ok) {
      throw new Error(`GET ${path} failed: ${res.status}`);
    }

    return res.json();
  }

  // ------------------------------------------------------------
  //  TAGS
  // ------------------------------------------------------------
  async function loadTags() {
    return apiGet("tag");
  }

  // ------------------------------------------------------------
  //  LANGUAGES
  // ------------------------------------------------------------
  async function loadLanguages() {
    const langs = await apiGet("language");
    const map = {};
    langs.forEach(l => {
      map[l.id] = l.name;
    });
    return map;
  }

  // ------------------------------------------------------------
  //  SERIES + STATS (BATCHED)
  // ------------------------------------------------------------
  async function loadSeriesWithStats(onProgress) {
    const series = await apiGet("series");

    const total = series.length;
    let loaded = 0;

    const batchSize = 20;
    const results = [];

    for (let i = 0; i < series.length; i += batchSize) {
      const batch = series.slice(i, i + batchSize);

      const stats = await Promise.all(
        batch.map(s => apiGet(`series/${s.id}`))
      );

      stats.forEach((full, idx) => {
        const base = batch[idx];

        results.push({
          id: base.id,
          title: base.title,
          year: base.year,
          network: base.network,
          originalLanguage: base.originalLanguage,
          monitored: base.monitored,
          status: base.status,
          added: base.added,
          path: base.path,
          images: base.images || [],

          episodeCount: full.statistics?.episodeCount || 0,
          fileCount: full.statistics?.episodeFileCount || 0,
          sizeOnDisk: full.statistics?.sizeOnDisk || 0,
          percentComplete: full.statistics?.percentOfEpisodes || 0
        });
      });

      loaded += batch.length;
      if (onProgress) onProgress(loaded, total);
    }

    return results;
  }

  // ------------------------------------------------------------
  //  EXPORT
  // ------------------------------------------------------------
  window.SonarrAPI.loadTags = loadTags;
  window.SonarrAPI.loadLanguages = loadLanguages;
  window.SonarrAPI.loadSeriesWithStats = loadSeriesWithStats;

})();