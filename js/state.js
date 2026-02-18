// js/state.js
// Centralized UI state, persistence, and helpers.

(function () {

  const STATE = {
    SERIES: [],
    TAG_DETAILS: {},
    LANGUAGE_MAP: {},
    SELECT_MODE: false,
    SELECTED_IDS: new Set(),

    // Column visibility
    COLUMN_VISIBILITY: {},

    // Filters
    FILTERS: {},

    // Sorting (dropdown-based)
    SORT_FIELD: "title",
    SORT_DIRECTION: "asc",

    // DOM references (populated in app.js)
    dom: {}
  };

  // ------------------------------------------------------------
  //  LOAD STATE FROM LOCALSTORAGE
  // ------------------------------------------------------------

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem("sonarr_state") || "{}");

      STATE.COLUMN_VISIBILITY = saved.COLUMN_VISIBILITY || {};
      STATE.FILTERS = saved.FILTERS || {};
      STATE.SORT_FIELD = saved.SORT_FIELD || "title";
      STATE.SORT_DIRECTION = saved.SORT_DIRECTION || "asc";
      STATE.SELECT_MODE = saved.SELECT_MODE || false;

    } catch (e) {
      console.warn("Failed to load state:", e);
    }
  }

  // ------------------------------------------------------------
  //  SAVE STATE
  // ------------------------------------------------------------

  function saveState() {
    localStorage.setItem("sonarr_state", JSON.stringify({
      COLUMN_VISIBILITY: STATE.COLUMN_VISIBILITY,
      FILTERS: STATE.FILTERS,
      SORT_FIELD: STATE.SORT_FIELD,
      SORT_DIRECTION: STATE.SORT_DIRECTION,
      SELECT_MODE: STATE.SELECT_MODE
    }));
  }

  function saveColumns() {
    saveState();
  }

  function saveSort() {
    saveState();
  }

  function saveFilters() {
    saveState();
  }

  // ------------------------------------------------------------
  //  FILTER INPUT TRACKING
  // ------------------------------------------------------------

  function trackFilterInput(key, value) {
    STATE.FILTERS[key] = value;
    saveFilters();
  }

  // ------------------------------------------------------------
  //  APPLY SAVED FILTERS TO INPUTS
  // ------------------------------------------------------------

  function applySavedFiltersToInputs() {
    Object.entries(STATE.FILTERS).forEach(([key, value]) => {
      const el = document.getElementById(key);
      if (!el) return;

      if (el.tagName === "INPUT" || el.tagName === "SELECT") {
        el.value = value;
      }
    });
  }

  // ------------------------------------------------------------
  //  CACHE LOAD / SAVE
  // ------------------------------------------------------------

  function loadCache() {
    try {
      const raw = localStorage.getItem("sonarr_cache");
      if (!raw) return false;

      const data = JSON.parse(raw);

      // Normalize language field (fixes [object Object])
      data.SERIES.forEach(s => {
        s.originalLanguage =
          s.originalLanguage?.name ||
          s.originalLanguage ||
          "";
      });

      STATE.SERIES = data.SERIES || [];
      STATE.TAG_DETAILS = data.TAG_DETAILS || {};
      STATE.LANGUAGE_MAP = data.LANGUAGE_MAP || {};

      return true;

    } catch (e) {
      console.warn("Failed to load cache:", e);
      return false;
    }
  }

  function saveCache() {
    try {
      localStorage.setItem("sonarr_cache", JSON.stringify({
        SERIES: STATE.SERIES,
        TAG_DETAILS: STATE.TAG_DETAILS,
        LANGUAGE_MAP: STATE.LANGUAGE_MAP
      }));
    } catch (e) {
      console.warn("Failed to save cache:", e);
    }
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

  // ------------------------------------------------------------
  //  EXPORT
  // ------------------------------------------------------------

  window.SonarrState = {
    STATE,
    loadState,
    saveColumns,
    saveSort,
    saveFilters,
    trackFilterInput,
    applySavedFiltersToInputs,
    loadCache,
    saveCache,
    toggleSelectMode
  };

})();