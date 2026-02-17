// js/ui-table.js
// Table rendering, filtering, sorting, detail expansion, and selection logic.

(function () {

  const { STATE, COLUMNS } = window.SonarrState;
  const {
    toggleRowSelection,
    updateCountIndicators
  } = window.SonarrState;

  // ------------------------------------------------------------
  //  BUILD COLUMN MENU
  // ------------------------------------------------------------
  function buildColumnMenu() {
    const menu = STATE.dom.columnMenu;
    if (!menu) return;

    menu.innerHTML = "";

    COLUMNS.forEach(col => {
      if (col.id === "poster") return; // poster always visible

      const wrapper = document.createElement("div");
      wrapper.className = "column-menu-item";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = STATE.COLUMN_VISIBILITY[col.id] ?? col.visible;
      cb.addEventListener("change", () => {
        STATE.COLUMN_VISIBILITY[col.id] = cb.checked;
        window.SonarrState.saveState();
        buildHeaderRow();
        applyFilters();
      });

      const label = document.createElement("label");
      label.textContent = col.label;

      wrapper.appendChild(cb);
      wrapper.appendChild(label);
      menu.appendChild(wrapper);
    });
  }

  // ------------------------------------------------------------
  //  BUILD HEADER ROW
  // ------------------------------------------------------------
  function buildHeaderRow() {
    const header = STATE.dom.headerRow;
    if (!header) return;

    header.innerHTML = "";

    COLUMNS.forEach(col => {
      const visible = STATE.COLUMN_VISIBILITY[col.id] ?? col.visible;
      if (!visible) return;

      const cell = document.createElement("div");
      cell.className = "header-cell";
      cell.style.width = col.width + "px";
      cell.textContent = col.label;

      header.appendChild(cell);
    });
  }

  // ------------------------------------------------------------
  //  APPLY FILTERS + SORTING → BUILD WORKING SET
  // ------------------------------------------------------------
  function applyFilters() {
    const rows = STATE.dom.rows;
    if (!rows) return;

    const f = STATE.FILTERS;
    const search = (f.search || "").toLowerCase();

    let filtered = STATE.SERIES.slice();

    // Search filter
    if (search) {
      filtered = filtered.filter(s =>
        s.title.toLowerCase().includes(search)
      );
    }

    // Status filter
    if (f.status) {
      filtered = filtered.filter(s => s.status === f.status);
    }

    // Monitored filter
    if (f.monitored) {
      const want = f.monitored === "true";
      filtered = filtered.filter(s => s.monitored === want);
    }

    // Advanced filters
    filtered = applyAdvancedFilters(filtered, f);

    // Sorting
    filtered.sort((a, b) => sortSeries(a, b));

    // Update working set count
    STATE.WORKING_SET_COUNT = filtered.length;

    // Update count indicators
    updateCountIndicators();

    // Render rows
    renderRows(filtered);
  }

  // ------------------------------------------------------------
  //  ADVANCED FILTERS
  // ------------------------------------------------------------
  function applyAdvancedFilters(list, f) {
    return list.filter(s => {
      if (f.yearFilter && String(s.year) !== f.yearFilter) return false;
      if (f.networkFilter && s.network !== f.networkFilter) return false;
      if (f.languageFilter && s.originalLanguage !== f.languageFilter) return false;

      if (f.completionFilter) {
        const pct = Math.round(s.percentComplete || 0);
        if (pct < Number(f.completionFilter)) return false;
      }

      if (f.epMin && s.episodeCount < Number(f.epMin)) return false;
      if (f.epMax && s.episodeCount > Number(f.epMax)) return false;

      if (f.fileMin && s.fileCount < Number(f.fileMin)) return false;
      if (f.fileMax && s.fileCount > Number(f.fileMax)) return false;

      if (f.sizeMin && s.sizeOnDisk < Number(f.sizeMin) * 1e9) return false;
      if (f.sizeMax && s.sizeOnDisk > Number(f.sizeMax) * 1e9) return false;

      if (f.addedStart && s.added < f.addedStart) return false;
      if (f.addedEnd && s.added > f.addedEnd) return false;

      return true;
    });
  }

  // ------------------------------------------------------------
  //  SORTING
  // ------------------------------------------------------------
  function sortSeries(a, b) {
    const field = STATE.SORT_FIELD;
    const dir = STATE.SORT_DIRECTION === "asc" ? 1 : -1;

    let va = a[field];
    let vb = b[field];

    if (va === undefined) va = "";
    if (vb === undefined) vb = "";

    if (typeof va === "string") va = va.toLowerCase();
    if (typeof vb === "string") vb = vb.toLowerCase();

    if (va < vb) return -1 * dir;
    if (va > vb) return 1 * dir;
    return 0;
  }

  // ------------------------------------------------------------
  //  RENDER ROWS
  // ------------------------------------------------------------
  function renderRows(list) {
    const rows = STATE.dom.rows;
    rows.innerHTML = "";

    const visibleIds = [];

    list.forEach(series => {
      visibleIds.push(series.id);

      const row = document.createElement("div");
      row.className = "table-row";

      // Highlight if selected
      if (STATE.SELECTED_IDS.has(series.id)) {
        row.classList.add("selected");
      }

      // Row click → selection or detail
      row.addEventListener("click", () => {
        if (STATE.SELECT_MODE) {
          toggleRowSelection(series.id);
          row.classList.toggle("selected");
          updateCountIndicators();
        } else {
          toggleDetailRow(series.id, row);
        }
      });

      // Build cells
      COLUMNS.forEach(col => {
        const visible = STATE.COLUMN_VISIBILITY[col.id] ?? col.visible;
        if (!visible) return;

        const cell = document.createElement("div");
        cell.className = "cell";
        cell.style.width = col.width + "px";

        switch (col.id) {

          // ------------------------------------------------------------
          //  POSTER (FINAL FIXED VERSION)
          // ------------------------------------------------------------
          case "poster": {
            const posterObj = series.images?.find(i => i.coverType === "poster");

            const base = window.SonarrAPI.baseUrl || "";
            const posterUrl = posterObj
              ? `${base}${posterObj.url}`
              : `${base}/Content/Images/poster-dark.png`;

            cell.innerHTML = `<img src="${posterUrl}" class="poster-img" />`;
            break;
          }

          case "title":
            cell.textContent = series.title;
            break;

          case "year":
            cell.textContent = series.year || "";
            break;

          case "network":
            cell.textContent = series.network || "";
            break;

          case "language":
            cell.textContent = STATE.LANGUAGE_MAP[series.originalLanguage] || "";
            break;

          case "episodes":
            cell.textContent = series.episodeCount;
            break;

          case "files":
            cell.textContent = series.fileCount;
            break;

          case "size":
            cell.textContent = (series.sizeOnDisk / 1e9).toFixed(1);
            break;

          case "pct":
            cell.textContent = Math.round(series.percentComplete || 0) + "%";
            break;
        }

        row.appendChild(cell);
      });

      rows.appendChild(row);
    });

    // Expose visible IDs for Select All
    STATE.VISIBLE_IDS = visibleIds;
  }

  // ------------------------------------------------------------
  //  DETAIL EXPANSION
  // ------------------------------------------------------------
  function toggleDetailRow(id, rowEl) {
    const existing = rowEl.nextSibling;
    if (existing && existing.classList.contains("detail-row")) {
      existing.remove();
      return;
    }

    const detail = document.createElement("div");
    detail.className = "detail-row";
    detail.textContent = "Loading details…";

    rowEl.insertAdjacentElement("afterend", detail);

    const series = STATE.SERIES.find(s => s.id === id);
    if (series) {
      detail.textContent = `
        Status: ${series.status}
        Added: ${series.added}
        Path: ${series.path}
      `;
    }
  }

  // ------------------------------------------------------------
  //  SOFT UPDATES (background refresh)
  // ------------------------------------------------------------
  function applySoftUpdates(oldList, newList) {
    const rows = STATE.dom.rows;
    if (!rows) return;

    const map = {};
    newList.forEach(s => map[s.id] = s);

    Array.from(rows.children).forEach(row => {
      const id = extractSeriesId(row);
      if (!id) return;

      const updated = map[id];
      if (!updated) return;

      if (STATE.SELECTED_IDS.has(id)) {
        row.classList.add("selected");
      } else {
        row.classList.remove("selected");
      }
    });

    updateCountIndicators();
  }

  function extractSeriesId(rowEl) {
    return null; // Not needed with closure-based selection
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