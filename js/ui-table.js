// js/ui-table.js
// Table rendering, dropdown-based sorting, filtering, and SOFT UPDATES.

(function () {

  const { STATE, saveSort } = window.SonarrState;

  // ------------------------------------------------------------
  //  COLUMN DEFINITIONS (poster always visible)
  // ------------------------------------------------------------

  const COLUMNS = [
    { id: "poster", label: "", width: 90 },
    { id: "title", label: "Title" },
    { id: "year", label: "Release Year", width: 110 },
    { id: "network", label: "Network Name", width: 140 },
    { id: "language", label: "Original Language", width: 130 },
    { id: "episodes", label: "Episode Count", width: 120 },
    { id: "files", label: "Episode File Count", width: 150 },
    { id: "size", label: "Size on Disk (GB)", width: 140 },
    { id: "pct", label: "Percent Complete", width: 150 }
  ];

  // ------------------------------------------------------------
  //  BUILD COLUMN MENU
  // ------------------------------------------------------------

  function buildColumnMenu() {
    const menu = STATE.dom.columnMenu;
    menu.innerHTML = "";

    COLUMNS.forEach(col => {
      if (col.id === "poster") return; // always visible

      const wrapper = document.createElement("label");
      wrapper.className = "column-toggle";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = STATE.COLUMN_VISIBILITY[col.id] !== false;

      cb.addEventListener("change", () => {
        STATE.COLUMN_VISIBILITY[col.id] = cb.checked;
        window.SonarrState.saveColumns();
        buildHeaderRow();
        applyFilters();
      });

      wrapper.appendChild(cb);
      wrapper.appendChild(document.createTextNode(" " + col.label));
      menu.appendChild(wrapper);
    });
  }

  // ------------------------------------------------------------
  //  BUILD HEADER ROW (no sorting here anymore)
  // ------------------------------------------------------------

  function buildHeaderRow() {
    const tr = STATE.dom.headerRow;
    tr.innerHTML = "";

    COLUMNS.forEach(col => {
      if (col.id !== "poster" && STATE.COLUMN_VISIBILITY[col.id] === false) return;

      const th = document.createElement("th");
      th.textContent = col.label;
      if (col.width) th.style.width = col.width + "px";

      tr.appendChild(th);
    });
  }

  // ------------------------------------------------------------
  //  SORTING (dropdown-based)
  // ------------------------------------------------------------

  function getSortValue(series, field) {
    switch (field) {

      // Basic
      case "title": return series.title || "";
      case "year": return series.year || 0;
      case "network": return series.network || "";
      case "language": return series.originalLanguage || "";

      // Status
      case "status": return series.status || "";
      case "monitored": return series.monitored ? 1 : 0;

      // Statistics
      case "episodes": return series.statistics?.episodeCount || 0;
      case "files": return series.statistics?.episodeFileCount || 0;
      case "size": return series.statistics?.sizeOnDisk || 0;
      case "pct": return series.statistics?.percentOfEpisodes || 0;

      // Dates
      case "added": return new Date(series.added || 0).getTime();

      // Tags
      case "tagCount": return (series.tags || []).length;
      case "tagList": return (series.tags || []).join(",");

      // Internal
      case "id": return series.id;

      default: return "";
    }
  }

  function sortSeries(list) {
    const field = STATE.SORT_FIELD;
    const dir = STATE.SORT_DIRECTION === "asc" ? 1 : -1;

    return [...list].sort((a, b) => {
      const va = getSortValue(a, field);
      const vb = getSortValue(b, field);

      if (va < vb) return -1 * dir;
      if (va > vb) return 1 * dir;
      return 0;
    });
  }

  // ------------------------------------------------------------
  //  FILTERING
  // ------------------------------------------------------------

  function applyFilters() {
    const rows = STATE.dom.rows;
    rows.innerHTML = "";

    let list = STATE.SERIES;

    // Search
    const q = STATE.dom.search.value.trim().toLowerCase();
    if (q) list = list.filter(s => s.title.toLowerCase().includes(q));

    // Status
    const status = STATE.dom.status.value;
    if (status) list = list.filter(s => s.status === status);

    // Monitored
    const monitored = STATE.dom.monitored.value;
    if (monitored) {
      const want = monitored === "true";
      list = list.filter(s => s.monitored === want);
    }

    // Year
    const year = document.getElementById("yearFilter").value;
    if (year) list = list.filter(s => String(s.year) === year);

    // Network
    const network = document.getElementById("networkFilter").value;
    if (network) list = list.filter(s => s.network === network);

    // Language
    const lang = document.getElementById("languageFilter").value;
    if (lang) list = list.filter(s => s.originalLanguage === lang);

    // Completion %
    const pct = document.getElementById("completionFilter").value;
    if (pct) {
      if (pct === "100") {
        list = list.filter(s => (s.statistics?.percentOfEpisodes || 0) === 100);
      } else {
        const [min, max] = pct.split("-").map(Number);
        list = list.filter(s => {
          const p = s.statistics?.percentOfEpisodes || 0;
          return p >= min && p <= max;
        });
      }
    }

    // Episode count
    const epMin = Number(document.getElementById("epMin").value || 0);
    const epMax = Number(document.getElementById("epMax").value || Infinity);
    list = list.filter(s => {
      const c = s.statistics?.episodeCount || 0;
      return c >= epMin && c <= epMax;
    });

    // File count
    const fileMin = Number(document.getElementById("fileMin").value || 0);
    const fileMax = Number(document.getElementById("fileMax").value || Infinity);
    list = list.filter(s => {
      const c = s.statistics?.episodeFileCount || 0;
      return c >= fileMin && c <= fileMax;
    });

    // Size
    const sizeMin = Number(document.getElementById("sizeMin").value || 0) * 1e9;
    const sizeMax = Number(document.getElementById("sizeMax").value || Infinity) * 1e9;
    list = list.filter(s => {
      const c = s.statistics?.sizeOnDisk || 0;
      return c >= sizeMin && c <= sizeMax;
    });

    // Added date
    const start = document.getElementById("addedStart").value;
    const end   = document.getElementById("addedEnd").value;
    if (start) {
      const t = new Date(start).getTime();
      list = list.filter(s => new Date(s.added).getTime() >= t);
    }
    if (end) {
      const t = new Date(end).getTime();
      list = list.filter(s => new Date(s.added).getTime() <= t);
    }

    // Tag filters
    const activeTags = [...STATE.dom.tagFilters.querySelectorAll(".tag-chip.active")]
      .map(el => Number(el.dataset.id));
    if (activeTags.length > 0) {
      list = list.filter(s => activeTags.every(t => s.tags.includes(t)));
    }

    // Sort
    list = sortSeries(list);

    // Render rows
    list.forEach(s => {
      const tr = buildRow(s);
      rows.appendChild(tr);

      const detail = buildDetailRow(s);
      rows.appendChild(detail);
    });
  }

  // ------------------------------------------------------------
  //  BUILD ROW (poster first)
  // ------------------------------------------------------------

  function buildRow(series) {
    const tr = document.createElement("tr");
    tr.dataset.id = series.id;

    if (STATE.SELECTED_IDS.has(series.id)) {
      tr.classList.add("row-selected");
    }

    COLUMNS.forEach(col => {
      if (col.id !== "poster" && STATE.COLUMN_VISIBILITY[col.id] === false) return;

      const td = document.createElement("td");

      switch (col.id) {
        case "poster":
          const poster = series.images?.find(i => i.coverType === "poster")?.remoteUrl || "";
          td.innerHTML = `<img class="lazy-poster" src="${poster}" alt="">`;
          break;

        case "title":
          td.textContent = series.title;
          td.style.cursor = "pointer";
          td.addEventListener("click", () => toggleDetail(series.id));
          break;

        case "year":
          td.textContent = series.year || "";
          break;

        case "network":
          td.textContent = series.network || "";
          break;

        case "language":
          td.textContent = series.originalLanguage || "";
          break;

        case "episodes":
          td.textContent = series.statistics?.episodeCount || 0;
          break;

        case "files":
          td.textContent = series.statistics?.episodeFileCount || 0;
          break;

        case "size":
          td.textContent = ((series.statistics?.sizeOnDisk || 0) / 1e9).toFixed(1);
          break;

        case "pct":
          const pct = series.statistics?.percentOfEpisodes || 0;
          td.innerHTML = `
            <div class="pct-bar">
              <div class="pct-fill" style="width:${pct}%"></div>
            </div>
            <span class="pct-text">${pct}%</span>
          `;
          break;
      }

      tr.appendChild(td);
    });

    return tr;
  }

  // ------------------------------------------------------------
  //  DETAIL ROW (no poster)
  // ------------------------------------------------------------

  function buildDetailRow(series) {
    const tr = document.createElement("tr");
    tr.className = "detail-row";
    tr.dataset.detailFor = series.id;

    const visibleCols = COLUMNS.filter(c =>
      c.id === "poster" || STATE.COLUMN_VISIBILITY[c.id] !== false
    ).length;

    const td = document.createElement("td");
    td.colSpan = visibleCols;

    td.innerHTML = `
      <div class="detail-content">
        <h2>${series.title}</h2>
        <div class="detail-meta">
          <div><strong>Release Year:</strong> ${series.year || ""}</div>
          <div><strong>Network Name:</strong> ${series.network || ""}</div>
          <div><strong>Original Language:</strong> ${series.originalLanguage || ""}</div>
          <div><strong>Episode Count:</strong> ${series.statistics?.episodeCount || 0}</div>
          <div><strong>Episode File Count:</strong> ${series.statistics?.episodeFileCount || 0}</div>
          <div><strong>Size on Disk:</strong> ${((series.statistics?.sizeOnDisk || 0) / 1e9).toFixed(1)} GB</div>
          <div><strong>Date Added:</strong> ${series.added ? new Date(series.added).toLocaleDateString() : ""}</div>
          <div><strong>Series Status:</strong> ${series.status || ""}</div>
          <div><strong>Monitored State:</strong> ${series.monitored ? "Monitored" : "Not Monitored"}</div>
          <div><strong>Number of Tags:</strong> ${(series.tags || []).length}</div>
        </div>
      </div>
    `;

    tr.appendChild(td);
    return tr;
  }

  function toggleDetail(id) {
    const row = STATE.dom.rows.querySelector(`tr[data-detail-for="${id}"]`);
    if (!row) return;
    row.classList.toggle("open");
  }

  // ------------------------------------------------------------
  //  SOFT UPDATES
  // ------------------------------------------------------------

  function applySoftUpdates(oldList, newList) {
    const oldMap = new Map(oldList.map(s => [s.id, s]));
    const newMap = new Map(newList.map(s => [s.id, s]));

    const viewportTop = window.scrollY;
    const viewportBottom = viewportTop + window.innerHeight;

    newList.forEach(series => {
      const old = oldMap.get(series.id);
      if (!old) return;

      if (!seriesChanged(old, series)) return;

      updateRow(series, { viewportTop, viewportBottom });
    });

    // Re-sort after updates
    applyFilters();
  }

  function seriesChanged(a, b) {
    return JSON.stringify(a) !== JSON.stringify(b);
  }

  function updateRow(series, viewport) {
    const { viewportTop, viewportBottom } = viewport;

    const tr = STATE.dom.rows.querySelector(`tr[data-id="${series.id}"]`);
    const detail = STATE.dom.rows.querySelector(`tr[data-detail-for="${series.id}"]`);
    if (!tr) return;

    const rect = tr.getBoundingClientRect();
    const rowTop = rect.top + window.scrollY;
    const rowBottom = rowTop + rect.height;
    const wasVisible = rowBottom >= viewportTop && rowTop <= viewportBottom;

    const newRow = buildRow(series);
    tr.replaceWith(newRow);

    if (detail) {
      const open = detail.classList.contains("open");
      const newDetail = buildDetailRow(series);
      if (open) newDetail.classList.add("open");
      detail.replaceWith(newDetail);
    }

    newRow.classList.add("row-updated");
    setTimeout(() => newRow.classList.remove("row-updated"), 1200);

    if (wasVisible) {
      newRow.scrollIntoView({ block: "nearest" });
    }
  }

  // ------------------------------------------------------------
  //  EXPORT
  // ------------------------------------------------------------

  window.SonarrTable = {
    buildColumnMenu,
    buildHeaderRow,
    applyFilters,
    applySoftUpdates
  };

})();