// js/state.js
// Centralized UI state + persistence (filters, sorting, columns, selection).
// Full dataset is stored in IndexedDB (SonarrDB). This file handles ONLY UI state.

(function () {

  // ------------------------------------------------------------
  //  COLUMN DEFINITIONS (poster always visible)
  // ------------------------------------------------------------
  const COLUMNS = [
    { id: "poster",  label: "",                  width: 90,  visible: true },
    { id: "title",   label: "Title",             width: 200, visible: true },
    { id: "year",    label: "Release Year",      width: 110, visible: true },
    { id: "network", label: "Network Name",      width: 140, visible: true },
    { id: "language",label: "Original Language", width: 130, visible: true },
    { id: "episodes",label: "Episode Count",     width: 120, visible: true },
    { id: "files",   label: "Episode File Count",width: 150, visible: true },
    { id: "size",    label: "Size on Disk (GB)", width: 140, visible: true },
    { id: "pct",     label: "Percent Complete",  width: 150, visible: true }
  ];

  // ------------------------------------------------------------
  //  GLOBAL UI STATE (working set lives in memory only)
  // ------------------------------------------------------------
  const STATE = {
    // Full dataset (series, tags, languages) is loaded by app.js
    SERIES: [],
    TAG_DETAILS: {},
    LANGUAGE_MAP: {},

    // Working set count (updated by ui-table.js)
    WORKING_SET_COUNT: 0,

    // UI state
    FILTERS: {},
    SORT_FIELD: "title",
    SORT_DIRECTION: "asc",
    COLUMN_VISIBILITY: {},
    COLUMN_WIDTHS: {},
    SELECT_MODE: false,
    SELECTED_IDS: new Set(),
    lastDetailId: null,

    // DOM refs populated in app.js
    dom: {}
  };

  const LS_KEY = "sonarr_ui_state";

  // ------------------------------------------------------------
  //  LOAD UI STATE FROM LOCALSTORAGE
  // ------------------------------------------------------------
  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(LS_KEY) || "{}");

      if (saved.filters) {
        STATE.FILTERS = saved.filters;
      }

      if (saved.sortField) {
        STATE.SORT_FIELD = saved.sortField;
      }
      if (saved.sortDirection) {
        STATE.SORT_DIRECTION = saved.sortDirection;
      }

      if (saved.columnVisibility) {
        STATE.COLUMN_VISIBILITY = saved.columnVisibility;
      }

      if (saved.columnWidths) {
        STATE.COLUMN_WIDTHS = saved.columnWidths;
      }

      if (saved.selectMode) {
        STATE.SELECT_MODE = saved.selectMode;
      }

      if (saved.selectedIds) {
        STATE.SELECTED_IDS = new Set(saved.selectedIds);
      }

      if (saved.lastDetailId) {
        STATE.lastDetailId = saved.lastDetailId;
      }

    } catch (e) {
      console.warn("Failed to load UI state:", e);
    }
  }

  // ------------------------------------------------------------
  //  SAVE UI STATE TO LOCALSTORAGE
  // ------------------------------------------------------------
  function saveState() {
    const data = {
      filters: STATE.FILTERS,
      sortField: STATE.SORT_FIELD,
      sortDirection: STATE.SORT_DIRECTION,
      columnVisibility: STATE.COLUMN_VISIBILITY,
      columnWidths: STATE.COLUMN_WIDTHS,
      selectMode: STATE.SELECT_MODE,
      selectedIds: [...STATE.SELECTED_IDS],
      lastDetailId: STATE.lastDetailId
    };

    localStorage.setItem(LS_KEY, JSON.stringify(data));
  }

  // ------------------------------------------------------------
  //  FILTER INPUT TRACKING
  // ------------------------------------------------------------
  function trackFilterInput(key, value) {
    STATE.FILTERS[key] = value;
    saveState();
  }

  // ------------------------------------------------------------
  //  APPLY SAVED FILTERS TO INPUTS
  // ------------------------------------------------------------
  function applySavedFiltersToInputs() {
    const f = STATE.FILTERS;
    if (!f) return;

    if (STATE.dom.search)    STATE.dom.search.value    = f.search    || "";
    if (STATE.dom.status)    STATE.dom.status.value    = f.status    || "";
    if (STATE.dom.monitored) STATE.dom.monitored.value = f.monitored || "";

    const ids = [
      "yearFilter", "networkFilter", "languageFilter",
      "completionFilter",
      "epMin", "epMax",
      "fileMin", "fileMax",
      "sizeMin", "sizeMax",
      "addedStart", "addedEnd"
    ];

    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el && f[id] !== undefined) {
        el.value = f[id];
      }
    });
  }

  // ------------------------------------------------------------
  //  SORTING
  // ------------------------------------------------------------
  function saveSort() {
    saveState();
  }

  // ------------------------------------------------------------
  //  COLUMN VISIBILITY
  // ------------------------------------------------------------
  function setColumnVisibility(id, visible) {
    STATE.COLUMN_VISIBILITY[id] = visible;
    saveState();
  }

  function setColumnWidth(id, width) {
    STATE.COLUMN_WIDTHS[id] = width;
    saveState();
  }

  // ------------------------------------------------------------
  //  SELECTION MODE
  // ------------------------------------------------------------
  function toggleSelectMode() {
    STATE.SELECT_MODE = !STATE.SELECT_MODE;

    if (!STATE.SELECT_MODE) {
      STATE.SELECTED_IDS.clear();
    }

    saveState();
  }

  function toggleRowSelection(id) {
    if (!STATE.SELECT_MODE) return;

    if (STATE.SELECTED_IDS.has(id)) {
      STATE.SELECTED_IDS.delete(id);
    } else {
      STATE.SELECTED_IDS.add(id);
    }

    saveState();
  }

  // ------------------------------------------------------------
  //  SELECT ALL / CLEAR SELECTION
  // ------------------------------------------------------------
  function selectAllVisible(visibleIds) {
    visibleIds.forEach(id => STATE.SELECTED_IDS.add(id));
    saveState();
  }

  function clearSelection() {
    STATE.SELECTED_IDS.clear();
    saveState();
  }

  // ------------------------------------------------------------
  //  COUNT INDICATORS
  // ------------------------------------------------------------
  function updateCountIndicators() {
    const totalEl = document.getElementById("totalCount");
    const selEl   = document.getElementById("selectedCount");
    const tools   = document.getElementById("selectionTools");

    // Total count always visible
    if (totalEl) {
      totalEl.textContent = `Showing ${STATE.WORKING_SET_COUNT || 0} series`;
    }

    // Selection tools only visible in selection mode
    if (tools) {
      tools.classList.toggle("hidden", !STATE.SELECT_MODE);
    }

    // Selected count only visible in selection mode
    if (selEl) {
      if (STATE.SELECT_MODE) {
        selEl.textContent = `Selected: ${STATE.SELECTED_IDS.size}`;
        selEl.style.display = "inline";
      } else {
        selEl.style.display = "none";
      }
    }
  }

  // ------------------------------------------------------------
  //  EXPORT
  // ------------------------------------------------------------
  window.SonarrState = {
    STATE,
    COLUMNS,
    loadState,
    saveState,
    trackFilterInput,
    applySavedFiltersToInputs,
    saveSort,
    setColumnVisibility,
    setColumnWidth,
    toggleSelectMode,
    toggleRowSelection,
    selectAllVisible,
    clearSelection,
    updateCountIndicators
  };

})();