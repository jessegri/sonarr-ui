// js/ui-filters.js
// Filter UI: search, status, monitored, advanced filters, and tag chips.

(function () {
  const { STATE, trackFilterInput, applySavedFiltersToInputs } = window.SonarrState;

  // ------------------------------------------------------------
  //  TAG FILTERS
  // ------------------------------------------------------------

  function buildTagFilters() {
    const el = STATE.dom.tagFilters;
    if (!el) return;

    const tagSet = new Set();
    STATE.SERIES.forEach(s => (s.tags || []).forEach(t => tagSet.add(t)));

    el.innerHTML = [...tagSet].map(tagId => {
      const label = STATE.TAG_DETAILS[tagId] || `Tag ${tagId}`;
      const active = STATE.FILTERS[`tag_${tagId}`] === true;
      return `
        <div class="tag-chip ${active ? "active" : ""}" data-id="${tagId}">
          ${label}
        </div>
      `;
    }).join("");

    // Wire click handlers
    el.querySelectorAll(".tag-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        const id = Number(chip.dataset.id);
        const key = `tag_${id}`;

        const nowActive = !STATE.FILTERS[key];
        STATE.FILTERS[key] = nowActive;
        trackFilterInput(key, nowActive);

        buildTagFilters(); // rebuild to reflect active state
        window.SonarrTable.applyFilters();
      });
    });
  }

  // ------------------------------------------------------------
  //  ADVANCED FILTERS (year, network, language)
  // ------------------------------------------------------------

  function buildAdvancedFilters() {
    buildYearFilter();
    buildNetworkFilter();
    buildLanguageFilter();

    // After building, restore saved values
    applySavedFiltersToInputs();
  }

  function buildYearFilter() {
    const el = document.getElementById("yearFilter");
    if (!el) return;

    const years = new Set(STATE.SERIES.map(s => s.year).filter(Boolean));
    el.innerHTML = `<option value="">Any</option>` +
      [...years].sort((a, b) => b - a).map(y => `<option value="${y}">${y}</option>`).join("");
  }

  function buildNetworkFilter() {
    const el = document.getElementById("networkFilter");
    if (!el) return;

    const networks = new Set(STATE.SERIES.map(s => s.network).filter(Boolean));
    el.innerHTML = `<option value="">Any</option>` +
      [...networks].sort().map(n => `<option value="${n}">${n}</option>`).join("");
  }

  function buildLanguageFilter() {
    const el = document.getElementById("languageFilter");
    if (!el) return;

    const langs = new Set(STATE.SERIES.map(s => s.originalLanguage).filter(Boolean));
    el.innerHTML = `<option value="">Any</option>` +
      [...langs].sort().map(l => `<option value="${l}">${l}</option>`).join("");
  }

  // ------------------------------------------------------------
  //  WIRE FILTER EVENTS (with persistence)
  // ------------------------------------------------------------

  function wireFilterEvents() {
    const ids = [
      "search",
      "status",
      "monitored",
      "yearFilter",
      "networkFilter",
      "languageFilter",
      "completionFilter",
      "epMin", "epMax",
      "fileMin", "fileMax",
      "sizeMin", "sizeMax",
      "addedStart", "addedEnd"
    ];

    ids.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;

      const evt = el.tagName === "INPUT" ? "input" : "change";

      el.addEventListener(evt, () => {
        trackFilterInput(id, el.value);
        window.SonarrTable.applyFilters();
      });
    });

    // Search input should be responsive
    if (STATE.dom.search) {
      STATE.dom.search.addEventListener("input", () => {
        trackFilterInput("search", STATE.dom.search.value);
        window.SonarrTable.applyFilters();
      });
    }
  }

  // ------------------------------------------------------------
  //  EXPORT
  // ------------------------------------------------------------

  window.SonarrFilters = {
    buildTagFilters,
    buildAdvancedFilters,
    wireFilterEvents
  };

})();