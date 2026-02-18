// js/ui-detail.js
// Generates HTML for the expandable detail row (no side panel)

(function () {
  const { STATE } = window.SonarrState;
  const { formatBytes } = window.SonarrAPI;

  /**
   * Generate the HTML for the expanded detail row.
   * This is inserted into a <tr class="detail-row"> by ui-table.js.
   */
  function renderDetailHTML(series) {
    const stats = series.statistics || {};
    const pct = stats.percentOfEpisodes ?? 0;
    const pctClamped = Math.max(0, Math.min(100, pct));

    const langName = STATE.LANGUAGE_MAP[series.originalLanguage?.id] || "";
    const tagsText = (series.tags || [])
      .map(t => STATE.TAG_DETAILS[t] || `Tag ${t}`)
      .join(", ");

    return `
      <div class="detail-content">
        <h2>${series.title}</h2>

        <div class="detail-meta">
          <div><strong>Year:</strong> ${series.year ?? ""}</div>
          <div><strong>Network:</strong> ${series.network ?? ""}</div>
          <div><strong>Status:</strong> ${series.status ?? ""}</div>
          <div><strong>Monitored:</strong> ${series.monitored ? "Yes" : "No"}</div>
          <div><strong>Language:</strong> ${langName}</div>
          <div><strong>Tags:</strong> ${tagsText || "None"}</div>
          <div><strong>Added:</strong> ${series.added ? new Date(series.added).toLocaleString() : ""}</div>
        </div>

        <div class="detail-meta">
          <div><strong>Episodes:</strong> ${stats.episodeCount ?? ""}</div>
          <div><strong>Files:</strong> ${stats.episodeFileCount ?? ""}</div>
          <div><strong>Size on Disk:</strong> ${formatBytes(stats.sizeOnDisk ?? 0)}</div>
          <div>
            <strong>Complete:</strong>
            <div class="pct-bar" style="display:inline-block;">
              <div class="pct-fill" style="width:${pctClamped}%;"></div>
            </div>
            <span class="pct-text">${pctClamped.toFixed(1)}%</span>
          </div>
        </div>

        <p><strong>Overview:</strong><br>${series.overview || "No description"}</p>
      </div>
    `;
  }

  // Expose globally
  window.SonarrDetail = {
    renderDetailHTML
  };
})();