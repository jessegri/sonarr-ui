// js/app.js
// Main bootstrap with caching, background refresh, soft updates, loading UI, and sort wiring.

(function () {
  const {
    STATE,
    loadState,
    applySavedFiltersToInputs,
    loadCache,
    saveCache,
    toggleSelectMode,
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
      sortDirection:   document.getElementById("sortDirection")
    };

    // Filter drawer toggle
    const drawerBtn  = document.getElementById("toggleFilters");
    const drawer     = document.getElementById("filterDrawer");
    if (drawerBtn && drawer) {
      drawerBtn.addEventListener("click", () => {
        const open = drawer.classList.toggle("open");
        drawerBtn.textContent = open ? "Filters ▴" : "Filters ▾";
      });
    }

    // Load persisted state
    loadState();
    applySavedFiltersToInputs();

    // Sync sort dropdowns with persisted state
    if (STATE.dom.sortField) {
      STATE.dom.sortField.value = STATE.SORT_FIELD || "title";
    }
    if (STATE.dom.sortDirection) {
      STATE.dom.sortDirection.value = STATE.SORT_DIRECTION || "asc";
    }

    // Wire sort dropdown events
    wireSortControls();

    const hasCache = loadCache();

    if (hasCache && STATE.SERIES && STATE.SERIES.length > 0) {
      buildTagFilters();
      buildAdvancedFilters();
      buildColumnMenu();
      buildHeaderRow();
      wireFilterEvents();
      applyFilters();

      overlay.classList.add("hidden");
      wireSelectionToggle();

      mini.classList.remove("hidden");
      backgroundRefresh({ bar: miniBar, text: miniText, mini });

    } else {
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
      saveCache();

      buildTagFilters();
      buildAdvancedFilters();
      buildColumnMenu();
      buildHeaderRow();
      wireFilterEvents();
      applyFilters();

      overlay.classList.add("hidden");
      wireSelectionToggle();
    }
  });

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

      applySoftUpdates(oldSeries, series);

      STATE.TAG_DETAILS  = tags;
      STATE.LANGUAGE_MAP = languages;
      STATE.SERIES       = series;

      saveCache();

    } catch (e) {
      console.error("Background refresh failed:", e);
    } finally {
      setTimeout(() => {
        mini.classList.add("hidden");
      }, 800);
    }
  }

  function wireSelectionToggle() {
    const btn = STATE.dom.selectionToggle;
    if (!btn) return;

    if (STATE.SELECT_MODE) {
      btn.textContent = "Cancel Selection";
      btn.classList.add("active");
    } else {
      btn.textContent = "Select";
      btn.classList.remove("active");
    }

    btn.addEventListener("click", () => {
      toggleSelectMode();

      if (STATE.SELECT_MODE) {
        btn.textContent = "Cancel Selection";
        btn.classList.add("active");
      } else {
        btn.textContent = "Select";
        btn.classList.remove("active");
      }

      buildHeaderRow();
      applyFilters();
    });
  }

})();