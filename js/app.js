// js/app.js
// Main bootstrap using IndexedDB (SonarrDB) + in-memory working set.
// Provides instant load, background refresh, soft updates, and selection tools.

(function () {
  const {
    STATE,
    loadState,
    applySavedFiltersToInputs,
    toggleSelectMode,
    selectAllVisible,
    clearSelection,
    updateCountIndicators,
    saveSort
  } = window.SonarrState;

  const {
    loadTags,
    loadLanguages,
    loadSeriesWithStats
  } = window.SonarrAPI;

  const {
    buildAdvancedFilters,
    buildTagFilters,
    wireFilterEvents
  } = window.SonarrFilters;

  const {
    buildColumnMenu,
    buildHeaderRow,
    applyFilters,
    applySoftUpdates
  } = window.SonarrTable;

  const DB = window.SonarrDB;

  // ------------------------------------------------------------
  //  DOM READY
  // ------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", async () => {
    const overlay   = document.getElementById("loadingOverlay");
    const bar       = document.getElementById("loadingProgressBar");
    const text      = document.getElementById("loadingProgressText");

    const mini      = document.getElementById("miniProgress");
    const miniBar   = document.getElementById("miniProgressBar");
    const miniText  = document.getElementById("miniProgressText");

    // Core DOM refs
    STATE.dom = {
      search:          document.getElementById("search"),
      status:          document.getElementById("status"),
      monitored:       document.getElementById("monitored"),
      tagFilters:      document.getElementById("tagFilters"),
      columnMenu:      document.getElementById("columnMenu"),
      headerRow:       document.getElementById("headerRow"),
      rows:            document.getElementById("rows"),
      selectionToggle: document.getElementById("selectionToggle"),
      sortField:       document.getElementById("sortField"),
      sortDirection:   document.getElementById("sortDirection"),
      selectionTools:  document.getElementById("selectionTools"),
      selectAllBtn:    document.getElementById("selectAllBtn"),
      clearSelectionBtn: document.getElementById("clearSelectionBtn")
    };

    // Drawer toggle
    const drawerBtn  = document.getElementById("toggleFilters");
    const drawer     = document.getElementById("filterDrawer");
    if (drawerBtn && drawer) {
      drawerBtn.addEventListener("click", () => {
        const open = drawer.classList.toggle("open");
        drawerBtn.textContent = open ? "Filters ▴" : "Filters ▾";
      });
    }

    // Load UI state (filters, sorting, column visibility, selection mode)
    loadState();
    applySavedFiltersToInputs();

    // Sync sort dropdowns with state
    if (STATE.dom.sortField) {
      STATE.dom.sortField.value = STATE.SORT_FIELD || "title";
    }
    if (STATE.dom.sortDirection) {
      STATE.dom.sortDirection.value = STATE.SORT_DIRECTION || "asc";
    }

    wireSortControls();

    // ------------------------------------------------------------
    //  HYDRATE FROM INDEXEDDB
    // ------------------------------------------------------------
    const cached = await DB.loadFullDataset();
    const hasCachedSeries = cached.series && cached.series.length > 0;

    if (hasCachedSeries) {
      // Hydrate working set
      STATE.SERIES       = cached.series;
      STATE.TAG_DETAILS  = cached.tags || {};
      STATE.LANGUAGE_MAP = cached.languages || {};

      // Build UI instantly
      buildTagFilters();
      buildAdvancedFilters();
      buildColumnMenu();
      buildHeaderRow();
      wireFilterEvents();
      applyFilters();

      overlay.classList.add("hidden");
      wireSelectionControls();

      // Background refresh
      mini.classList.remove("hidden");
      backgroundRefresh({ bar: miniBar, text: miniText, mini });

    } else {
      // ------------------------------------------------------------
      //  FIRST-TIME LOAD (NO CACHE)
      // ------------------------------------------------------------
      const [tags, languages] = await Promise.all([
        loadTags(),
        loadLanguages()
      ]);

      STATE.TAG_DETAILS  = tags;
      STATE.LANGUAGE_MAP = languages;

      const series = await loadSeriesWithStats((loaded, total) => {
        const pct = total ? Math.round((loaded / total) * 100) : 0;
        bar.style.width = pct + "%";
        text.textContent = `${loaded} of ${total} loaded`;
      });

      STATE.SERIES = series;

      // Save full dataset to IndexedDB
      await DB.saveFullDataset({
        series,
        tags,
        languages,
        lastRefresh: Date.now()
      });

      // Build UI
      buildTagFilters();
      buildAdvancedFilters();
      buildColumnMenu();
      buildHeaderRow();
      wireFilterEvents();
      applyFilters();

      overlay.classList.add("hidden");
      wireSelectionControls();
    }
  });

  // ------------------------------------------------------------
  //  SORT CONTROLS
  // ------------------------------------------------------------
  function wireSortControls() {
    const fieldEl = STATE.dom.sortField;
    const dirEl   = STATE.dom.sortDirection;

    if (!fieldEl || !dirEl) return;

    fieldEl.addEventListener("change", () => {
      STATE.SORT_FIELD = fieldEl.value || "title";
      saveSort();
      applyFilters();
    });

    dirEl.addEventListener("change", () => {
      STATE.SORT_DIRECTION = dirEl.value || "asc";
      saveSort();
      applyFilters();
    });
  }

  // ------------------------------------------------------------
  //  SELECTION MODE + SELECT ALL + CLEAR SELECTION
  // ------------------------------------------------------------
  function wireSelectionControls() {
    const toggleBtn = STATE.dom.selectionToggle;
    const tools     = STATE.dom.selectionTools;
    const selectAllBtn = STATE.dom.selectAllBtn;
    const clearBtn     = STATE.dom.clearSelectionBtn;

    if (!toggleBtn || !tools) return;

    // Initial UI sync
    syncSelectionUI();

    // Toggle selection mode
    toggleBtn.addEventListener("click", () => {
      toggleSelectMode();
      syncSelectionUI();
      buildHeaderRow();
      applyFilters();
    });

    // Select All
    if (selectAllBtn) {
      selectAllBtn.addEventListener("click", () => {
        if (STATE.VISIBLE_IDS) {
          selectAllVisible(STATE.VISIBLE_IDS);
          updateCountIndicators();
          applyFilters();
        }
      });
    }

    // Clear Selection
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        clearSelection();
        updateCountIndicators();
        applyFilters();
      });
    }
  }

  function syncSelectionUI() {
    const toggleBtn = STATE.dom.selectionToggle;
    const tools     = STATE.dom.selectionTools;

    if (STATE.SELECT_MODE) {
      toggleBtn.textContent = "Cancel Selection";
      toggleBtn.classList.add("active");
      tools.classList.remove("hidden");
    } else {
      toggleBtn.textContent = "Select";
      toggleBtn.classList.remove("active");
      tools.classList.add("hidden");
    }

    updateCountIndicators();
  }

  // ------------------------------------------------------------
  //  BACKGROUND REFRESH
  // ------------------------------------------------------------
  async function backgroundRefresh({ bar, text, mini }) {
    try {
      const oldSeries = STATE.SERIES || [];

      const [tags, languages] = await Promise.all([
        loadTags(),
        loadLanguages()
      ]);

      const series = await loadSeriesWithStats((loaded, total) => {
        const pct = total ? Math.round((loaded / total) * 100) : 0;
        bar.style.width = pct + "%";
        text.textContent = `${pct}%`;
      });

      // Apply soft updates to working set
      applySoftUpdates(oldSeries, series);

      // Update in-memory state
      STATE.TAG_DETAILS  = tags;
      STATE.LANGUAGE_MAP = languages;
      STATE.SERIES       = series;

      // Update IndexedDB
      await DB.saveFullDataset({
        series,
        tags,
        languages,
        lastRefresh: Date.now()
      });

    } catch (e) {
      console.error("Background refresh failed:", e);
    } finally {
      setTimeout(() => {
        mini.classList.add("hidden");
      }, 800);
    }
  }

})();